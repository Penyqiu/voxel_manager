import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { dzwiek } from '../../audio/dzwiek.ts';
import { HALA } from '../../config/okolica.ts';
import { KARNY_HALI, OPIS_STYLU, RELACJA_HALI, RUNDY_HALI, WYNIK_HALI } from '../../content/hala.ts';
import { barwyKlubu } from '../../sim/club/sponsorzy.ts';
import { najlepszaPiatka, ocenaHali, przewagaStylu } from '../../sim/match/hala.ts';
import { nazwaZawodnika } from '../../sim/model/zawodnik.ts';
import { STYLE_HALI, type MeczHali, type StanGry, type StylHali, type TurniejHali, type Zagranie, type Zawodnik } from '../../sim/model/typy.ts';
import { skrot } from '../../sim/rng/rng.ts';
import { bladPiatki, naParkiet, naszaHala, naszMeczHali, tabelaHali, znamyStyl, zwyciezcaHali } from '../../sim/season/hala.ts';
import { strojeMeczowe } from '../../sim/club/stroje.ts';
import { klub, pelnaNazwa } from '../../sim/stan.ts';
import { useGra } from '../../state/gra.ts';
import { PokazHali } from '../../state/pokazHali.ts';
import { useUstawienia } from '../../state/ustawienia.ts';
import { wygladPilkarza } from '../../state/widokMeczu.ts';
import { ScenaHali, type OpcjeHali } from '../../view3d/hala.ts';
import { maWebGL } from '../../view3d/scena.ts';
import { PlotnoSceny, type Pomiar } from '../Plotno.tsx';
import { Herb } from '../herb.tsx';
import { NazwaKlubu, Panel, Przycisk, Zakladki, ZnakPozycji } from '../wspolne.tsx';

type Relacja = NonNullable<TurniejHali['ostatni']>;
const kto = (s: StanGry, id: number): Zawodnik | undefined => s.zawodnicy[id] ?? s.akademia.find((z) => z.id === id);
const wynikTekst = (m: MeczHali): string => (m.wynik ? `${m.wynik[0]}:${m.wynik[1]}${m.karne ? ` (k. ${m.karne[0]}:${m.karne[1]})` : ''}` : '–');

function opisZagrania(s: StanGry, z: Zagranie, nr: number): string {
  const pula = z.typ === 'karny' ? KARNY_HALI[z.udany ? 'tak' : 'nie'] : RELACJA_HALI[z.typ];
  const g = z.z === undefined ? undefined : kto(s, z.z);
  return pula ? pula[skrot(nr, z.s, z.z ?? 0) % pula.length]!.replace('{z}', g ? nazwaZawodnika(g) : 'Zawodnik') : '';
}

const tworz = (c: HTMLCanvasElement, o: OpcjeHali): ScenaHali => new ScenaHali(c, o);

/** Odtwarza mecz, którego wynik jest już policzony. */
function Pokaz({ s, m, r, koniec }: { s: StanGry; m: MeczHali; r: Relacja; koniec: () => void }) {
  const u = useUstawienia();
  const [bez3d, setBez3d] = useState(() => u.grafika === 'tekst' || !maWebGL());
  const [pokaz] = useState(() => { const p = new PokazHali(r.zagrania, skrot(s.seed, 'pokazHali', r.mecz)); p.predkosc = u.predkosc; return p; });
  const [, odswiez] = useState(0);
  const [fps, setFps] = useState<Pomiar | null>(null);
  const scena = useRef<ScenaHali | null>(null);
  const [a, b] = [klub(s, m.a), klub(s, m.b)];
  const stroje = useMemo(() => strojeMeczowe(barwyKlubu(s, klub(s, m.a)), barwyKlubu(s, klub(s, m.b))).barwy, [s, m]);
  const opcje = useMemo<OpcjeHali>(() => ({
    ludzie: ([0, 1] as const).flatMap((d) => r.ludzie[d].slice(0, 5).map((id, i) => wygladPilkarza(kto(s, id)!, stroje[d], d, i === 0, s.sezon.rok))),
    barwy: klub(s, s.klubGracza).barwy, jakosc: u.grafika === 'niska' ? 'niska' : 'wysoka',
  }), [s, r, stroje, u.grafika]);
  const pamiec = useRef(-1);
  const krok = useCallback((dt: number) => {
    pokaz.tik(dt);
    const w = pokaz.klatka();
    while (pamiec.current < w.nr) {
      const z = r.zagrania[++pamiec.current]!;
      if (z.typ === 'zmiana') scena.current?.przebierz(z.d * 5 + z.kto, wygladPilkarza(kto(s, z.z!)!, stroje[z.d], z.d, false, s.sezon.rok));
      // Przy przewinięciu do końca nie odgrywamy setki dźwięków naraz.
      if (pamiec.current === w.nr) {
        if (z.typ === 'gol') { dzwiek.siatka(); dzwiek.tlumEmocje(0.7, 2); if (scena.current) scena.current.emocje = 1.2; } else if (z.typ === 'przerwa' || z.typ === 'koniec' || z.typ === 'poczatek') dzwiek.gwizdek(z.typ === 'koniec' ? 3 : 1);
        else if (z.typ === 'podanie' || z.typ === 'strata') dzwiek.kopniecie(); else if (z.typ !== 'zmiana') dzwiek.kopniecie(true);
      }
      odswiez((x) => x + 1);
    }
    return w;
  }, [pokaz, r, s, stroje]);
  useEffect(() => {
    if (!bez3d) return;
    const i = setInterval(() => { krok(0.08); }, 80);
    return () => clearInterval(i);
  }, [bez3d, krok]);
  useEffect(() => { dzwiek.tlumStart(120); return () => dzwiek.tlumStop(); }, []);
  // Wynik zmienia się chwilę po zagraniu, a kontrolki mają reagować od razu.
  useEffect(() => { const i = setInterval(() => odswiez((x) => x + 1), 250); return () => clearInterval(i); }, []);

  const { gole, karne } = pokaz.wynik();
  const nr = pokaz.nr;
  const wazne = r.zagrania.slice(0, nr + 1).map((z, i) => ({ z, i, tekst: opisZagrania(s, z, i) })).filter((x) => x.tekst).reverse();
  const sekunda = r.zagrania[nr]!.s;
  const skoncz = () => { pokaz.pomin(); koniec(); };
  return (
    <div className="pokaz-hali">
      <div className="widok-stadionu">
        {bez3d ? <div className="tabela relacja-tekstowa"><div className="wielki-wynik"><div>{pelnaNazwa(a)}</div><strong>{gole[0]}:{gole[1]}</strong><div>{pelnaNazwa(b)}</div></div><Plansza p={pokaz} barwy={[stroje[0].koszulka, stroje[1].koszulka]} /></div>
          : <PlotnoSceny tworz={tworz} opcje={opcje} scenaRef={scena} klatka={krok} naBlad={() => setBez3d(true)} opis="Mecz w hali" {...(u.licznikFps && { pomiar: setFps })} />}
        {fps && u.licznikFps && <div className="fps">{fps.fps.toFixed(0)} FPS, najdłuższa klatka {fps.najgorsza.toFixed(0)} ms, {fps.wywolania} wywołań, {(fps.trojkaty / 1000).toFixed(0)} tys. trójkątów</div>}
        <div className="tablica-wynikow" aria-label={`Wynik ${gole[0]} do ${gole[1]}`}>
          <span><Herb k={a} barwy={stroje[0]} rozmiar={30} />{a.nazwa}</span><strong data-testid="wynik-hali">{gole[0]}:{gole[1]}</strong>{karne && <small className="karne">karne {karne[0]}:{karne[1]}</small>}<span><Herb k={b} barwy={stroje[1]} rozmiar={30} />{b.nazwa}</span>
          <time>{pokaz.koniec ? 'koniec' : `${Math.floor(sekunda / 60)}:${String(sekunda % 60).padStart(2, '0')}`}</time>
        </div>
      </div>
      <div className="sterowanie" role="toolbar" aria-label="Odtwarzanie">
        <button type="button" className="glowny" onClick={skoncz}>{pokaz.koniec ? 'Dalej' : 'Pomiń do końca'}</button>
        {!pokaz.koniec && <button type="button" aria-pressed={pokaz.pauza} onClick={() => { pokaz.pauza = !pokaz.pauza; odswiez((x) => x + 1); }}>{pokaz.pauza ? 'Graj' : 'Pauza'}</button>}
        {!pokaz.koniec && <Zakladki nazwa="Tempo" opcje={[[1, '1×'], [2, '2×'], [4, '4×']] as const} wybrana={pokaz.predkosc} ustaw={(x) => { pokaz.predkosc = x; u.ustaw({ predkosc: x }); odswiez((n) => n + 1); }} />}
      </div>
      <Panel tytul="Relacja"><ol className="relacja relacja-hali" aria-live="off">{wazne.slice(0, 7).map(({ z, i, tekst }) => <li key={i} className={z.typ === 'gol' ? 'gol' : ''}><em>{Math.floor(z.s / 60) + 1}</em><span>{z.typ === 'gol' && <b>GOL, {klub(s, z.d ? m.b : m.a).nazwa}: </b>}{tekst}</span></li>)}</ol></Panel>
    </div>
  );
}

/** Gdy nie ma 3D: parkiet z góry. */
function Plansza({ p, barwy }: { p: PokazHali; barwy: [string, string] }) {
  const { ludzie, pilka } = p.klatka();
  return (
    <svg viewBox="-18.5 -10 37 20" className="plansza-hali" role="img" aria-label="Parkiet z góry">
      <rect x="-17" y="-9" width="34" height="18" fill="#c08b4c" stroke="#f3efe4" strokeWidth=".2" /><path d="M0-9V9M-17-1.7h-1v3.4h1M17-1.7h1v3.4h-1" stroke="#f3efe4" strokeWidth=".2" fill="none" />
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={ludzie[i * 2]} cy={ludzie[i * 2 + 1]} r=".75" fill={barwy[i < 5 ? 0 : 1]} stroke="#1b1b1b" strokeWidth=".15" />)}
      <circle cx={pilka[0]} cy={pilka[2]} r=".35" fill="#fff" stroke="#1b1b1b" strokeWidth=".1" />
    </svg>
  );
}

function Grupa({ s, t, g }: { s: StanGry; t: TurniejHali; g: 0 | 1 }) {
  return (
    <Panel tytul={`Grupa ${g ? 'B' : 'A'}`}>
      <table className="grupa-hali"><thead><tr><th scope="col">Drużyna</th><th scope="col">M</th><th scope="col">Gole</th><th scope="col">Pkt</th></tr></thead>
        <tbody>{tabelaHali(t, g).map((w, i) => <tr key={w.klub} className={`${w.klub === s.klubGracza ? 'moj' : ''} ${i < 2 ? 'awans' : ''}`}><td><NazwaKlubu k={klub(s, w.klub)} /></td><td>{w.mecze}</td><td>{w.za}:{w.przeciw}</td><td><b>{w.punkty}</b></td></tr>)}</tbody></table>
    </Panel>
  );
}

function Przygotowanie({ s, t, m, graj }: { s: StanGry; t: TurniejHali; m: MeczHali; graj: (piatka: number[], styl: StylHali, ogladaj: boolean) => void }) {
  const ludzie = naParkiet(s);
  const [piatka, setPiatka] = useState(() => (bladPiatki(s, t.piatka) ? najlepszaPiatka(ludzie) : t.piatka));
  const [styl, setStyl] = useState(t.styl);
  const on = klub(s, m.a === s.klubGracza ? m.b : m.a);
  const znany = znamyStyl(t, on.id) ? t.style[on.id]! : null;
  const edge = znany ? przewagaStylu(styl, znany) : 0;
  const bramkarz = piatka[0]!;
  const wPolu = piatka.slice(1).filter((id) => id !== 0);
  const przelacz = (id: number) => setPiatka([bramkarz, ...(wPolu.includes(id) ? wPolu.filter((x) => x !== id) : wPolu.length < 4 ? [...wPolu, id] : wPolu)]);
  const juniorzy = new Set(s.akademia.map((z) => z.id));
  const lista = ludzie.filter((z) => z.pozycja !== 'BR').sort((x, y) => ocenaHali(y) - ocenaHali(x)).slice(0, 14);
  const bramkarze = ludzie.filter((z) => z.pozycja === 'BR').sort((x, y) => ocenaHali(y, true) - ocenaHali(x, true));
  const powod = wPolu.length < 4 ? `Wybierz jeszcze ${4 - wPolu.length} do gry w polu.` : bladPiatki(s, piatka);
  return (
    <Panel tytul={`${RUNDY_HALI[m.runda]![0]!.toUpperCase()}${RUNDY_HALI[m.runda]!.slice(1)}`} klasa="oboz przygotowanie-hali" obok={<span>2 razy po {HALA.polowa / 60} minut</span>}>
      <div className="afisz"><NazwaKlubu k={klub(s, m.a)} rozmiar={48} /><b>–</b><NazwaKlubu k={klub(s, m.b)} rozmiar={48} /></div>
      <p className="rada"><b>Rywal: </b>{znany ? `gra stylem „${OPIS_STYLU[znany].nazwa.toLowerCase()}”. ${edge > 0 ? 'Nasz styl to ogrywa.' : edge < 0 ? 'Nasz styl jest na to zły, zmień go.' : 'Style się znoszą.'}` : 'jeszcze nie widzieliśmy ich w tym turnieju. Po pierwszej kolejce poznamy styl.'}</p>
      <h3>Styl</h3>
      <div className="wybory plany" role="group" aria-label="Styl gry w hali">{STYLE_HALI.map((x) => <button type="button" key={x} aria-pressed={styl === x} onClick={() => setStyl(x)}><strong>{OPIS_STYLU[x].nazwa}</strong><span>{OPIS_STYLU[x].opis}</span></button>)}</div>
      <h3>W bramce</h3>
      <div className="ludzie-hali" role="group" aria-label="Bramkarz">{(bramkarze.length ? bramkarze : lista.slice(0, 3)).map((z) => <button type="button" key={z.id} aria-pressed={bramkarz === z.id} onClick={() => setPiatka([z.id, ...wPolu.filter((x) => x !== z.id)])}><ZnakPozycji p={z.pozycja} /><span>{z.nazwisko}{juniorzy.has(z.id) && <small> junior</small>}</span><b>{Math.round(ocenaHali(z, true))}</b></button>)}</div>
      <h3>W polu <small className="cichy">({wPolu.length} z 4, liczba to przydatność w hali)</small></h3>
      <div className="ludzie-hali" role="group" aria-label="Zawodnicy w polu">{lista.map((z) => <button type="button" key={z.id} aria-pressed={wPolu.includes(z.id)} disabled={bramkarz === z.id || (wPolu.length >= 4 && !wPolu.includes(z.id))} onClick={() => przelacz(z.id)}><ZnakPozycji p={z.pozycja} /><span>{z.nazwisko}{juniorzy.has(z.id) ? <small> junior</small> : <small> kond. {Math.round(z.kondycja)}</small>}</span><b>{Math.round(ocenaHali(z))}</b></button>)}</div>
      <p className="cichy">Trzech następnych siada na ławce i wchodzi w locie, gdy komuś zabraknie sił.</p>
      <div className="w-rzedzie lewo">
        <Przycisk klasa="glowny" powod={powod} onClick={() => graj(piatka, styl, true)}>Gramy</Przycisk>
        <button type="button" disabled={!!powod} onClick={() => graj(piatka, styl, false)}>Rozegraj bez oglądania</button>
        <button type="button" className="lekki" onClick={() => setPiatka(najlepszaPiatka(ludzie))}>Wybierz piątkę za mnie</button>
      </div>
    </Panel>
  );
}

export function Hala({ s }: { s: StanGry }) {
  const { zrob, przejdz } = useGra();
  const [pokaz, setPokaz] = useState<Relacja | null>(null);
  const t = naszaHala(s);
  if (!t) return <Panel tytul="Turniej w hali"><p>Turniej w hali jest raz w roku, w środku zimy. Zaproszenie przyjdzie na ekran „Klub”.</p><button type="button" onClick={() => przejdz('klub')}>Wróć do klubu</button></Panel>;
  if (pokaz) return <Pokaz s={s} m={t.mecze[pokaz.mecz]!} r={pokaz} koniec={() => setPokaz(null)} />;
  const m = naszMeczHali(s);
  const ostatni = t.ostatni && t.mecze[t.ostatni.mecz];
  const faza = t.mecze.filter((x) => x.runda > 3);
  const strzelcy = Object.entries(t.strzelcy).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const graj = (piatka: number[], styl: StylHali, ogladaj: boolean) => {
    if (!zrob({ typ: 'meczHali', piatka, styl }).blad && ogladaj) setPokaz(naszaHala(useGra.getState().stan!)!.ostatni);
    scrollTo(0, 0);
  };
  return (
    <div className="siatka hala">
      <div className="kolumna">
        {ostatni && <Panel tytul="Nasz ostatni mecz" obok={<button type="button" className="lekki" onClick={() => setPokaz(t.ostatni)}>Obejrzyj</button>}><div className="afisz"><NazwaKlubu k={klub(s, ostatni.a)} rozmiar={40} /><b>{wynikTekst(ostatni)}</b><NazwaKlubu k={klub(s, ostatni.b)} rozmiar={40} /></div></Panel>}
        {m ? <Przygotowanie key={t.runda} s={s} t={t} m={m} graj={graj} />
          : <Panel tytul={WYNIK_HALI[t.osiagniete]!}><p>{t.osiagniete === 3 ? 'Puchar stoi na lodówce w klubie, a wieś przez tydzień nie mówi o niczym innym.' : `Puchar zabiera ${pelnaNazwa(klub(s, zwyciezcaHali(t) || s.klubGracza))}. Za rok będzie następny turniej.`} Kiełbasa dla każdego uczestnika.</p><button type="button" className="glowny" onClick={() => przejdz('klub')}>Wróć do klubu</button></Panel>}
      </div>
      <div className="kolumna waska">
        <Grupa s={s} t={t} g={0} /><Grupa s={s} t={t} g={1} />
        {faza.length > 0 && <Panel tytul="Faza pucharowa"><ul className="krotka drabinka">{faza.map((x) => <li key={`${x.runda}-${x.a}`}><small>{RUNDY_HALI[x.runda]}</small><span>{klub(s, x.a).nazwa} – {klub(s, x.b).nazwa}</span><b>{wynikTekst(x)}</b></li>)}</ul></Panel>}
        {strzelcy.length > 0 && <Panel tytul="Nasi strzelcy"><ol className="krotka">{strzelcy.map(([id, n]) => { const z = kto(s, +id); return z && <li key={id}>{nazwaZawodnika(z)} <b>{n}</b></li>; })}</ol></Panel>}
      </div>
    </div>
  );
}

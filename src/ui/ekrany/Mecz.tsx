import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TRANSMISJA } from '../../config/transmisja.ts';
import { MIEJSCA } from '../../config/mecz.ts';
import { dzwiek } from '../../audio/dzwiek.ts';
import { frekwencja, naWynajetym } from '../../sim/club/finanse.ts';
import { minuta } from '../../sim/match/silnik.ts';
import { meczGracza } from '../../sim/season/tydzien.ts';
import { miejsceKlubu } from '../../sim/season/tabela.ts';
import { FORMACJE, type StanGry, type Taktyka, type ZdarzenieMeczu } from '../../sim/model/typy.ts';
import { klub, pelnaNazwa } from '../../sim/stan.ts';
import { komentarz } from '../../state/komentarz.ts';
import { useGra } from '../../state/gra.ts';
import type { Transmisja } from '../../state/transmisja.ts';
import { useUstawienia } from '../../state/ustawienia.ts';
import { oprawaMeczu, wygladLudzi } from '../../state/widokMeczu.ts';
import { maWebGL, type Kamera, type Scena } from '../../view3d/scena.ts';
import { Plotno, type Pomiar } from '../Plotno.tsx';
import { Koszulka, Zakladki, ZnakPozycji } from '../wspolne.tsx';
import { Porownanie } from './Raport.tsx';
import { Suwaki } from './Taktyka.tsx';

const IKONA: Partial<Record<ZdarzenieMeczu['typ'], string>> = { gol: 'GOL', zolta: 'ŻÓŁTA', czerwona: 'CZERWONA', kontuzja: 'URAZ', zmiana: 'ZMIANA', karny: 'KARNY' };

function zagraj(z: ZdarzenieMeczu, ja: 0 | 1): void {
  if (z.typ === 'gol') { dzwiek.siatka(); dzwiek.tlumEmocje(z.druzyna === ja ? 1 : 0.6, 4); } else if (z.typ === 'obrona' || z.typ === 'pudlo') dzwiek.tlumEmocje(0.45, 1.2);
  else if (z.typ === 'poczatek') dzwiek.gwizdek(); else if (z.typ === 'przerwa') dzwiek.gwizdek(2); else if (z.typ === 'koniec') dzwiek.gwizdek(3);
  else if (z.typ === 'faul' || z.typ === 'karny') dzwiek.gwizdek();
}

export function MeczEkran() {
  const { stan, mecz } = useGra();
  if (!stan || !mecz) return null;
  return <Widok key={`${stan.sezon.rok}-${stan.sezon.tydzien}`} s={stan} t={mecz} />;
}

function Widok({ s, t }: { s: StanGry; t: Transmisja }) {
  const { zakonczMecz, liczy } = useGra();
  const u = useUstawienia();
  const m = meczGracza(s)!;
  const ja = t.strona;
  const [, odswiez] = useState(0);
  const [kamera, setKamera] = useState<Kamera>('tv');
  const [zakladka, setZakladka] = useState<'relacja' | 'staty' | 'trener'>('relacja');
  const [bez3d, setBez3d] = useState(() => u.grafika === 'tekst' || !maWebGL());
  const [pomiar, setPomiar] = useState<Pomiar | null>(null);
  const scena = useRef<Scena | null>(null);
  const pamiec = useRef({ wersja: -1, ciecia: 0, zdarzen: 0, os: null as unknown, akcja: 0 });
  const oprawa = useMemo(() => oprawaMeczu(s, m), [s, m]);
  const widzow = useMemo(() => {
    const d = klub(s, m.dom);
    return frekwencja(d, { miejsce: miejsceKlubu(s, d.id), miejsceRywala: miejsceKlubu(s, m.gosc), pogoda: oprawa.pogoda });
  }, [s, m, oprawa]);
  const opcje = useMemo(() => ({
    stadion: oprawa.stadion, budowa: oprawa.budowa, pora: oprawa.pora, pogoda: oprawa.pogoda, wieczor: oprawa.wieczor, widzow,
    barwyGospodarza: klub(s, m.dom).barwy, ludzie: wygladLudzi(s, t.stan, oprawa.barwy), jakosc: u.grafika === 'niska' ? 'niska' as const : 'wysoka' as const,
  }), [oprawa, widzow, s, m, t, u.grafika]);

  /** Jeden krok odtwarzania: czas, dźwięki i odświeżenie napisów tylko wtedy, gdy coś się zmieniło. */
  const krok = useCallback((dt: number) => {
    const p = pamiec.current;
    t.tik(dt);
    const w = t.widok();
    if (w.os !== p.os) { p.os = w.os; p.akcja = 0; }
    while (w.os && !w.powtorka && p.akcja < w.os.akcje.length && w.os.akcje[p.akcja]!.t <= w.t) {
      const a = w.os.akcje[p.akcja++]!;
      if (a.typ === 'podanie' || a.typ === 'glowka') dzwiek.kopniecie(); else if (a.typ === 'strzal') dzwiek.kopniecie(true);
    }
    for (; p.zdarzen < t.zdarzenia.length; p.zdarzen++) {
      const z = t.zdarzenia[p.zdarzen]!;
      if (!t.waznyTryb || z.typ !== 'faul') zagraj(z, ja);
      if (scena.current && z.typ === 'gol') scena.current.emocje = 1.3;
    }
    if (t.ciecia !== p.ciecia) { p.ciecia = t.ciecia; scena.current?.ciecie(); }
    if (t.wersja !== p.wersja) { p.wersja = t.wersja; odswiez((x) => x + 1); }
    return w;
  }, [t, ja]);

  useEffect(() => {
    if (!bez3d) return;
    t.bezObrazu();
    let ostatni = performance.now();
    const i = setInterval(() => { const n = performance.now(); krok(Math.min(0.5, (n - ostatni) / 1000)); ostatni = n; }, 80);
    return () => clearInterval(i);
  }, [bez3d, krok, t]);
  useEffect(() => { dzwiek.tlumStart(widzow); return () => dzwiek.tlumStop(); }, [widzow]);

  const pauza = useCallback((x: boolean) => { t.pauza = x; odswiez((n) => n + 1); }, [t]);
  const tempo = useCallback((x: 1 | 2 | 4) => { t.predkosc = x; u.ustaw({ predkosc: x }); odswiez((n) => n + 1); }, [t, u]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || (e.target instanceof Element && e.target.closest('input,select,textarea'))) return;
      const przycisk = e.target instanceof Element && e.target.closest('button');
      if (e.key === ' ' && !przycisk) { e.preventDefault(); pauza(!t.pauza); } else if (e.key === 'p') pauza(!t.pauza);
      else if (e.key === '1') tempo(1); else if (e.key === '2') tempo(2); else if (e.key === '4') tempo(4);
      else if (e.key === 's') { t.pomin(); odswiez((n) => n + 1); } else if (e.key === 'k') setKamera((k) => (k === 'tv' ? 'taktyka' : 'tv'));
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [t, pauza, tempo]);
  useEffect(() => { if (scena.current) scena.current.kamera = kamera; }, [kamera, bez3d]);

  const [dom, gosc] = [klub(s, m.dom), klub(s, m.gosc)];
  const kluby = [m.dom, m.gosc] as const;
  const relacja = t.zdarzenia.map((z, i) => ({ z, i, tekst: komentarz(s, kluby, z, i) })).reverse();
  const ostatni = relacja[0];
  const tablica = (
    <div className="tablica-wynikow" aria-label={`Wynik ${t.wynik[0]} do ${t.wynik[1]}`}>
      <span><Koszulka barwy={oprawa.barwy[0]} rozmiar={26} />{dom.nazwa}</span><strong data-testid="wynik">{t.wynik[0]}:{t.wynik[1]}</strong><span><Koszulka barwy={oprawa.barwy[1]} rozmiar={26} />{gosc.nazwa}</span>
      <time>{t.koniec ? 'koniec' : `${minuta(t.sekunda)}'`}</time>
    </div>
  );
  return (
    <main className={`mecz ${bez3d ? 'tekstowy' : ''}`}>
      <div className="ekran-meczu">
        {bez3d ? (
          <div className="teletekst relacja-tv">
            <p className="pasek-tv"><span>KOLEJKA {m.kolejka}</span><span>RELACJA TEKSTOWA</span><span>{t.koniec ? 'KONIEC' : `${minuta(t.sekunda)} MIN`}</span></p>
            <div className="wielki-wynik"><div>{pelnaNazwa(dom)}</div><strong data-testid="wynik">{t.wynik[0]}:{t.wynik[1]}</strong><div>{pelnaNazwa(gosc)}</div></div>
            <ol>{relacja.slice(0, 11).map(({ z, i, tekst }) => <li key={i} className={z.typ}><b>{minuta(z.sekunda)}'</b> {tekst}</li>)}</ol>
          </div>
        ) : (
          <>
            <Plotno opcje={opcje} scenaRef={scena} klatka={krok} naBlad={() => setBez3d(true)} pomiar={u.licznikFps ? setPomiar : undefined} opis={`Mecz ${pelnaNazwa(dom)} i ${pelnaNazwa(gosc)} w widoku 3D. Przebieg opisuje relacja obok.`} />
            {tablica}
            {t.trwaPowtorka && <p className="plakietka powtorka">POWTÓRKA <button type="button" onClick={() => t.pomin()}>Pomiń</button></p>}
            {t.przewija && !t.pauza && <p className="plakietka">Przewijamy do następnej ważnej akcji</p>}
            {t.pauza && !t.koniec && <p className="plakietka">PAUZA</p>}
            {ostatni && <p className={`podpis ${ostatni.z.typ}`} key={ostatni.i}>{ostatni.tekst}</p>}
            {naWynajetym(dom) && t.sekunda < 600 && <p className="wynajem">Wynajęty stadion. Własny nie spełnia wymogów ligi.</p>}
            {u.licznikFps && pomiar && <p className="fps">{pomiar.fps.toFixed(0)} FPS, najdłuższa klatka {pomiar.najgorsza.toFixed(0)} ms, {pomiar.wywolania} wywołań, {(pomiar.trojkaty / 1000).toFixed(0)} tys. trójkątów</p>}
          </>
        )}
        <div className="sterowanie" role="toolbar" aria-label="Sterowanie meczem">
          <button type="button" onClick={() => pauza(!t.pauza)} disabled={t.koniec}>{t.pauza ? 'Wznów' : 'Pauza'}</button>
          <Zakladki nazwa="Tempo" opcje={TRANSMISJA.predkosci.map((x) => [x, `x${x}`] as const)} wybrana={t.predkosc as 1 | 2 | 4} ustaw={tempo} />
          <Zakladki nazwa="Co pokazać" opcje={[['wazne', 'Ważne akcje'], ['calosc', 'Cały mecz']] as const} wybrana={t.waznyTryb ? 'wazne' : 'calosc'} ustaw={(x) => { t.waznyTryb = x === 'wazne'; u.ustaw({ wazne: t.waznyTryb }); odswiez((n) => n + 1); }} />
          {!bez3d && <Zakladki nazwa="Kamera" opcje={[['tv', 'Telewizyjna'], ['taktyka', 'Z góry']] as const} wybrana={kamera === 'taktyka' ? 'taktyka' : 'tv'} ustaw={setKamera} />}
          {!t.koniec && <button type="button" className="lekki" onClick={() => { t.doKonca(); odswiez((n) => n + 1); }}>Przewiń do końca</button>}
          {t.koniec && <button type="button" className="glowny" aria-disabled={liczy || undefined} onClick={() => void zakonczMecz()}>{liczy ? 'Trwa kolejka…' : 'Zobacz raport ›'}</button>}
        </div>
      </div>
      <aside className="bok-meczu">
        <Zakladki nazwa="Panel boczny" opcje={[['relacja', 'Relacja'], ['staty', 'Statystyki'], ['trener', 'Zmiany i taktyka']] as const} wybrana={zakladka} ustaw={(x) => { setZakladka(x); if (x === 'trener' && !t.koniec) pauza(true); }} />
        {zakladka === 'relacja' && <ol className="relacja" aria-live="polite">{relacja.slice(0, 40).map(({ z, i, tekst }) => <li key={i} className={z.typ}><b>{minuta(z.sekunda)}'</b><span>{IKONA[z.typ] && <em>{IKONA[z.typ]}</em>} {tekst}</span></li>)}</ol>}
        {zakladka === 'staty' && <Porownanie staty={t.staty} />}
        {zakladka === 'trener' && <Trener s={s} t={t} wroc={() => { setZakladka('relacja'); pauza(false); }} odswiez={() => odswiez((n) => n + 1)} />}
      </aside>
    </main>
  );
}

function Trener({ s, t, wroc, odswiez }: { s: StanGry; t: Transmisja; wroc: () => void; odswiez: () => void }) {
  const powiedz = useGra((g) => g.powiedz);
  const d = t.stan.druzyny[t.strona];
  const czekaja = t.decyzje.filter((x) => x.faza === t.fazaDecyzji);
  const obecna: Taktyka = Object.assign({ ...d.taktyka }, ...czekaja.map((x) => x.taktyka ?? {}));
  const [plan, setPlan] = useState<Partial<Taktyka>>({});
  const [schodzi, setSchodzi] = useState<number | null>(null);
  const zmiany = czekaja.filter((x) => x.zmiana).map((x) => x.zmiana!);
  const nazwisko = (id: number) => s.zawodnicy[id]!.nazwisko;
  const zostalo = d.zmiany - zmiany.length;
  const nowa = { ...obecna, ...plan };
  const rozne = (['formacja', 'pressing', 'tempo', 'nastawienie'] as const).some((k) => nowa[k] !== obecna[k]);
  if (t.koniec) return <p>Mecz się skończył. Wnioski znajdziesz w raporcie.</p>;
  return (
    <div className="trener">
      <h3>Zmiany: zostało {zostalo}</h3>
      {zmiany.map((z) => <p key={z.schodzi} className="znacznik">Czeka: {nazwisko(z.wchodzi)} za {nazwisko(z.schodzi)}</p>)}
      <p className="cichy">{schodzi === null ? 'Wybierz, kto schodzi.' : `Schodzi ${nazwisko(schodzi)}. Wybierz, kto wchodzi.`}</p>
      <div className="listy">
        <ul aria-label="Na boisku">{d.boisko.map((i, nr) => {
          const z = d.zawodnicy[i];
          if (!z) return null;
          return <li key={z.id}><button type="button" aria-pressed={schodzi === z.id} disabled={zostalo <= 0 || zmiany.some((x) => x.schodzi === z.id)} onClick={() => setSchodzi(schodzi === z.id ? null : z.id)}><ZnakPozycji p={MIEJSCA[d.taktyka.formacja][nr]!} /><span>{nazwisko(z.id)}{z.zolte > 0 && <small>żółta kartka</small>}</span><b title="Kondycja">{Math.round(z.kondycja)}</b></button></li>;
        })}</ul>
        <ul aria-label="Ławka">{d.lawka.map((i) => {
          const z = d.zawodnicy[i]!;
          return <li key={z.id}><button type="button" disabled={schodzi === null || zmiany.some((x) => x.wchodzi === z.id)} onClick={() => {
            const blad = t.zdecyduj({ zmiana: { schodzi: schodzi!, wchodzi: z.id } });
            if (blad) powiedz(blad, 'zly');
            setSchodzi(null);
            odswiez();
          }}><ZnakPozycji p={z.pozycja} /><span>{nazwisko(z.id)}</span><b title="Kondycja">{Math.round(z.kondycja)}</b></button></li>;
        })}</ul>
      </div>
      <h3>Taktyka</h3>
      <Zakladki nazwa="Formacja" opcje={FORMACJE.map((f) => [f, f] as const)} wybrana={nowa.formacja} ustaw={(formacja) => setPlan({ ...plan, formacja })} />
      <Suwaki t={nowa} ustaw={(x) => setPlan({ ...plan, ...x })} />
      <div className="przyciski">
        <button type="button" className="glowny" onClick={() => {
          if (rozne) t.zdecyduj({ taktyka: { formacja: nowa.formacja, pressing: nowa.pressing, tempo: nowa.tempo, nastawienie: nowa.nastawienie } });
          setPlan({});
          wroc();
        }}>{rozne ? 'Zmień taktykę i graj dalej' : 'Graj dalej'}</button>
      </div>
      <label className="wiersz-ust"><span>Asystent robi zmiany sam</span><input type="checkbox" checked={obecna.autoZmiany} onChange={(e) => { t.zdecyduj({ taktyka: { autoZmiany: e.target.checked } }); odswiez(); }} /></label>
    </div>
  );
}

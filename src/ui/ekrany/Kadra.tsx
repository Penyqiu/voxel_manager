import { CoJesli } from '../coJesli.tsx';
import { lazy, Suspense, useState } from 'react';
import { KADRA } from '../../config/zawodnicy.ts';
import { OPIS_CHARAKTERU } from '../../content/ludzie.ts';
import { relacjeZawodnika, szansaZgody } from '../../sim/club/relacje.ts';
import { klubNaOgranie, naszychNaWypozyczeniu, powodBezOddania } from '../../sim/club/wypozyczenia.ts';
import { odprawaZawodnika, powodBezPrzedluzenia, przedzial, WYPOZYCZONY, wartosc, zadaniePrzedluzenia } from '../../sim/club/transfery.ts';
import { jestZawodowa } from '../../sim/model/generator.ts';
import { dostepny, forma, nazwaZawodnika, silaZawodnika } from '../../sim/model/zawodnik.ts';
import { CECHY, POZYCJE, type Pozycja, type StanGry, type Zawodnik } from '../../sim/model/typy.ts';
import { mojaKadra, mojKlub, nazwaSezonu, pelnaNazwa, klub } from '../../sim/stan.ts';
import { srednia } from '../../sim/liczby.ts';
import { Buzia, Wielokat } from '../obrazki.tsx';
import { LIGI } from '../../config/ligi.ts';
import { Hierarchia, NaukaZawodnika } from '../warsztat.tsx';
import { useGra } from '../../state/gra.ts';
import { CECHA, ile, morale, POZYCJA, x1, zl } from '../format.ts';
import { Gwiazdki, Okno, Panel, Pasek, Potwierdz, Przycisk, Stan, Wartosc, Zakladki, ZnakPozycji } from '../wspolne.tsx';
import { Podstrony } from '../podstrony.tsx';
import { Forma, MiejsceNaBoisku } from '../wykresy.tsx';

const Figurka = lazy(() => import('../Figurka.tsx').then((m) => ({ default: m.Figurka })));

type Kolumna = 'pozycja' | 'nazwisko' | 'wiek' | 'sila' | 'kondycja' | 'morale' | 'mecze' | 'gole' | 'ocena' | 'wartosc' | 'umowa';
const SORTOWANIE: readonly (readonly [Kolumna, string])[] = [['pozycja', 'pozycja'], ['nazwisko', 'nazwisko'], ['wiek', 'wiek'], ['sila', 'siła'], ['kondycja', 'kondycja'], ['morale', 'morale'], ['mecze', 'mecze'], ['gole', 'gole'], ['ocena', 'ocena'], ['wartosc', 'wartość'], ['umowa', 'umowa']];
const sredniaOcena = (z: Zawodnik): number => (z.stat.mecze ? z.stat.sumaOcen / z.stat.mecze : 0);

/** Strzałka i liczba: ile siły przybyło przez ostatnie tygodnie. */
export function Trend({ z }: { z: Zawodnik }) {
  const t = z.trend;
  if (!t || t.length < 2) return <span className="cichy">–</span>;
  const d = t.at(-1)! - t[0]!;
  return <span className={d > 0.15 ? 'plus' : d < -0.15 ? 'minus' : 'cichy'}>{d > 0.15 ? '▲' : d < -0.15 ? '▼' : '='} {d > 0 ? '+' : ''}{x1(d)}</span>;
}

export function KadraEkran({ s }: { s: StanGry }) {
  const [kol, setKol] = useState<Kolumna>('pozycja');
  const [malejaco, setMalejaco] = useState(false);
  const [filtr, setFiltr] = useState<'wszyscy' | Pozycja | 'zdolni'>('wszyscy');
  const [karta, setKarta] = useState<number | null>(null);
  const { zrob, powiedz } = useGra();
  const k = mojKlub(s);
  const zawodowa = jestZawodowa(k.poziom);
  const liga = LIGI[k.poziom].sila;
  const kz = mojaKadra(s);
  const klucz: Record<Kolumna, (z: Zawodnik) => number | string> = {
    pozycja: (z) => POZYCJE.indexOf(z.pozycja) * 100 - silaZawodnika(z), nazwisko: (z) => z.nazwisko, wiek: (z) => z.wiek, sila: silaZawodnika,
    kondycja: (z) => z.kondycja, morale: (z) => z.morale, mecze: (z) => z.stat.mecze, gole: (z) => z.stat.gole, ocena: sredniaOcena,
    wartosc: (z) => wartosc(z, k.poziom, s.sezon.rok), umowa: (z) => z.kontrakt.doSezonu * 1e7 + z.kontrakt.pensja,
  };
  const lista = kz.filter((z) => filtr === 'wszyscy' || (filtr === 'zdolni' ? dostepny(z) : z.pozycja === filtr)).sort((a, b) => {
    const [x, y] = [klucz[kol](a), klucz[kol](b)];
    const r = typeof x === 'string' ? x.localeCompare(y as string, 'pl') : x - (y as number);
    return malejaco ? -r : r;
  });
  const sortuj = (c: Kolumna, odwroc: boolean) => { setMalejaco(odwroc ? !malejaco : !['pozycja', 'nazwisko', 'wiek', 'umowa'].includes(c)); setKol(c); };
  const th = (c: Kolumna, nazwa: string, tytul?: string) => (
    <th scope="col" aria-sort={kol === c ? (malejaco ? 'descending' : 'ascending') : 'none'}>
      <button type="button" title={tytul} onClick={() => sortuj(c, kol === c)}>{nazwa}{kol === c && <span aria-hidden="true">{malejaco ? ' ▼' : ' ▲'}</span>}</button>
    </th>
  );
  const wybrany = karta !== null ? s.zawodnicy[karta] : undefined;
  const poza = naszychNaWypozyczeniu(s);
  const szatnia = s.relacje.map((r) => ({ ...r, kto: [s.zawodnicy[r.a]!, s.zawodnicy[r.b]!] }));
  return (<Podstrony klucz="kadra" strony={[['Zawodnicy',
    <Panel tytul={`Kadra: ${ile(kz.length, 'zawodnik', 'zawodników', 'zawodników')}`} obok={
      <Zakladki nazwa="Filtr kadry" wybrana={filtr} ustaw={setFiltr} opcje={[['wszyscy', 'Wszyscy'], ['BR', 'Bramkarze'], ['OB', 'Obrońcy'], ['PO', 'Pomocnicy'], ['NA', 'Napastnicy'], ['zdolni', 'Zdolni do gry']] as const} />}>
      <div className="sortowanie-kart">
        <label>Sortuj: <select value={kol} onChange={(e) => sortuj(e.target.value as Kolumna, false)}>{SORTOWANIE.filter(([c]) => c !== 'umowa' || zawodowa).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
        <button type="button" onClick={() => setMalejaco(!malejaco)}>{malejaco ? 'Malejąco ▼' : 'Rosnąco ▲'}</button>
      </div>
      <table className="dane z-nazwiskiem karty kadra">
        <thead><tr>{th('pozycja', 'Poz.', 'Pozycja')}{th('nazwisko', 'Zawodnik')}{th('wiek', 'Wiek')}{th('sila', 'Siła')}<th scope="col">Klasa</th><th scope="col">Trend</th>{th('kondycja', 'Kondycja')}{th('morale', 'Morale')}{th('mecze', 'Mecze')}{th('gole', 'Gole')}{th('ocena', 'Ocena', 'Średnia ocena w sezonie')}{th('wartosc', 'Wartość')}{zawodowa && th('umowa', 'Umowa')}<th scope="col">Stan</th></tr></thead>
        <tbody>
          {lista.map((z) => (
            <tr key={z.id} className={dostepny(z) ? '' : 'poza-gra'}>
              <td><ZnakPozycji p={z.pozycja} /></td>
              <td><div className="z-buzia"><Buzia z={z} /><div><button type="button" className="link" onClick={() => setKarta(z.id)}>{nazwaZawodnika(z)}</button>{z.id === s.kapitan && <em className="opaska" title="Kapitan">C</em>}<small title={OPIS_CHARAKTERU[z.charakter].opis}>{z.zawod}{z.charakter !== 'zwykly' && `, ${OPIS_CHARAKTERU[z.charakter].nazwa}`}</small></div></div></td>
              <td data-l="Wiek">{z.wiek}</td><td className="k-sila"><Wartosc x={silaZawodnika(z)} liga={liga} /></td><td data-l="Klasa"><Gwiazdki x={silaZawodnika(z)} liga={liga} /></td><td data-l="Trend"><Trend z={z} /></td>
              <td data-l="Kondycja"><Pasek x={z.kondycja} opis="Kondycja" zle={50} /></td><td data-l="Morale"><Pasek x={z.morale} opis={`Morale ${morale(z.morale)}`} zle={35} dobrze={55} /></td>
              <td data-l="Mecze">{z.stat.mecze}</td><td data-l="Gole">{z.stat.gole}</td><td data-l="Ocena">{z.stat.mecze ? x1(sredniaOcena(z)) : '–'}</td><td className="kwota" data-l="Wartość">{zl(wartosc(z, k.poziom, s.sezon.rok))}</td>
              {zawodowa && <td className="kwota" data-l="Umowa">{zl(z.kontrakt.pensja)}<small>do {nazwaSezonu(z.kontrakt.doSezonu)}</small></td>}
              <td><Stan z={z} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="cichy">Minimum to {KADRA.minimum} zawodników, maksimum {KADRA.maksimum}. {zawodowa ? 'Pensje podane są za cały sezon.' : 'W tej lidze gra się za premie, bez pensji.'}</p>
      {wybrany && <KartaZawodnika s={s} z={wybrany} zamknij={() => setKarta(null)} />}
    </Panel>],
    ['Szatnia', <div className="kolumna">
    <Hierarchia s={s} />
    <Panel tytul="Szatnia" obok={<span className="cichy">{s.poRozmowie ? 'Rozmowa w tym tygodniu już była.' : 'Możesz odbyć jedną rozmowę w tygodniu.'}</span>}>
      {szatnia.length ? <ul className="szatnia-lista">{szatnia.map((r) => (
        <li key={`${r.a}-${r.b}`}>
          <span><b>{r.typ === 'przyjazn' ? 'Kumple' : r.bracia ? 'Skłóceni bracia' : 'Kłótnia'}:</b> {r.kto.map(nazwaZawodnika).join(' i ')}<small>{r.typ === 'przyjazn' ? 'Razem na boisku grają trochę lepiej. Gdy jeden odejdzie, drugi posmutnieje.' : 'Razem na boisku grają gorzej. Pogódź ich albo nie wystawiaj obu naraz.'}</small></span>
          {r.typ === 'klotnia' && <Przycisk powod={s.poRozmowie ? 'Następna rozmowa za tydzień.' : null} onClick={() => { const w = zrob({ typ: 'pogodz', a: r.a, b: r.b }); if (!w.blad) powiedz(w.zgoda ? 'Podali sobie ręce.' : 'Nie pomogło. Spróbuj za tydzień.', w.zgoda ? 'dobry' : 'zly'); }}>Pogódź (szansa {Math.round(szansaZgody(s) * 100)}%)</Przycisk>}
        </li>
      ))}</ul> : <p className="cichy">W szatni spokój. Nikt się nie kłóci i nikt nikogo szczególnie nie lubi.</p>}
    </Panel>
    </div>, szatnia.filter((r) => r.typ === 'klotnia').length],
    poza.length > 0 && ['Na wypożyczeniu', <Panel tytul="Na wypożyczeniu">
      <table className="dane z-nazwiskiem"><thead><tr><th scope="col">Poz.</th><th scope="col">Zawodnik</th><th scope="col">Wiek</th><th scope="col">Siła</th><th scope="col">Trend</th><th scope="col">Gdzie gra</th><th scope="col">Mecze</th><th scope="col">Gole</th></tr></thead>
        <tbody>{poza.map((z) => <tr key={z.id}><td><ZnakPozycji p={z.pozycja} /></td><td>{nazwaZawodnika(z)}{z.wypozyczenie!.junior && <small>junior</small>}</td><td>{z.wiek}</td><td className="wazna">{Math.round(silaZawodnika(z))}</td><td><Trend z={z} /></td><td>{pelnaNazwa(klub(s, z.klubId!))}</td><td>{z.stat.mecze}</td><td>{z.stat.gole}</td></tr>)}</tbody></table>
      <p className="cichy">Wrócą po sezonie. Pensję płaci im tymczasowy klub.</p>
    </Panel>],
  ]} />);
}

export function Cechy({ s, z }: { s: StanGry; z: Zawodnik }) {
  const liga = LIGI[mojKlub(s).poziom].sila;
  return (
    <table className="cechy"><tbody>
      {CECHY.filter((c) => c !== 'bramkarstwo' || z.pozycja === 'BR').map((c) => {
        const [a, b] = przedzial(s, z, z.cechy[c], c);
        const d = z.cechyStart ? z.cechy[c] - z.cechyStart[c] : 0;
        return (
          <tr key={c}><th scope="row">{CECHA[c]}</th>
            <td><span className="skala"><span style={a === b ? { left: 0, width: `${a}%` } : { left: `${a}%`, width: `${Math.max(1.5, b - a)}%` }} /></span></td>
            <td><Wartosc x={(a + b) / 2} liga={liga} tekst={a === b ? String(a) : `${a}–${b}`} /></td>
            <td>{Math.abs(d) >= 0.5 && <span className={d > 0 ? 'plus' : 'minus'}>{d > 0 ? '▲ +' : '▼ '}{x1(d)}</span>}</td></tr>
        );
      })}
    </tbody></table>
  );
}

function KartaZawodnika({ s, z, zamknij }: { s: StanGry; z: Zawodnik; zamknij: () => void }) {
  const { zrob } = useGra();
  const [zwolnij, setZwolnij] = useState(false);
  const [sezony, setSezony] = useState<1 | 2 | 3>(2);
  const k = mojKlub(s);
  const zawodowa = jestZawodowa(k.poziom);
  const f = forma(z);
  const liga = LIGI[k.poziom].sila;
  if (zwolnij) return <Potwierdz tytul={`Zwolnić: ${nazwaZawodnika(z)}?`} tekst={<><p>{`Zawodnik odejdzie od razu i nie dostaniesz za niego pieniędzy. ${odprawaZawodnika(s, z) ? `Odprawa: ${zl(odprawaZawodnika(s, z))}, czyli ćwierć pensji za każdy sezon umowy. W kasie zostanie ${zl(mojKlub(s).saldo - odprawaZawodnika(s, z))}.` : 'Odprawa się nie należy.'}`}</p><CoJesli s={s} teraz={-odprawaZawodnika(s, z)} rocznie={z.kontrakt.pensja} /></>} tak="Zwolnij" naNie={() => setZwolnij(false)} naTak={() => { setZwolnij(false); if (!zrob({ typ: 'zwolnijZawodnika', zawodnik: z.id }).blad) zamknij(); }} />;
  return (
    <Okno tytul={nazwaZawodnika(z)} zamknij={zamknij} szerokie znak={<Buzia z={z} rozmiar={56} />}>
      <div className="siatka dwie profil">
        <div className="sylwetka">
          <Suspense fallback={<div className="figurka" />}><Figurka s={s} z={z} /></Suspense>
          <div><h3>Ostatnie oceny</h3><Forma oceny={z.oceny} /></div>
          <div><h3>Gdzie gra</h3><MiejsceNaBoisku z={z} /></div>
        </div>
        <div>
          <p><ZnakPozycji p={z.pozycja} /> {POZYCJA[z.pozycja]}{z.poboczne.length > 0 && `, może też grać jako ${z.poboczne.map((p) => POZYCJA[p]).join(' i ')}`}. {ile(z.wiek, 'rok', 'lata', 'lat')}, {z.zawod}. {z.klubId ? pelnaNazwa(klub(s, z.klubId)) : ''}</p>
          <dl className="fakty">
            <div><dt>Siła</dt><dd><Wartosc x={silaZawodnika(z)} liga={liga} /> <Gwiazdki x={silaZawodnika(z)} liga={liga} /></dd></div>
            <div><dt>Rozwój</dt><dd>{z.potencjal - silaZawodnika(z) > 8 ? 'duży zapas' : z.potencjal - silaZawodnika(z) > 3 ? 'może jeszcze urosnąć' : 'blisko szczytu'}</dd></div>
            <div><dt>Forma</dt><dd>{f > 0.01 ? 'rośnie' : f < -0.01 ? 'spada' : 'zwykła'}{z.oceny.length > 0 && ` (${z.oceny.map(x1).join(' · ')})`}</dd></div>
            <div><dt>Morale</dt><dd>{morale(z.morale)}, {Math.round(z.morale)}</dd></div>
            <div><dt>Charakter</dt><dd>{OPIS_CHARAKTERU[z.charakter].nazwa}<small>{OPIS_CHARAKTERU[z.charakter].opis}</small></dd></div>
            {relacjeZawodnika(s, z.id).map((r) => <div key={r.drugi}><dt>{r.typ === 'klotnia' ? 'Skłócony z' : 'Kumpel'}</dt><dd>{nazwaZawodnika(s.zawodnicy[r.drugi]!)}{r.bracia && ' (brat)'}</dd></div>)}
            {z.wypozyczenie && <div><dt>Wypożyczony z</dt><dd>{pelnaNazwa(klub(s, z.wypozyczenie.klub))}, wraca {z.wypozyczenie.powrot % 26 ? 'na początku zimy' : 'po sezonie'}</dd></div>}
            {!!z.powolania && <div><dt>Powołania do kadry</dt><dd>{z.powolania}</dd></div>}
            {z.wychowanek && <div><dt>Pochodzenie</dt><dd>nasz wychowanek</dd></div>}
            <div><dt>Stan</dt><dd><Stan z={z} /></dd></div>
            <div><dt>Kariera</dt><dd>{ile(z.meczeKariera + z.stat.mecze, 'mecz', 'mecze', 'meczów')}, {ile(z.goleKariera + z.stat.gole, 'gol', 'gole', 'goli')}</dd></div>
            <div><dt>Ten sezon</dt><dd>{ile(z.stat.gole, 'gol', 'gole', 'goli')}, {ile(z.stat.asysty, 'asysta', 'asysty', 'asyst')}, kartki żółte: {z.stat.zolte}, czerwone: {z.stat.czerwone}{z.stat.mecze > 0 && `, średnia ${x1(srednia([sredniaOcena(z)]))}`}</dd></div>
            {z.obietnica && <div><dt>Obietnica</dt><dd>miejsce w składzie. Występy od początku: {z.obietnica.wystepy}, mecze: {z.obietnica.mecze}</dd></div>}
            {z.id === s.kibice.ulubieniec && <div><dt>Trybuny</dt><dd>ulubieniec kibiców, jego odejście wywoła protest</dd></div>}
          </dl>
        </div>
        <div>
          <Wielokat liga={liga} osie={CECHY.filter((c) => (c === 'bramkarstwo') === (z.pozycja === 'BR') || (c !== 'bramkarstwo' && c !== 'strzal')).map((c) => ({ nazwa: CECHA[c], x: z.cechy[c] }))} />
          <Cechy s={s} z={z} />
          <small>Przerywana linia i kolory porównują go z przeciętnym zawodnikiem tej ligi.</small>
        </div>
      </div>
      {zawodowa && !z.wypozyczenie && (
        <div className="umowa">
          <p>Umowa: {zl(z.kontrakt.pensja)} za sezon, do końca {nazwaSezonu(z.kontrakt.doSezonu)}. Za nową chce <b>{zl(zadaniePrzedluzenia(s, z))}</b> za sezon.</p>
          <Zakladki nazwa="Długość umowy" opcje={[[1, '+1 sezon'], [2, '+2 sezony'], [3, '+3 sezony']] as const} wybrana={sezony} ustaw={setSezony} />
          <CoJesli s={s} rocznie={z.kontrakt.pensja - zadaniePrzedluzenia(s, z)} />
          <Przycisk powod={powodBezPrzedluzenia(s, z, sezony)} onClick={() => { if (!zrob({ typ: 'przedluzKontrakt', zawodnik: z.id, sezony }).blad) useGra.getState().powiedz(`Umowa podpisana: ${nazwaZawodnika(z)}.`); }}>Przedłuż umowę</Przycisk>
        </div>
      )}
      {!z.wypozyczenie && <NaukaZawodnika s={s} z={z} />}
      <div className="przyciski">
        <Przycisk powod={s.poRozmowie ? 'Następna rozmowa za tydzień.' : null} onClick={() => { if (!zrob({ typ: 'porozmawiaj', zawodnik: z.id }).blad) useGra.getState().powiedz(`${nazwaZawodnika(z)} wychodzi z rozmowy w lepszym humorze.`); }}>Porozmawiaj w cztery oczy</Przycisk>
        {!z.wypozyczenie && <Przycisk powod={powodBezOddania(s, z)} onClick={() => { const gdzie = klubNaOgranie(s, z)!; if (!zrob({ typ: 'oddajNaOgranie', zawodnik: z.id }).blad) { useGra.getState().powiedz(`${nazwaZawodnika(z)} gra do końca sezonu w klubie ${pelnaNazwa(gdzie)}.`); zamknij(); } }}>Wypożycz do końca sezonu{powodBezOddania(s, z) ? '' : `: ${pelnaNazwa(klubNaOgranie(s, z)!)}`}</Przycisk>}
        {!z.wypozyczenie && <button type="button" onClick={() => zrob({ typ: 'wystawNaSprzedaz', zawodnik: z.id, naSprzedaz: !z.naSprzedaz })}>{z.naSprzedaz ? 'Zdejmij z listy sprzedaży' : 'Wystaw na sprzedaż'}</button>}
        <Przycisk klasa="grozny" powod={z.wypozyczenie ? WYPOZYCZONY : k.kadra.length <= KADRA.minimum ? 'Kadra jest za mała, żeby kogoś zwolnić.' : null} onClick={() => setZwolnij(true)}>Zwolnij z klubu</Przycisk>
      </div>
    </Okno>
  );
}

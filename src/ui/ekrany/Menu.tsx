import { useCallback, useEffect, useRef, useState } from 'react';
import { LIGI } from '../../config/ligi.ts';
import { ZAJAWKI } from '../../content/komentarz.ts';
import { nazwaLigi, nazwaSezonu } from '../../sim/stan.ts';
import { SCENARIUSZE } from '../../config/kariera.ts';
import { SCENARIUSZE_TEKSTY } from '../../content/kariera.ts';
import { OPIS_TRUDNOSCI } from '../../content/otoczenie.ts';
import { TRUDNOSC } from '../../config/otoczenie.ts';
import { SCENARIUSZE_ID, TRUDNOSCI, type Scenariusz, type Barwy, type Trudnosc, type Wzor } from '../../sim/model/typy.ts';
import { AUTOZAPIS, listaZapisow, MIEJSCA_ZAPISU, POPRZEDNI_AUTOZAPIS, usunZapis, zapiszTekst, type MiejsceZapisu, type OpisZapisu } from '../../save/zapis.ts';
import { useGra } from '../../state/gra.ts';
import { DOMYSLNE, useUstawienia } from '../../state/ustawienia.ts';
import { ZNAKI_GRACZA, type Znak } from '../../content/herby.ts';
import { opisTygodnia } from '../format.ts';
import { Herb } from '../herb.tsx';
import { Koszulka, Panel, Potwierdz, Zakladki } from '../wspolne.tsx';

function useZapisy(): [OpisZapisu[] | null, () => void] {
  const [lista, setLista] = useState<OpisZapisu[] | null>(null);
  const odswiez = useCallback(() => { listaZapisow().then(setLista, () => setLista([])); }, []);
  useEffect(odswiez, [odswiez]);
  return [lista, odswiez];
}
const opis = (z: OpisZapisu): string => `${z.klub}, ${nazwaLigi(z)}, ${z.pozycja}. miejsce, sezon ${nazwaSezonu(z.rok)}, ${opisTygodnia(z.tydzien).toLowerCase()}`;

export function Menu() {
  const { przejdz, wczytajZ } = useGra();
  const [zapisy] = useZapisy();
  const auto = zapisy?.find((z) => z.miejsce === AUTOZAPIS);
  return (
    <main className="tytulowa">
      <div className="start">
        <h1>B-KLASA</h1>
        <p>Od ostatniej ligi w kraju do mistrza Polski. Osiem szczebli, osiemdziesiąt klubów i jeden trener.</p>
        <nav aria-label="Menu główne">
          {auto && <button type="button" className="glowny" onClick={() => void wczytajZ(AUTOZAPIS)}>Kontynuuj<small>{opis(auto)}</small></button>}
          <button type="button" className={auto ? '' : 'glowny'} onClick={() => przejdz('nowa')}>Nowa gra</button>
          <button type="button" onClick={() => przejdz('zapisy')}>Wczytaj lub importuj</button>
          <button type="button" onClick={() => przejdz('ustawienia')}>Ustawienia</button>
        </nav>
        <ul aria-label="Z ostatniej chwili">{ZAJAWKI.slice(0, 3).map((z) => <li key={z}>{z}</li>)}</ul>
      </div>
    </main>
  );
}

const WZORY: readonly (readonly [Wzor, string])[] = [['gladkie', 'Gładka'], ['pasy', 'Pasy'], ['polowki', 'Połówki'], ['szarfa', 'Szarfa']];
const KOLORY = [['#1f6b3a', 'zielony'], ['#c62828', 'czerwony'], ['#1e5aa8', 'niebieski'], ['#f2c230', 'żółty'], ['#ffffff', 'biały'], ['#222222', 'czarny'], ['#ef6c00', 'pomarańczowy'], ['#6a1b3a', 'bordowy'], ['#5fa8d8', 'błękitny']] as const;

export function NowaGra() {
  const { przejdz, zacznij } = useGra();
  const [nazwa, setNazwa] = useState('Piorun');
  const [miejscowosc, setMiejscowosc] = useState('Dolne Górki');
  const [barwy, setBarwy] = useState<Barwy>({ koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' });
  const [herb, setHerb] = useState<Znak>('piorun');
  const [trudnosc, setTrudnosc] = useState<Trudnosc>('zwykly');
  const [wyzwanie, setWyzwanie] = useState<Scenariusz | 'kariera'>('kariera');
  const [seed, setSeed] = useState('');
  const blad = !nazwa.trim() ? 'Podaj nazwę klubu.' : !miejscowosc.trim() ? 'Podaj miejscowość.' : '';
  const kolor = (etykieta: string, pole: 'koszulka' | 'dodatek' | 'spodenki') => (
    <fieldset className="kolory"><legend>{etykieta}</legend>
      {KOLORY.map(([k, n]) => <label key={k} title={n}><input type="radio" name={pole} checked={barwy[pole] === k} onChange={() => setBarwy({ ...barwy, [pole]: k })} aria-label={n} /><span style={{ background: k }} /></label>)}
    </fieldset>
  );
  return (
    <main className="poza">
      <form className="panel nowa" onSubmit={(e) => {
        e.preventDefault();
        if (!blad) void zacznij(seed.trim() || Math.random().toString(36).slice(2, 10), { nazwa: nazwa.trim(), miejscowosc: miejscowosc.trim(), barwy, herb }, trudnosc, wyzwanie === 'kariera' ? undefined : wyzwanie);
      }}>
        <header><h1>Załóż klub</h1></header>
        <div className="dwie">
          <div className="pola">
            <label>Nazwa klubu<input value={nazwa} maxLength={16} onChange={(e) => setNazwa(e.target.value)} /></label>
            <label>Miejscowość<input value={miejscowosc} maxLength={20} onChange={(e) => setMiejscowosc(e.target.value)} /></label>
            {kolor('Koszulka', 'koszulka')}
            {kolor('Drugi kolor', 'dodatek')}
            {kolor('Spodenki', 'spodenki')}
            <div><b>Wzór koszulki</b><Zakladki nazwa="Wzór koszulki" opcje={WZORY} wybrana={barwy.wzor} ustaw={(wzor) => setBarwy({ ...barwy, wzor })} /></div>
            <div><b>Znak na herbie</b><div className="znaki" role="group" aria-label="Znak na herbie">{ZNAKI_GRACZA.map(([z, n]) => <button type="button" key={z} title={n} aria-label={n} aria-pressed={herb === z} onClick={() => setHerb(z)}><Herb k={{ id: 72, nazwa, herb: z }} barwy={barwy} rozmiar={34} /></button>)}</div></div>
            <div><b>Poziom trudności</b><Zakladki nazwa="Poziom trudności" opcje={TRUDNOSCI.map((t) => [t, OPIS_TRUDNOSCI[t].nazwa] as const)} wybrana={trudnosc} ustaw={setTrudnosc} /><small className="cichy">{OPIS_TRUDNOSCI[trudnosc].opis}</small></div>
            <div><b>Rodzaj gry</b><Zakladki nazwa="Rodzaj gry" opcje={[['kariera', 'Zwykła kariera'] as const, ...SCENARIUSZE_ID.map((x) => [x, SCENARIUSZE_TEKSTY[x].nazwa] as const)]} wybrana={wyzwanie} ustaw={setWyzwanie} />
              <small className="cichy">{wyzwanie === 'kariera' ? 'Od B-klasy po Ekstraklasę, bez limitu sezonów.' : <>{SCENARIUSZE_TEKSTY[wyzwanie].opis} <b>{SCENARIUSZE_TEKSTY[wyzwanie].cel}</b> {SCENARIUSZE_TEKSTY[wyzwanie].zasady}</>}</small></div>
            <details><summary>Ustawienia zaawansowane</summary>
              <label>Seed świata<input value={seed} maxLength={24} placeholder="losowy" onChange={(e) => setSeed(e.target.value)} /><small>Ten sam seed daje te same kluby i tych samych zawodników.</small></label>
            </details>
          </div>
          <div className="podglad"><div className="podglad-klubu"><Koszulka barwy={barwy} rozmiar={150} /><Herb k={{ id: 72, nazwa, herb }} barwy={barwy} rozmiar={96} /></div><strong>{nazwa} {miejscowosc}</strong><span>{LIGI[wyzwanie === 'kariera' ? 8 : SCENARIUSZE[wyzwanie].poziom].nazwa}, sezon 1998/99</span><span>{wyzwanie === 'bankrut' ? 'Na koncie dług i list od komornika' : wyzwanie === 'kara' ? 'W tabeli minus dziewięć punktów' : `Na koncie ${TRUDNOSC[trudnosc].saldo} zł i dużo wiary`}</span></div>
        </div>
        <div className="przyciski"><button type="button" onClick={() => przejdz('menu')}>Wróć</button><button type="submit" className="glowny" disabled={!!blad}>Zacznij karierę</button>{blad && <small>{blad}</small>}</div>
      </form>
    </main>
  );
}

const NAZWY: Record<MiejsceZapisu, string> = { 1: 'Miejsce 1', 2: 'Miejsce 2', 3: 'Miejsce 3', auto: 'Autozapis', 'auto-poprzedni': 'Poprzedni autozapis' };

export function Zapisy() {
  const { stan, zapiszW, wczytajZ, importuj, powiedz, przejdz, poprzedni } = useGra();
  const [zapisy, odswiez] = useZapisy();
  const [pytanie, setPytanie] = useState<{ co: 'nadpisz' | 'usun' | 'wczytaj'; m: MiejsceZapisu } | null>(null);
  const plik = useRef<HTMLInputElement>(null);
  const zapis = async (m: MiejsceZapisu) => { await zapiszW(m); odswiez(); };
  const eksport = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([zapiszTekst(stan!)], { type: 'application/json' }));
    a.download = `b-klasa-${stan!.sezon.rok}-${stan!.sezon.tydzien + 1}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  };
  return (
    <Panel tytul="Zapisane gry" klasa="zapisy">
      {([...MIEJSCA_ZAPISU, AUTOZAPIS, POPRZEDNI_AUTOZAPIS] as MiejsceZapisu[]).map((m) => {
        const z = zapisy?.find((x) => x.miejsce === m);
        const reczne = m === '1' || m === '2' || m === '3';
        return (
          <div className="zapis" key={m}>
            <div><b>{NAZWY[m]}</b><span>{z ? opis(z) : 'puste'}</span>{z && <small>{new Date(z.kiedy).toLocaleString('pl-PL')}</small>}</div>
            {stan && reczne && <button type="button" onClick={() => (z ? setPytanie({ co: 'nadpisz', m }) : void zapis(m))}>Zapisz tutaj</button>}
            {z && <button type="button" onClick={() => (stan ? setPytanie({ co: 'wczytaj', m }) : void wczytajZ(m))}>Wczytaj</button>}
            {z && reczne && <button type="button" className="lekki" onClick={() => setPytanie({ co: 'usun', m })}>Usuń</button>}
          </div>
        );
      })}
      <div className="przyciski">
        <button type="button" onClick={() => przejdz(stan ? (poprzedni === 'menu' ? 'klub' : poprzedni) : 'menu')}>Wróć</button>
        {stan && <button type="button" onClick={eksport}>Eksportuj do pliku</button>}
        <button type="button" onClick={() => plik.current!.click()}>Importuj z pliku</button>
        <input ref={plik} type="file" accept="application/json,.json" hidden aria-label="Plik zapisu" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          if (f.size > 40e6) return powiedz('Ten plik jest za duży na zapis gry.', 'zly');
          importuj(await f.text());
        }} />
      </div>
      <p className="cichy">Zapisy leżą w tej przeglądarce. Wyczyszczenie jej danych je usuwa, więc ważne kariery eksportuj do pliku.</p>
      {pytanie && <Potwierdz
        tytul={{ nadpisz: 'Nadpisać zapis?', usun: 'Usunąć zapis?', wczytaj: 'Wczytać grę?' }[pytanie.co]}
        tekst={{ nadpisz: 'Poprzednia gra z tego miejsca zniknie.', usun: 'Tego nie da się cofnąć.', wczytaj: 'Postęp od ostatniego zapisu bieżącej gry przepadnie.' }[pytanie.co]}
        tak={{ nadpisz: 'Nadpisz', usun: 'Usuń', wczytaj: 'Wczytaj' }[pytanie.co]}
        naNie={() => setPytanie(null)}
        naTak={() => {
          const { co, m } = pytanie;
          setPytanie(null);
          if (co === 'nadpisz') void zapis(m);
          else if (co === 'wczytaj') void wczytajZ(m);
          else void usunZapis(m).then(odswiez);
        }} />}
    </Panel>
  );
}

const TAK_NIE = [['tak', 'Tak'], ['nie', 'Nie']] as const;
export function UstawieniaEkran() {
  const u = useUstawienia();
  const { stan, przejdz, poprzedni } = useGra();
  const tn = (pole: 'muzyka' | 'wazne' | 'powtorki' | 'rzuty' | 'akcje' | 'licznikFps' | 'oprawa' | 'animacje', nazwa: string, pomoc?: string) => (
    <div className="wiersz-ust"><span>{nazwa}{pomoc && <small>{pomoc}</small>}</span><Zakladki nazwa={nazwa} opcje={TAK_NIE} wybrana={u[pole] ? 'tak' : 'nie'} ustaw={(x) => u.ustaw({ [pole]: x === 'tak' })} /></div>
  );
  return (
    <Panel tytul="Ustawienia" klasa="ustawienia">
      <label className="wiersz-ust"><span>Głośność: {u.glosnosc}%</span><input type="range" min={0} max={100} step={5} value={u.glosnosc} onChange={(e) => u.ustaw({ glosnosc: +e.target.value })} /></label>
      {tn('muzyka', 'Muzyka w menu')}
      <div className="wiersz-ust"><span>Obraz meczu<small>Niska jakość wyłącza cienie i zmniejsza rozdzielczość.</small></span>
        <Zakladki nazwa="Obraz meczu" opcje={[['wysoka', '3D, wysoka'], ['niska', '3D, niska'], ['tekst', 'Tylko tekst']] as const} wybrana={u.grafika} ustaw={(grafika) => u.ustaw({ grafika })} /></div>
      <div className="wiersz-ust"><span>Tempo meczu</span><Zakladki nazwa="Tempo meczu" opcje={[[1, 'x1'], [2, 'x2'], [4, 'x4']] as const} wybrana={u.predkosc} ustaw={(predkosc) => u.ustaw({ predkosc })} /></div>
      {tn('wazne', 'Tylko ważne akcje', 'Mecz trwa wtedy niecałe dwie minuty zamiast prawie dziewięciu.')}
      {tn('powtorki', 'Powtórki goli')}
      {tn('oprawa', 'Wejście drużyn i składy', 'Krótka plansza przed pierwszym gwizdkiem. Można ją pominąć.')}
      {tn('akcje', 'Decyzje na boisku', 'W kluczowych sytuacjach wybierasz strzał, podanie, drybling albo wślizg. Bez tego zawodnicy decydują sami.')}
      {u.akcje && (u.umieAtak || u.umieObrone) && <div className="wiersz-ust"><span>Nauka decyzji na boisku<small>Trzy krótkie kroki przy najbliższej akcji w ataku i w obronie.</small></span><button type="button" onClick={() => u.ustaw({ umieAtak: false, umieObrone: false })}>Pokaż jeszcze raz</button></div>}
      {tn('rzuty', 'Wybór przy karnych i wolnych', 'Bez tego zawodnicy strzelają i bronią sami, z tą samą średnią skutecznością.')}
      {tn('animacje', 'Animacje menu', 'Przejścia ekranów, dobiegające liczby i konfetti.')}
      {tn('licznikFps', 'Licznik klatek w meczu')}
      <div className="wiersz-ust"><span>Rozmiar tekstu</span><Zakladki nazwa="Rozmiar tekstu" opcje={[['normalny', 'Normalny'], ['duzy', 'Duży'], ['najwiekszy', 'Największy']] as const} wybrana={u.tekst} ustaw={(tekst) => u.ustaw({ tekst })} /></div>
      <div className="przyciski"><button type="button" onClick={() => przejdz(stan ? (poprzedni === 'menu' ? 'klub' : poprzedni) : 'menu')}>Wróć</button><button type="button" className="lekki" onClick={() => u.ustaw(DOMYSLNE)}>Przywróć domyślne</button></div>
    </Panel>
  );
}

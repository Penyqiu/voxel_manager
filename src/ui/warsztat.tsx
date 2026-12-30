import { useState } from 'react';
import { INDYWIDUALNY, KAPITAN, WYPRAWY } from '../config/warsztat.ts';
import { OPIS_ODPRAWY, OPIS_REGIONU, OPIS_UMOWY_SPONSORA, OPIS_WARUNKU } from '../content/warsztat.ts';
import { OPIS_ZADANIA } from '../content/zadaniaZawodnikow.ts';
import { autorytet, hierarchia, kapitan, szanowany } from '../sim/club/kapitan.ts';
import { czegoSieUczy, moznaNauczyc, powodBezNauki, tempoNauki, tygodniNauki, uczacySie, type CelNauki } from '../sim/club/nauka.ts';
import { premiaZaWygrana, rocznaRata } from '../sim/club/sponsorzy.ts';
import { kosztWyprawy, powodBezWyprawy, szanseWyprawy } from '../sim/club/wyprawy.ts';
import { nazwaZawodnika } from '../sim/model/zawodnik.ts';
import { REGIONY, TYPY_ODPRAW, type StanGry, type Zawodnik } from '../sim/model/typy.ts';
import { rozpracowany, tropy } from '../sim/season/odprawa.ts';
import { kluczUstawienia, znane } from '../sim/season/trenerzy.ts';
import { mojKlub } from '../sim/stan.ts';
import { useGra } from '../state/gra.ts';
import { ile, POZYCJA, tygodni, zl } from './format.ts';
import { Buzia } from './obrazki.tsx';
import { Panel, Pasek, Przycisk, Stan, ZnakPozycji } from './wspolne.tsx';
import { Zwijane } from './zwijane.tsx';

/** Plan na najbliższy mecz i ostrzeżenie, że rywale znają nas na pamięć. */
export function Odprawa({ s, rywal }: { s: StanGry; rywal: number }) {
  const zrob = useGra((g) => g.zrob);
  const t = tropy(s, rywal);
  const znaja = znane(s.pamiecRywali.map((x) => x.ustawienie), kluczUstawienia(mojKlub(s).taktyka));
  const gwiazda = rozpracowany(s);
  return (
    <Zwijane klucz="odprawa" klasa="organizacja odprawa" tytul={<b>Odprawa przed meczem</b>} skrot={s.odprawa ? OPIS_ODPRAWY[s.odprawa].nazwa : 'Gramy swoje'}>
      <div className="wybory plany" role="group" aria-label="Plan na mecz">
        <button type="button" aria-pressed={!s.odprawa} onClick={() => zrob({ typ: 'ustawOdprawe', plan: null })}><strong>Gramy swoje</strong><span>Bez planu, bez ryzyka.</span></button>
        {TYPY_ODPRAW.map((o) => (
          <button type="button" key={o} aria-pressed={s.odprawa === o} onClick={() => zrob({ typ: 'ustawOdprawe', plan: o })}><strong>{OPIS_ODPRAWY[o].nazwa}</strong><span>{OPIS_ODPRAWY[o].opis}</span></button>
        ))}
      </div>
      {t.length ? <p className="rada"><b>Trop: </b>{t.map((o) => OPIS_ODPRAWY[o].trop).join(t.length > 1 ? ' albo ' : '')}. {t.length > 1 && 'Co najmniej jedno z tego jest prawdą.'}</p>
        : <p className="cichy">Trafiony plan pomaga, chybiony szkodzi. Podgląd rywala podpowie, gdzie szukać.</p>}
      {znaja > 0 && <p className="rada uwaga"><b>Znają nas: </b>to samo ustawienie gramy od wielu meczów i rywale się na nie przygotowują. Zmień formację albo któryś suwak.</p>}
      {gwiazda && s.zawodnicy[gwiazda.id]?.klubId === s.klubGracza && <p className="rada uwaga"><b>Będą go kryć: </b>{nazwaZawodnika(s.zawodnicy[gwiazda.id]!)} od kilku meczów ma to samo zadanie ({OPIS_ZADANIA[gwiazda.zadanie].nazwa.toLowerCase()}).</p>}
    </Zwijane>
  );
}

/** Trzy umowy do wyboru na początku sezonu. */
export function Sponsorzy({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  if (!s.ofertySponsorow.length) return null;
  return (
    <section className="panel zdarzenie sponsorzy" aria-label="Oferty sponsorów">
      <header><h2>Kto będzie na koszulkach?</h2><span>wybór do końca lipca, potem zwykła umowa</span></header>
      <div className="wybory">{s.ofertySponsorow.map((o, i) => {
        const premia = premiaZaWygrana(s, o);
        return (
          <button type="button" key={o.typ} onClick={() => zrob({ typ: 'podpiszSponsora', oferta: i })}>
            <strong>{o.firma}</strong><small>{OPIS_UMOWY_SPONSORA[o.typ]}</small>
            <span>{zl(rocznaRata(s, o))} za sezon{premia > 0 && ` i ${zl(premia)} za każdą wygraną w lidze`}. {o.warunek && OPIS_WARUNKU[o.warunek]}</span>
          </button>
        );
      })}</div>
    </section>
  );
}

export function UmowaZeSponsorem({ s }: { s: StanGry }) {
  const u = s.umowaSponsora;
  const premia = premiaZaWygrana(s);
  return (
    <Panel tytul="Sponsor">
      {u ? <><p><b>{u.firma}</b>, {OPIS_UMOWY_SPONSORA[u.typ].toLowerCase()}: {zl(rocznaRata(s))} za sezon{premia > 0 && ` i ${zl(premia)} za wygraną w lidze`}.</p>{u.warunek && <p className="cichy">{OPIS_WARUNKU[u.warunek]}</p>}</>
        : <p>{s.ofertySponsorow.length ? 'Trzy firmy czekają na odpowiedź. Oferty są na ekranie „Klub”.' : `Zwykła umowa: ${zl(rocznaRata(s))} za sezon. Nowe oferty przyjdą latem.`}</p>}
    </Panel>
  );
}

/** Opaska i trzy osoby, których szatnia słucha najbardziej. */
export function Hierarchia({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const h = hierarchia(s);
  const k = kapitan(s);
  const lista = [...h.slice(0, 5), ...h.slice(5).filter((x) => x.z.id === s.kapitan)];
  return (
    <Panel tytul="Hierarchia w szatni" obok={<span>{k ? `kapitan: ${nazwaZawodnika(k)}` : 'opaska czeka na właściciela'}</span>}>
      <p className="cichy">{!k ? 'Szatnia sama wybierze kapitana, jeśli Ty tego nie zrobisz.' : szanowany(s) ? 'Szatnia słucha kapitana. Gdy jest na boisku, drużyna gra pewniej, a kłótni jest mniej.' : 'Kapitan nie ma jeszcze pełnego posłuchu. Przyjdzie z meczami i wiekiem.'} Sprzedaż kogoś z pierwszej trójki zaboli wszystkich.</p>
      <ol className="hierarchia">{lista.map(({ z, a }) => (
        <li key={z.id} className={z.id === s.kapitan ? 'z-opaska' : ''}>
          <span className="miejsce">{h.findIndex((x) => x.z === z) + 1}</span><Buzia z={z} rozmiar={34} /><ZnakPozycji p={z.pozycja} />
          <span><b>{nazwaZawodnika(z)}</b>{z.id === s.kapitan && <em className="opaska" title="Kapitan">C</em>}<small>{ile(z.wiek, 'rok', 'lata', 'lat')}{h.findIndex((x) => x.z === z) < KAPITAN.filary && ', filar szatni'}</small></span>
          <Pasek x={Math.min(100, (autorytet(s, z) / KAPITAN.szanowany) * 60)} opis="Autorytet" zle={30} dobrze={60} />
          {z.id === s.kapitan ? <span className="cichy">nosi opaskę</span> : <button type="button" onClick={() => zrob({ typ: 'mianujKapitana', zawodnik: z.id })}>{a > (k ? autorytet(s, k) : 0) - KAPITAN.szmerOd ? 'Daj opaskę' : 'Daj opaskę mimo szemrania'}</button>}
        </li>
      ))}</ol>
    </Panel>
  );
}

/** Nauka nowej pozycji albo zadania, na karcie zawodnika. */
export function NaukaZawodnika({ s, z }: { s: StanGry; z: Zawodnik }) {
  const zrob = useGra((g) => g.zrob);
  const mozna = moznaNauczyc(z);
  const cele: { klucz: string; cel: CelNauki; nazwa: string }[] = [
    ...mozna.pozycje.map((pozycja) => ({ klucz: pozycja, cel: { pozycja }, nazwa: `pozycja: ${POZYCJA[pozycja]}` })),
    ...mozna.zadania.map((zadanie) => ({ klucz: zadanie, cel: { zadanie }, nazwa: `zadanie: ${OPIS_ZADANIA[zadanie].nazwa}` })),
  ];
  const [klucz, setKlucz] = useState('');
  const cel = cele.find((c) => c.klucz === klucz) ?? cele[0];
  if (z.nauka) return (
    <div className="umowa"><p><b>Trening indywidualny:</b> {czegoSieUczy(z.nauka)}. Zostało {tygodni(Math.ceil((z.nauka.razem - z.nauka.postep) / tempoNauki(z)))}.</p><button type="button" onClick={() => zrob({ typ: 'przerwijNauke', zawodnik: z.id })}>Przerwij naukę</button></div>
  );
  if (!cel) return null;
  return (
    <div className="umowa">
      <p><b>Trening indywidualny</b> trwa {tygodni(tygodniNauki(z, cel.cel))}. W tym czasie zawodnik jest bardziej zmęczony i wolniej się rozwija.{z.wyuczone?.length ? ` Już umie: ${z.wyuczone.map((t) => OPIS_ZADANIA[t].nazwa.toLowerCase()).join(', ')}.` : ''}</p>
      <select aria-label="Czego ma się nauczyć" value={cel.klucz} onChange={(e) => setKlucz(e.target.value)}>{cele.map((c) => <option key={c.klucz} value={c.klucz}>{c.nazwa}</option>)}</select>
      <Przycisk powod={powodBezNauki(s, z)} onClick={() => zrob({ typ: 'zacznijNauke', zawodnik: z.id, cel: cel.cel })}>Zacznij naukę</Przycisk>
    </div>
  );
}

export function Nauka({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const ucza = uczacySie(s);
  return (
    <Panel tytul="Trening indywidualny" obok={<span>{ucza.length} z {INDYWIDUALNY.miejsc} miejsc</span>}>
      {ucza.length > 0 && <ul className="nauka">{ucza.map((z) => (
        <li key={z.id}><Buzia z={z} rozmiar={34} /><span><b>{nazwaZawodnika(z)}</b><small>{czegoSieUczy(z.nauka!)}, zostało {tygodni(Math.ceil((z.nauka!.razem - z.nauka!.postep) / tempoNauki(z)))}</small></span>
          <Pasek x={(100 * z.nauka!.postep) / z.nauka!.razem} opis="Postęp w procentach" zle={0} dobrze={0} /><Stan z={z} />
          <button type="button" onClick={() => zrob({ typ: 'przerwijNauke', zawodnik: z.id })}>Przerwij</button></li>
      ))}</ul>}
      <p className="cichy">Zawodnik może nauczyć się nowej pozycji albo zadania. Naukę zaczniesz na jego karcie w kadrze.</p>
    </Panel>
  );
}

export function Wyprawy({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const pr = (x: number) => `${Math.round(x * 100)}%`;
  return (
    <Panel tytul="Wyprawy po talenty" obok={s.wyprawa && <span>wróci za {tygodni(s.wyprawa.zostalo)}</span>}>
      {s.wyprawa ? <p>{OPIS_REGIONU[s.wyprawa.region].nazwa}: ktoś z klubu ogląda mecze, notuje i zbiera paragony za obiady.</p> : <p className="cichy">Wyślij kogoś w teren. Wróci z perełką do juniorów, z solidnym zawodnikiem, ze szwagrem albo z niczym. Skaut w sztabie zwiększa szanse.</p>}
      <ul className="sztab wyprawy">{REGIONY.map((r) => {
        const p = szanseWyprawy(s, r);
        return (
          <li key={r} className={s.wyprawa?.region === r ? 'zatrudniony' : ''}>
            <div><strong>{OPIS_REGIONU[r].nazwa}</strong><span>{OPIS_REGIONU[r].opis}</span><small>{zl(kosztWyprawy(s, r))}, {tygodni(WYPRAWY[r].tygodnie)}. Perełka {pr(p.perelka)}, solidny {pr(p.solidny)}, szwagier {pr(p.szwagier)}</small></div>
            <Przycisk powod={powodBezWyprawy(s, r)} onClick={() => zrob({ typ: 'wyslijSkauta', region: r })}>Wyślij</Przycisk>
          </li>
        );
      })}</ul>
    </Panel>
  );
}

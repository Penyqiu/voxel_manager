import { ASYSTENT, PODROZ, PROSBY } from '../config/zycie.ts';
import { LIGI } from '../config/ligi.ts';
import { ODPOWIEDZI, OPIS_TRANSPORTU, OPIS_WADY, PROSBY_TEKSTY } from '../content/zycie.ts';
import { imieAsystenta, radaZmiany, radyAsystenta, wadaAsystenta, znamyWade } from '../sim/club/asystent.ts';
import { kilometry, kosztPrzejazdu, powodBezTransportu, transport, zmeczenieDroga } from '../sim/club/podroz.ts';
import { osobaZNazwy } from '../sim/model/twarz.ts';
import { nazwaZawodnika, silaZawodnika } from '../sim/model/zawodnik.ts';
import { TRANSPORTY, type Mecz, type OdpowiedzNaProsbe, type StanGry } from '../sim/model/typy.ts';
import { mojKlub } from '../sim/stan.ts';
import { useGra } from '../state/gra.ts';
import type { Transmisja } from '../state/transmisja.ts';
import { ile, POZYCJA, zl } from './format.ts';
import { Buzia } from './obrazki.tsx';
import { Panel, ZnakPozycji } from './wspolne.tsx';

const znak = (x: number): string => `${x > 0 ? '+' : '−'}${Math.abs(Math.round(x))}`;

/** Zawodnik prosi o wolne w dniu meczu. Skład kontra spokój w szatni. */
export function ProsbaOWolne({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const z = s.prosba && s.zawodnicy[s.prosba.zawodnik];
  if (!s.prosba || !z) return null;
  const p = PROSBY_TEKSTY[s.prosba.powod];
  const wybory: readonly [OdpowiedzNaProsbe, string, string][] = [
    ['zgoda', ODPOWIEDZI.zgoda, `Nie zagra w tym meczu · Jego morale ${znak(PROSBY.zgoda.morale)}`],
    ['uklad', p.uklad, `Zagra, ale kondycja ${znak(p.kondycja)} · Jego morale ${znak(PROSBY.uklad.morale)}`],
    ['odmowa', ODPOWIEDZI.odmowa, `Zagra wypoczęty · Jego morale ${znak(PROSBY.odmowa.morale)}, drużyny ${znak(PROSBY.odmowa.druzyna)} · Może i tak nie przyjechać`],
  ];
  return (
    <section className="panel zdarzenie prosba" aria-label="Prośba o wolne">
      <header><h2>{p.tytul}</h2></header>
      <div className="osoba"><Buzia z={z} rozmiar={56} barwy={mojKlub(s).barwy} /><div><strong>{nazwaZawodnika(z)}</strong><small>{POZYCJA[z.pozycja]}, siła {Math.round(silaZawodnika(z))}, {z.zawod}</small><p>{p.opis.replaceAll('{z}', nazwaZawodnika(z))}</p></div></div>
      <div className="wybory">{wybory.map(([o, tekst, skutek]) => (
        <button type="button" key={o} onClick={() => { if (!zrob({ typ: 'odpowiedzNaProsbe', odpowiedz: o }).blad) powiedz(useGra.getState().stan!.wiadomosci[0]!.tekst); }}><strong>{tekst}</strong><span>{skutek}</span></button>
      ))}</div>
      <p className="cichy">Możesz też milczeć. Wtedy zagra, ale będzie mu przykro.</p>
    </section>
  );
}

/** Czym jedziemy. Zwinięte jak organizacja meczu u siebie: busy zawsze wystarczą. */
export function Wyjazd({ s, m }: { s: StanGry; m: Mecz }) {
  const zrob = useGra((g) => g.zrob);
  const teraz = transport(s);
  const l = LIGI[mojKlub(s).poziom];
  return (
    <details className="organizacja wyjazd">
      <summary><b>Droga na mecz</b><span>{kilometry(s, m)} km, {OPIS_TRANSPORTU[teraz].nazwa.toLowerCase()}</span></summary>
      <div className="wybory plany" role="group" aria-label="Czym jedziemy">{TRANSPORTY.map((t) => {
        const powod = powodBezTransportu(s, t);
        const nogi = Math.round(zmeczenieDroga(s, m, t));
        const { blad } = PODROZ.srodki[t];
        return (
          <button type="button" key={t} aria-pressed={teraz === t} aria-disabled={powod ? true : undefined} onClick={() => { if (!powod) zrob({ typ: 'wybierzTransport', transport: t }); }}>
            <strong>{OPIS_TRANSPORTU[t].nazwa}</strong><span>{powod ?? OPIS_TRANSPORTU[t].opis}</span>
            <small>{zl(l.wyjazd * kosztPrzejazdu(s, t))}{nogi !== 0 && ` · kondycja ${znak(nogi)}`}{blad > 0 && ` · ktoś zabłądzi: ${Math.round(blad * 100)}%`}</small>
          </button>
        );
      })}</div>
      <p className="cichy">Im dalej, tym mocniej czuć drogę w nogach. Wybór zostaje na następne wyjazdy.</p>
    </details>
  );
}

const trafnosc = (s: StanGry): string => (s.asystent.razem ? `Słusznych rad: ${s.asystent.trafne} z ${s.asystent.razem}.` : 'Jeszcze żadnej rady nie dało się sprawdzić.');

/** Asystent ma własne zdanie i własną słabość. Dziennik pokazuje, kiedy miał rację. */
export function Asystent({ s, zDziennikiem }: { s: StanGry; zDziennikiem?: boolean }) {
  const { zrob, powiedz, przejdz } = useGra();
  const kto = imieAsystenta(s);
  if (!kto) return zDziennikiem ? null : <Panel tytul="Asystent"><p className="cichy">Nikt Ci jeszcze nie podpowiada składu. Asystent widzi, kto na treningu jest w gazie, a kto nie w sosie.</p><button type="button" onClick={() => przejdz('sztab')}>Zobacz sztab</button></Panel>;
  const rady = radyAsystenta(s);
  const nazwisko = (id: number) => s.zawodnicy[id]!.nazwisko;
  const zostalo = ASYSTENT.poznany - s.asystent.mecze;
  const wada = OPIS_WADY[wadaAsystenta(s)];
  return (
    <Panel tytul="Co mówi asystent" klasa="asystent">
      <div className="osoba"><Buzia z={osobaZNazwy(kto)} rozmiar={52} /><div><strong>{kto}</strong><small>{trafnosc(s)}</small>
        <p>{znamyWade(s) ? <><b>Już wiesz, że {wada.nazwa}.</b> {wada.opis}</> : `Na coś ma słabość, jak każdy. Poznasz ją po ${ile(zostalo, 'wspólnym meczu', 'wspólnych meczach', 'wspólnych meczach')}.`}</p></div></div>
      {!zDziennikiem && (rady.length ? <ul className="rady">{rady.map((r, i) => (
        <li key={r.miejsce}><div><strong>{nazwisko(r.wchodzi)} <span className="cichy">za</span> {nazwisko(r.schodzi)}</strong><p>„{r.slowa}”</p></div>
          <button type="button" onClick={() => { if (!zrob({ typ: 'posluchajAsystenta', nr: i }).blad) powiedz(`W składzie jest teraz ${nazwisko(r.wchodzi)}.`); }}>Zrób tak</button></li>
      ))}</ul> : <p className="cichy">„Ja bym tu nic nie ruszał.”</p>)}
      {s.asystent.dziennik.length > 0 && <details className="organizacja" open={zDziennikiem}><summary><b>Kto miał rację</b><span>ostatnie rady</span></summary>
        <ul className="dziennik">{s.asystent.dziennik.map((d, i) => <li key={i}><span className={`znacznik ${d.trafna ? 'dobry' : 'zly'}`}>{d.trafna ? 'słusznie' : 'pudło'}</span> {d.wchodzi} za {d.schodzi}<small>{d.posluchana ? 'posłuchane' : 'pominięte'}</small></li>)}</ul></details>}
    </Panel>
  );
}

/** Podpowiedź zmiany w trakcie meczu. */
export function SzeptAsystenta({ s, t, zajete, odswiez }: { s: StanGry; t: Transmisja; zajete: boolean; odswiez: () => void }) {
  const r = radaZmiany(s, t.stan, t.strona);
  if (!r || zajete) return null;
  const d = t.stan.druzyny[t.strona];
  const z = (id: number) => d.zawodnicy.find((x) => x.id === id)!;
  return (
    <div className="szept">
      <p><b>{imieAsystenta(s)}:</b> „{r.slowa}”</p>
      <p><ZnakPozycji p={z(r.wchodzi).pozycja} /> {s.zawodnicy[r.wchodzi]!.nazwisko} ({Math.round(z(r.wchodzi).kondycja)}) za: {s.zawodnicy[r.schodzi]!.nazwisko} ({Math.round(z(r.schodzi).kondycja)})</p>
      <button type="button" onClick={() => { const blad = t.zdecyduj({ zmiana: { schodzi: r.schodzi, wchodzi: r.wchodzi } }); if (blad) useGra.getState().powiedz(blad, 'zly'); odswiez(); }}>Zrób tę zmianę</button>
    </div>
  );
}

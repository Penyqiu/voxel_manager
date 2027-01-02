import { trescProsby } from '../sim/club/prosby.ts';
import { tutejsze } from '../sim/club/miejscowe.ts';
import { ASYSTENT, PODROZ, PROSBY } from '../config/zycie.ts';
import { LIGI } from '../config/ligi.ts';
import { OKAZJE_KONFERENCJI, OPIS_TONU } from '../content/konferencja.ts';
import { biezacePytanie, nazwaRywalaKonferencji } from '../sim/events/konferencja.ts';
import { ODPOWIEDZI, OPIS_TRANSPORTU, OPIS_WADY } from '../content/zycie.ts';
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
import { Skutki, znaczek, znaczkiSkutkow, type Znaczek } from './skutki.tsx';
import { Panel, ZnakPozycji } from './wspolne.tsx';

const znak = (x: number): string => `${x > 0 ? '+' : '−'}${Math.abs(Math.round(x))}`;

/** Zawodnik prosi o wolne w dniu meczu. Skład kontra spokój w szatni. */
export function ProsbaOWolne({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const z = s.prosba && s.zawodnicy[s.prosba.zawodnik];
  if (!s.prosba || !z) return null;
  const p = trescProsby(s, s.prosba.powod);
  const wybory: readonly [OdpowiedzNaProsbe, string, Znaczek[]][] = [
    ['zgoda', ODPOWIEDZI.zgoda, [znaczek('osoba', 'Nie zagra w tym meczu', -1), znaczek('morale', `Jego morale ${znak(PROSBY.zgoda.morale)}`, PROSBY.zgoda.morale)]],
    ['uklad', p.uklad, [znaczek('osoba', 'Zagra', 1), znaczek('kondycja', `Kondycja ${znak(p.kondycja)}`, p.kondycja), znaczek('morale', `Jego morale ${znak(PROSBY.uklad.morale)}`, PROSBY.uklad.morale)]],
    ['odmowa', ODPOWIEDZI.odmowa, [znaczek('osoba', 'Zagra wypoczęty', 1), znaczek('morale', `Jego morale ${znak(PROSBY.odmowa.morale)}`, PROSBY.odmowa.morale), znaczek('morale', `Morale drużyny ${znak(PROSBY.odmowa.druzyna)}`, PROSBY.odmowa.druzyna), znaczek('inne', 'Może i tak nie przyjechać', -1)]],
  ];
  return (
    <section className="panel zdarzenie prosba" aria-label="Prośba o wolne">
      <header><h2>{p.tytul}</h2></header>
      <div className="osoba"><Buzia z={z} rozmiar={56} barwy={mojKlub(s).barwy} /><div><strong>{nazwaZawodnika(z)}</strong><small>{POZYCJA[z.pozycja]}, siła {Math.round(silaZawodnika(z))}, {z.zawod}</small><p>{p.opis.replaceAll('{z}', nazwaZawodnika(z))}</p></div></div>
      <div className="wybory">{wybory.map(([o, tekst, skutek]) => (
        <button type="button" key={o} onClick={() => { if (!zrob({ typ: 'odpowiedzNaProsbe', odpowiedz: o }).blad) powiedz(useGra.getState().stan!.wiadomosci[0]!.tekst); }}><strong>{tekst}</strong><Skutki lista={skutek} /></button>
      ))}</div>
      <p className="cichy">Możesz też milczeć. Wtedy zagra, ale będzie mu przykro.</p>
    </section>
  );
}

/** Dwa pytania przed ważnym meczem. Można nie iść: prasa się nie obrazi, ale i nic nie napisze. */
export function Konferencja({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const p = tutejsze(mojKlub(s).zagranica, biezacePytanie(s));
  if (!s.konferencja || !p) return null;
  const nr = s.konferencja.odpowiedzi.length;
  const odpowiedz = (i: number) => {
    const przed = s.wiadomosci[0]?.tekst;
    if (zrob({ typ: 'odpowiedzNaKonferencji', wybor: i }).blad) return;
    const w = useGra.getState().stan!.wiadomosci[0];
    // Trener rywala odpowiada od razu, a na resztę trzeba poczekać do meczu.
    powiedz(w && w.tekst !== przed && p.odpowiedzi[i]!.ton === 'zaczepka' ? w.tekst : 'Zapisane. Po meczu gazeta do tego wróci.');
  };
  return (
    <section className="panel zdarzenie konferencja" aria-label="Konferencja prasowa">
      <header><h2>Konferencja prasowa</h2><span>Pytanie {nr + 1} z {s.konferencja.pytania.length} · {nazwaRywalaKonferencji(s)}</span></header>
      {nr === 0 && <p className="cichy">{tutejsze(mojKlub(s).zagranica, OKAZJE_KONFERENCJI[s.konferencja.okazja])}</p>}
      <p className="opowiesc">„{p.pytanie}”</p>
      <div className="wybory">{p.odpowiedzi.map((o, i) => (
        <button type="button" key={o.tekst} onClick={() => odpowiedz(i)}><strong>{o.tekst}</strong><span>{OPIS_TONU[o.ton].nazwa}: {OPIS_TONU[o.ton].opis}</span><Skutki lista={znaczkiSkutkow(s, o.skutki)} /></button>
      ))}</div>
      <p className="cichy">Możesz nie iść na konferencję. Wtedy nic nie zyskasz i nikt Ci niczego nie wypomni.</p>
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
  if (!kto) return zDziennikiem ? null : <Panel tytul="Asystent" klasa="asystent"><p className="cichy">Nikt Ci jeszcze nie podpowiada składu. Asystent widzi, kto na treningu jest w gazie, a kto nie w sosie.</p><button type="button" onClick={() => przejdz('sztab')}>Zobacz sztab</button></Panel>;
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

import { tutejsze } from '../../sim/club/miejscowe.ts';
import { PUCHARY_EUROPY } from '../../content/kariera.ts';
import { gazetaKlubu } from '../../sim/club/jezyk.ts';
import { pytanie, skutkiOdpowiedzi } from '../../sim/events/gazeta.ts';
import { Skutki, znaczkiSkutkow } from '../skutki.tsx';
import { OPIS_ODPRAWY } from '../../content/warsztat.ts';
import { OPIS_MURAWY, OPIS_SEDZIEGO } from '../../content/sezon.ts';
import { useGra } from '../../state/gra.ts';
import type { StanGry, StatyDruzyny } from '../../sim/model/typy.ts';
import { nazwaPucharu } from '../../sim/season/puchar.ts';
import { mojKlub, klub, pelnaNazwa } from '../../sim/stan.ts';
import { liczba, x1, zlZnak } from '../format.ts';
import { Herb } from '../herb.tsx';
import { Konfetti } from '../konfetti.tsx';
import { MapaStrzalow, PrzebiegPrzewagi } from '../wykresy.tsx';
import { AnalizaPorazki } from '../zarzad.tsx';
import { analizaCzeka } from '../../sim/club/analiza.ts';
import { Znak } from '../doZrobienia.tsx';
import { Panel, ZnakPozycji } from '../wspolne.tsx';
import { Podstrony } from '../podstrony.tsx';

/** Porównanie dwóch drużyn: liczby po bokach, w środku proporcja. */
export function Porownanie({ staty: [a, b] }: { staty: readonly [StatyDruzyny, StatyDruzyny] }) {
  const pos = a.posiadanie + b.posiadanie || 1;
  const w: [string, number, number, string?][] = [
    ['Posiadanie', Math.round((100 * a.posiadanie) / pos), 100 - Math.round((100 * a.posiadanie) / pos), '%'],
    ['Strzały', a.strzaly, b.strzaly], ['Strzały celne', a.celne, b.celne], ['Rzuty rożne', a.rozne, b.rozne],
    ...(a.spalone !== undefined && b.spalone !== undefined ? [['Spalone', a.spalone, b.spalone] as [string, number, number]] : []),
    ['Faule', a.faule, b.faule], ['Żółte kartki', a.zolte, b.zolte], ['Czerwone kartki', a.czerwone, b.czerwone],
  ];
  return (
    <table className="porownanie"><tbody>{w.map(([n, x, y, j = '']) => (
      <tr key={n}><td>{x}{j}</td><th scope="row">{n}<span className="proporcja" aria-hidden="true"><i style={{ flex: x || 0.02 }} /><i style={{ flex: y || 0.02 }} /></span></th><td>{y}{j}</td></tr>
    ))}</tbody></table>
  );
}

/** Jedno pytanie po meczu. Można je pominąć: przepada z następnym tygodniem. */
function Gazeta({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const p = tutejsze(mojKlub(s).zagranica, s.gazeta ? pytanie(s.gazeta) : undefined);
  const echo = s.raport?.konferencja;
  const wspomnienie = echo && <p className="echo-prasy"><b>Po konferencji: </b>{echo.naglowek}{echo.skutki && <Skutki lista={znaczkiSkutkow(s, (['kibice', 'zaufanie', 'morale'] as const).flatMap((typ) => (echo.skutki![typ] ? [{ typ, ile: echo.skutki![typ] }] : [])))} />}</p>;
  if (!p) return echo ? <section className="panel gazeta" aria-label="Gazeta po meczu"><header><h2>{gazetaKlubu(s)}</h2></header>{wspomnienie}</section> : null;
  return (
    <section className="panel gazeta czeka" aria-label="Pytanie z gazety">
      <p className="od"><Znak musi={false} /> Odpowiedz przed następnym tygodniem</p>
      <header><h2>{gazetaKlubu(s)}</h2><span>pytanie do trenera</span></header>
      {wspomnienie}
      <p className="opowiesc">{p.pytanie}</p>
      <div className="wybory">{p.odpowiedzi.map((o, i) => (
        <button type="button" key={o.tekst} onClick={() => { if (!zrob({ typ: 'odpowiedzPrasie', wybor: i }).blad) powiedz(o.epilog); }}>
          <strong>{o.tekst}</strong><Skutki lista={znaczkiSkutkow(s, skutkiOdpowiedzi(s, o.skutki))} />
        </button>
      ))}</div>
    </section>
  );
}

export function Raport({ s }: { s: StanGry }) {
  const r = s.raport;
  if (!r) return <p>Nie ma jeszcze raportu. Najpierw trzeba zagrać mecz.</p>;
  const ja = r.dom === s.klubGracza ? 0 : 1;
  const [dom, gosc] = [klub(s, r.dom), klub(s, r.gosc)];
  const [a, b] = r.karne ?? r.wynik;
  const roznica = (a - b) * (ja === 0 ? 1 : -1);
  const derby = !r.europa && (s.derby.rywal === r.dom || s.derby.rywal === r.gosc);
  const kasa = r.finanse.reduce((a, f) => a + f.kwota, 0);
  return (
    <>
    {derby && roznica > 0 && <section className="derby-nasze" aria-label="Wygrane derby"><Konfetti barwy={klub(s, s.klubGracza).barwy} ile={26} /><Herb k={klub(s, s.klubGracza)} barwy={klub(s, s.klubGracza).barwy} rozmiar={72} /><div><strong>Derby są nasze!</strong><span>{r.wynik.join(':')} z rywalem zza miedzy. Dziś w sklepie nikt z tamtej wsi nie stanie w kolejce.</span></div></section>}
    <div className="siatka raport">
      <div className="kolumna">
        <section className="tabela wynik-meczu">
          <p className="pasek-tabeli"><span>{r.europa && s.europa ? PUCHARY_EUROPY[s.europa.typ].nazwa.toUpperCase() : r.puchar ? nazwaPucharu(s).toUpperCase() : `KOLEJKA ${r.kolejka}`}</span><span>{r.walkower ? 'WALKOWER' : r.karne ? `KARNE ${r.karne.join(':')}` : 'KONIEC'}</span><span>WIDZÓW {liczba(r.widzow)}</span></p>
          <div className="wielki-wynik"><div><Herb k={dom} barwy={dom.barwy} rozmiar={56} />{pelnaNazwa(dom)}</div><strong>{r.wynik[0]}:{r.wynik[1]}</strong><div><Herb k={gosc} barwy={gosc.barwy} rozmiar={56} />{pelnaNazwa(gosc)}</div></div>
          {r.warunki && <p className="sedziowal">Sędzia: {OPIS_SEDZIEGO[r.warunki.sedzia].nazwa}. Murawa: {OPIS_MURAWY[r.warunki.murawa].nazwa}.</p>}
          <div className="strzelcy">{([0, 1] as const).map((d) => <ul key={d}>{r.gole.filter((g) => g.druzyna === d).map((g, i) => <li key={i}>{g.minuta}' {g.nazwa}</li>)}</ul>)}</div>
        </section>
        <Gazeta s={s} />
      </div>
      <Podstrony klucz="raport" strony={[
        ['Dlaczego tak', <div className="kolumna">
        <Panel tytul={roznica > 0 ? 'Dlaczego wygraliśmy' : roznica < 0 ? 'Dlaczego przegraliśmy' : 'Skąd ten remis'} klasa="przyczyny">
          <ol>{r.przyczyny.map((p, i) => <li key={i} className={p.wplyw > 0 ? 'na-plus' : p.wplyw < 0 ? 'na-minus' : ''}><b>{p.wplyw > 0 ? 'Na plus' : p.wplyw < 0 ? 'Na minus' : 'Dane'}</b>{p.tekst}</li>)}{r.odprawa && <li className={r.odprawa.trafiona ? 'na-plus' : 'na-minus'}><b>{r.odprawa.trafiona ? 'Na plus' : 'Na minus'}</b>Odprawa „{OPIS_ODPRAWY[r.odprawa.typ].nazwa}”: {r.odprawa.trafiona ? 'plan trafił w ich słaby punkt.' : 'plan był chybiony, rywal miał słabość gdzie indziej.'}</li>}</ol>
        </Panel>
        <AnalizaPorazki s={s} />
        </div>, analizaCzeka(s) ? 1 : 0],
        ['Przebieg', <div className="kolumna">
        {r.przebieg && <Panel tytul="Kto kiedy przeważał"><PrzebiegPrzewagi p={r.przebieg} kto={[dom.nazwa, gosc.nazwa]} gole={r.gole} /></Panel>}
        <Panel tytul="Statystyki"><Porownanie staty={r.staty} /></Panel>
      {r.przebieg && r.przebieg.strzaly.length > 0 && <Panel tytul="Mapa strzałów"><MapaStrzalow s={s} p={r.przebieg} kto={[dom.nazwa, gosc.nazwa]} /></Panel>}
        </div>],
        ['Oceny', <Panel tytul="Oceny naszych zawodników">
        <table className="dane z-nazwiskiem"><thead><tr><th scope="col">Poz.</th><th scope="col">Zawodnik</th><th scope="col">Min.</th><th scope="col">Gole</th><th scope="col">Asysty</th><th scope="col">Ocena</th></tr></thead>
          <tbody>{r.oceny.filter((o) => o.druzyna === ja).sort((a, b) => b.ocena - a.ocena).map((o) => <tr key={o.zawodnik}><td><ZnakPozycji p={o.pozycja} /></td><td>{o.nazwa}</td><td>{o.minuty}</td><td>{o.gole || ''}</td><td>{o.asysty || ''}</td><td className="wazna">{x1(o.ocena)}</td></tr>)}</tbody></table>
      </Panel>],
        ['Kasa', <Panel tytul={`Finanse ${r.europa ? 'meczu' : 'tygodnia'}: ${zlZnak(kasa)}`}><table className="dane"><tbody>{r.finanse.map((f, i) => <tr key={i}><td>{f.opis}</td><td className="kwota">{zlZnak(f.kwota)}</td></tr>)}</tbody></table></Panel>],
      ]} />
    </div>
    </>
  );
}

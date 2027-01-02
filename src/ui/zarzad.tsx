import { tutejsze } from '../sim/club/miejscowe.ts';
import { PRZEPISY } from '../config/epoka.ts';
import { LAWKA, ORGANIZACJA as O, PREZES, REZERWY } from '../config/zarzad.ts';
import { KADRA } from '../config/zawodnicy.ts';
import { OPIS_ATRAKCJI, OPIS_CATERINGU, OPIS_DIAGNOZY, OPIS_KTO, OPIS_LAWKI, OPIS_OCHRONY, OPIS_PREZESA, OPIS_RUCHU, WSTAN, WYNIK_DIAGNOZY, ZERWANE } from '../content/zarzad.ts';
import { przegrany, silaAnalizy } from '../sim/club/analiza.ts';
import { kwotaOrganizacji, swiezosc, szansaBurdy } from '../sim/club/organizacja.ts';
import { szansaKandydata, wyborySezon } from '../sim/club/prezes.ts';
import { kosztRezerw, nazwaRezerw, tabelaRezerw } from '../sim/club/rezerwy.ts';
import { kosztDodatku, powodBezStolu, rozmowca, stolZ } from '../sim/club/stol.ts';
import { ROZMOWY_LAWKI } from '../config/zarzad.ts';
import { sprawdzRozmowe, szansaPogawedki } from '../sim/match/silnik.ts';
import { jestZawodowa } from '../sim/model/generator.ts';
import { nazwaZawodnika, silaZawodnika } from '../sim/model/zawodnik.ts';
import { osobaZNazwy } from '../sim/model/twarz.ts';
import { ATRAKCJE, DIAGNOZY, KTO_W_REZERWACH, RUCHY, type Mecz, type Obsluga, type RuchPrzyStole, type StanGry, type Zawodnik } from '../sim/model/typy.ts';
import { mojKlub, nazwaSezonu } from '../sim/stan.ts';
import { useGra } from '../state/gra.ts';
import type { Transmisja } from '../state/transmisja.ts';
import { ile, POZYCJA, zl } from './format.ts';
import { Buzia } from './obrazki.tsx';
import { Znak } from './doZrobienia.tsx';
import { Panel, Przycisk, Zakladki, ZnakPozycji } from './wspolne.tsx';

const procent = (x: number): string => `${Math.round(x * 100)}%`;

/** Wizytówka: twarz, nazwisko i jedno zdanie. */
function Osoba({ nazwa, kobieta, wiek, tytul, opis }: { nazwa: string; kobieta?: boolean; wiek?: number; tytul: string; opis: string }) {
  return <div className="osoba"><Buzia z={osobaZNazwy(nazwa, wiek, kobieta)} rozmiar={52} /><div><strong>{nazwa}</strong><small>{tytul}</small><p>{opis}</p></div></div>;
}

export function Prezes({ s }: { s: StanGry }) {
  const p = s.prezes;
  const o = OPIS_PREZESA[p.typ];
  return (
    <div className="prezes">
      <Osoba nazwa={p.nazwa} tytul={`Prezes, ${o.nazwa}`} opis={o.opis} />
      <p>{o.skutek}</p>
      <p className="cichy">{s.wybory ? 'Trwa kampania przed wyborami.' : `Najbliższe wybory: lato przed sezonem ${nazwaSezonu(wyborySezon(p))}.`}</p>
    </div>
  );
}

/** Letnie wybory. Można kogoś poprzeć albo nie robić nic: głosowanie odbędzie się i tak. */
export function WyboryPrezesa({ s }: { s: StanGry }) {
  const { zrob } = useGra();
  const w = s.wybory;
  if (!w) return null;
  return (
    <section className="panel wybory-prezesa" aria-label="Wybory prezesa">
      <header><h2>Wybory prezesa</h2></header>
      <p className="opowiesc">Członkowie klubu głosują {PREZES.glosowanie === s.sezon.tydzien ? 'pod koniec tego tygodnia' : 'w ostatnim tygodniu lata'}. Słowo trenera coś tu znaczy, ale przegrany kandydat ma kolegów.</p>
      <div className="wybory">
        {w.kandydaci.map((k, i) => (
          <button type="button" key={k.nazwa} aria-pressed={w.poparcie === i} onClick={() => zrob({ typ: 'poprzyjKandydata', kandydat: w.poparcie === i ? null : i })}>
            <strong><Buzia z={osobaZNazwy(k.nazwa)} rozmiar={34} />{k.nazwa}</strong>
            <span>{i === 0 ? 'Obecny prezes' : 'Kandydat'}, {OPIS_PREZESA[k.typ].nazwa}. Szansa {procent(szansaKandydata(s, i))}</span>
            <span>{OPIS_PREZESA[k.typ].haslo}</span><span>{OPIS_PREZESA[k.typ].skutek}</span>
          </button>
        ))}
      </div>
      <p className="cichy">{w.poparcie === null ? 'Na razie milczysz i nikomu się nie narażasz.' : `Popierasz: ${w.kandydaci[w.poparcie]!.nazwa}. Wygrana da ${PREZES.trafione} zaufania, przegrana zabierze ${-PREZES.chybione}. Kliknij ponownie, żeby się wycofać.`}</p>
    </section>
  );
}

/* ---------- Stół ---------- */

export function StolNegocjacji({ s, z, cena, poRuchu }: { s: StanGry; z: Zawodnik; cena: number; poRuchu: () => void }) {
  const { zrob } = useGra();
  const k = mojKlub(s);
  const t = stolZ(s, z.id);
  const r = rozmowca(s, z);
  const powod = powodBezStolu(s, z);
  const zmiana = Math.round((t.mnoznik - 1) * 100);
  const wyzej = jestZawodowa(k.poziom);
  const ruszaj = (ruch: RuchPrzyStole | 'wstan') => { if (!zrob({ typ: 'ruchPrzyStole', zawodnik: z.id, ruch }).blad) poRuchu(); };
  return (
    <section className="stol" aria-label="Stół negocjacji">
      <Osoba nazwa={r.nazwa} kobieta={r.kobieta} tytul={wyzej ? 'Mówi za klub, obok siedzi agent zawodnika' : 'Mówi za klub'} opis={r.poznac} />
      <p className="cena-stolu">Cena przy stole: <strong>{zl(cena)}</strong> {zmiana !== 0 && <span className={`znacznik ${zmiana < 0 ? 'dobry' : 'zly'}`}>{zmiana > 0 ? '+' : '−'}{Math.abs(zmiana)}%</span>}</p>
      {t.log.length > 0 && <ol className="rozmowa" aria-live="polite">{t.log.map((x, i) => {
        const o = x.ruch === 'wstan' ? WSTAN : OPIS_RUCHU[x.ruch];
        return <li key={i} className={x.udany ? 'na-plus' : 'na-minus'}><b>{x.ruch === 'dodatek' && wyzej ? OPIS_RUCHU.dodatek.dodatekWyzej : o.nazwa}.</b> {x.udany ? o.tak : o.nie}</li>;
      })}</ol>}
      {t.stan === 'zerwany' && <p className="rada uwaga">{ZERWANE}</p>}
      {powod ? <p className="cichy">{powod}{t.stan === 'koniec' && ' Ta cena obowiązuje do końca sezonu.'}</p> : (
        <div className="wybory ruchy">
          {RUCHY.map((ruch) => (
            <button type="button" key={ruch} onClick={() => ruszaj(ruch)}>
              <strong>{ruch === 'dodatek' && wyzej ? OPIS_RUCHU.dodatek.dodatekWyzej : OPIS_RUCHU[ruch].nazwa}</strong><span>{ruch === 'dodatek' ? `Kosztuje ${zl(kosztDodatku(s))}. Kto ma serce, ten zmięknie.` : OPIS_RUCHU[ruch].opis}</span>
            </button>
          ))}
          <button type="button" onClick={() => ruszaj('wstan')}><strong>{WSTAN.nazwa}</strong><span>{WSTAN.opis}</span></button>
        </div>
      )}
      {!powod && <p className="cichy">Cierpliwość rozmówcy: {ile(t.cierpliwosc, 'wpadka', 'wpadki', 'wpadek')} do zerwania rozmów. Patrz, jak się zachowuje: każdy mięknie od czego innego.</p>}
    </section>
  );
}

/* ---------- Rezerwy ---------- */

export function Rezerwy({ s }: { s: StanGry }) {
  const { zrob, powiedz } = useGra();
  const t = s.rezerwy;
  const z = t.objawienie;
  const k = mojKlub(s);
  return (
    <Panel tytul="Drużyna rezerw" klasa="rezerwy" obok={<span className="cichy">{t.aktywne ? `${zl(kosztRezerw(s))} za mecz` : 'nie gra'}</span>}>
      <p className="cichy">Liga gminna, {REZERWY.druzyn} drużyn. Do {REZERWY.zKadry} ludzi z kadry, którzy nie zagrali w pierwszym składzie, dostaje minuty i rozwija się szybciej. Juniorzy od {REZERWY.juniorOd} lat grają z nimi.</p>
      <label className="wiersz-ust"><span>Rezerwy grają co tydzień<small>Mecz kosztuje {zl(kosztRezerw(s))} i trochę kondycji.</small></span>
        <input type="checkbox" checked={t.aktywne} onChange={(e) => { if (!zrob({ typ: 'ustawRezerwy', aktywne: e.target.checked, kto: t.kto }).blad) powiedz(e.target.checked ? 'Rezerwy wracają na boisko.' : 'Rezerwy mają wolne.'); }} /></label>
      {t.aktywne && <>
        <Zakladki nazwa="Kto gra w rezerwach" opcje={KTO_W_REZERWACH.map((x) => [x, OPIS_KTO[x].nazwa] as const)} wybrana={t.kto} ustaw={(kto) => zrob({ typ: 'ustawRezerwy', aktywne: true, kto })} />
        <p>{OPIS_KTO[t.kto].opis}</p>
        {z && <div className="objawienie">
          <Buzia z={z} rozmiar={52} barwy={k.barwy} />
          <div><strong>{nazwaZawodnika(z)} dobija się do kadry</strong><p><ZnakPozycji p={z.pozycja} /> {POZYCJA[z.pozycja]}, {ile(z.wiek, 'rok', 'lata', 'lat')}, siła {Math.round(silaZawodnika(z))}, {z.zawod}. Czeka do końca sezonu.</p>
            <div className="przyciski"><Przycisk klasa="glowny" powod={k.kadra.length >= KADRA.maksimum ? 'Kadra jest pełna.' : null} onClick={() => { if (!zrob({ typ: 'objawienieDoKadry', biore: true }).blad) powiedz(`${nazwaZawodnika(z)} jest w pierwszej drużynie.`); }}>Weź do kadry</Przycisk><button type="button" onClick={() => zrob({ typ: 'objawienieDoKadry', biore: false })}>Jeszcze nie teraz</button></div></div>
        </div>}
        {t.ostatni && <p>Ostatni mecz: {nazwaRezerw(s, 0)} {t.ostatni.wynik.join(':')} {nazwaRezerw(s, t.ostatni.rywal)}.{t.ostatni.strzelcy.length > 0 && ` Gole: ${t.ostatni.strzelcy.join(', ')}.`}</p>}
        <table className="dane"><thead><tr><th scope="col">Drużyna</th><th scope="col">M</th><th scope="col">Pkt</th><th scope="col">Bramki</th></tr></thead>
          <tbody>{tabelaRezerw(s).map((w, i) => <tr key={w.nr} className={w.nr ? '' : 'nasz'}><td>{i + 1}. {nazwaRezerw(s, w.nr)}</td><td>{w.mecze}</td><td className="wazna">{w.punkty}</td><td>{w.za}:{w.przeciw}</td></tr>)}</tbody></table>
      </>}
    </Panel>
  );
}

/* ---------- Organizacja meczu ---------- */

const kwota = (x: number): string => `${x > 0 ? '+' : '−'}${zl(Math.abs(x))}`;

/** Zwinięta, bo zwykłe ustawienie wystarcza. Otwiera ją, kto chce coś ugrać. */
export function OrganizacjaMeczu({ s, m }: { s: StanGry; m: Mecz }) {
  const zrob = useGra((g) => g.zrob);
  const o = s.organizacja;
  const burda = szansaBurdy(s, m);
  const grupa = (tytul: string, pole: 'catering' | 'ochrona', opisy: readonly (readonly [string, string])[], kasa: readonly { kasa: number }[]) => (
    <div className="wybory plany" role="group" aria-label={tytul}>{opisy.map(([n, opis], i) => (
      <button type="button" key={n} aria-pressed={o[pole] === i} onClick={() => zrob({ typ: 'ustawOrganizacje', zmiana: { [pole]: i as Obsluga } })}><strong>{n}</strong><span>{opis} {kasa[i]!.kasa !== 0 && kwota(kwotaOrganizacji(s, kasa[i]!.kasa))}</span></button>
    ))}</div>
  );
  return (
    <details className="organizacja">
      <summary><b>Organizacja meczu</b><span>{OPIS_CATERINGU[o.catering][0]}, {OPIS_OCHRONY[o.ochrona][0].toLowerCase()}, {OPIS_ATRAKCJI[o.atrakcja][0].toLowerCase()}</span></summary>
      {grupa('Bufet', 'catering', OPIS_CATERINGU, O.catering)}
      {grupa('Ochrona', 'ochrona', OPIS_OCHRONY, O.ochrona)}
      <div className="wybory plany" role="group" aria-label="Atrakcja">{ATRAKCJE.map((a) => (
        <button type="button" key={a} aria-pressed={o.atrakcja === a} onClick={() => zrob({ typ: 'ustawOrganizacje', zmiana: { atrakcja: a } })}><strong>{OPIS_ATRAKCJI[a][0]}</strong><span>{tutejsze(mojKlub(s).zagranica, OPIS_ATRAKCJI[a][1])} {a !== 'brak' && kwota(-kwotaOrganizacji(s, O.atrakcja[a].koszt))}</span></button>
      ))}</div>
      {burda > 0 && <p className="rada uwaga"><b>Ryzyko burdy: {procent(burda)}.</b> Grozi grzywna {zl(kwotaOrganizacji(s, O.burda.grzywna))} i gniew kibiców.</p>}
      {o.atrakcja !== 'brak' && swiezosc(s) < 1 && <p className="rada">To samo było na ostatnim meczu, więc zadziała słabiej.</p>}
      <p className="cichy">Bufet i ochrona zostają na następne mecze, atrakcję zamawia się za każdym razem.</p>
    </details>
  );
}

/* ---------- Ławka ---------- */

const POWOD_LAWKI = { brak: 'Sędzia nie chce już z Tobą rozmawiać.', trybuny: 'Siedzisz na trybunach.', zaWczesnie: 'Odczekaj kilka minut.' } as const;

export function LawkaTrenera({ t, odswiez }: { t: Transmisja; odswiez: () => void }) {
  const l = t.stan.lawka;
  if (!l) return null;
  const czeka = t.decyzje.some((x) => t.czeka(x) && x.lawka);
  const powod = t.koniec ? 'brak' : sprawdzRozmowe(t.stan);
  const zagadaj = (lawka: (typeof ROZMOWY_LAWKI)[number]) => { const blad = t.zdecyduj({ lawka }); if (blad) useGra.getState().powiedz(blad, 'zly'); odswiez(); };
  return (
    <div className="sterowanie okrzyki pogawedki" role="group" aria-label="Rozmowy przy ławce">
      <span>Sędzia i ławka: zostało {l.zostalo - (czeka ? 1 : 0)}</span>
      {ROZMOWY_LAWKI.map((x) => <button type="button" key={x} title={OPIS_LAWKI[x].opis} disabled={powod !== null || czeka} onClick={() => zagadaj(x)}>{OPIS_LAWKI[x].nazwa}{x !== 'spokoj' && ` ${procent(szansaPogawedki(t.stan, x))}`}</button>)}
      <small>{t.koniec ? '' : powod ? POWOD_LAWKI[powod] : l.uwagi ? `Masz żółtą kartkę. Następna uwaga to trybuny i grzywna.` : `Działa ${LAWKA.trwa / 60} minut. Druga uwaga od sędziego to trybuny.`}</small>
    </div>
  );
}

/* ---------- Analiza ---------- */

export function AnalizaPorazki({ s }: { s: StanGry }) {
  const { zrob } = useGra();
  const r = przegrany(s);
  if (!r) return null;
  const a = s.analiza;
  return (
    <Panel tytul="Co poprawiamy w tym tygodniu?" klasa={`analiza ${a ? '' : 'czeka'}`}>
      {a ? (
        <p className={`rada ${a.trafnosc ? '' : 'uwaga'}`}><b>{OPIS_DIAGNOZY[a.wybor].nazwa}. </b>{WYNIK_DIAGNOZY[a.trafnosc]} {tutejsze(mojKlub(s).zagranica, OPIS_DIAGNOZY[a.wybor].trening)} Siła w następnym meczu {silaAnalizy(s) > 0 ? '+' : '−'}{String(Math.abs(silaAnalizy(s))).replace('.', ',')}.</p>
      ) : <>
        <p className="od"><Znak musi={false} /> Wskaż przed następnym meczem</p>
        <p className="cichy">Wskaż jedną przyczynę porażki. Trafna pomoże w następnym meczu, chybiona trochę zaszkodzi. Możesz też nic nie zmieniać.{s.sezon.rok >= PRZEPISY.analiza.od && ' Program do analizy wzmacnia oba skutki.'}</p>
        <div className="wybory diagnozy">{DIAGNOZY.map((d) => (
          <button type="button" key={d} onClick={() => zrob({ typ: 'postawDiagnoze', diagnoza: d })}><strong>{OPIS_DIAGNOZY[d].nazwa}</strong><span>{OPIS_DIAGNOZY[d].trop}</span></button>
        ))}</div>
      </>}
    </Panel>
  );
}

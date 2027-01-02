import { poMiejscowemu } from '../../sim/club/miejscowe.ts';
import { WieczorPozegnania } from '../pozegnanie.tsx';
import { lazy, Suspense, useEffect, useState } from 'react';
import { LIGI } from '../../config/ligi.ts';
import { PRZELOMY } from '../../content/przelomy.ts';
import { PUCHARY_EUROPY, SCENARIUSZE_TEKSTY } from '../../content/kariera.ts';
import { silaKlubu } from '../../sim/club/transfery.ts';
import { cierpliwosc, pensjaPodstawowa, pensjaTrenera } from '../../sim/club/otoczenie.ts';
import { klubZagraniczny } from '../../sim/season/zagranica.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { miejsceKlubu } from '../../sim/season/tabela.ts';
import type { EkranPrzelomowy, StanGry } from '../../sim/model/typy.ts';
import { nazwaLigi, klub, mojKlub, nazwaSezonu, pelnaNazwa } from '../../sim/stan.ts';
import { dzwiek } from '../../audio/dzwiek.ts';
import { useGra } from '../../state/gra.ts';
import { useUstawienia } from '../../state/ustawienia.ts';
import { umowionaPensja } from '../../sim/club/negocjacje.ts';
import { Negocjacje } from '../negocjacje.tsx';
import { x1, zl, zlZnak } from '../format.ts';
import { Herb } from '../herb.tsx';
import { Konfetti } from '../konfetti.tsx';

const Ceremonia = lazy(() => import('../Scenki.tsx').then((m) => ({ default: m.Ceremonia })));

const OCENA = { spelniony: 'Cel zarządu spełniony. Prezes postawił kiełbasę.', niespelniony: 'Cel zarządu niespełniony. Prezes milczy, ale jeszcze się uśmiecha.', wyraznieNiespelniony: 'Cel zarządu wyraźnie niespełniony.' };
/** Co dalej po wyraźnej porażce. Zależy od trudności i zaufania, a przy zwolnieniu następny ekran już czeka. */
const coDalej = (s: StanGry): string => {
  const zostalo = cierpliwosc(s) - s.niespelnione;
  return s.ekrany.some((x) => x.typ === 'zwolnienie') ? 'Zarząd stracił cierpliwość.' : zostalo > 1 ? `Do zwolnienia brakuje takich sezonów z rzędu: ${zostalo}.` : 'Jeszcze jeden taki sezon i będzie zwolnienie.';
};

export function Przelom({ stan: s, e }: { stan: StanGry; e: EkranPrzelomowy }) {
  const { zrob, doMenu } = useGra();
  const [praca, setPraca] = useState<number | null>(null);
  const [zwin, setZwin] = useState(true);
  const t = PRZELOMY[e.typ];
  const moj = mojKlub(s);
  const swieto = e.typ === 'awans' || e.typ === 'mistrzostwo' || e.typ === 'puchar' || e.typ === 'europa' || e.typ === 'pozegnanie' || (e.typ === 'scenariusz' && e.udany);
  const grafika = useUstawienia((u) => u.grafika);
  // Wyzwanie może się skończyć bez pucharu, więc wtedy nikt nie jedzie na przyczepie.
  const zScena = swieto && e.typ !== 'scenariusz' && e.typ !== 'pozegnanie' && grafika !== 'tekst';
  useEffect(() => { if (swieto) dzwiek.fanfara(); }, [e, swieto]);
  const tekst = e.typ === 'koniecSezonu' ? '' : e.typ === 'scenariusz' ? SCENARIUSZE_TEKSTY[e.scenariusz][e.udany ? 'sukces' : 'porazka'] : (e.typ === 'puchar' && e.kraj ? `{klub} zdobywa ${KRAJE[e.kraj].puchar}. Prezes całuje trofeum, trener całuje prezesa, a tłumacz nie nadąża.` : poMiejscowemu('kraj' in e ? e.kraj : undefined, t.tekst)).replaceAll('{klub}', e.klub).replaceAll('{liga}', nazwaLigi({ poziom: e.poziom, zagranica: 'kraj' in e ? e.kraj : undefined }));
  const lista = (x: string[], pusto: string) => (x.length ? <ul>{(zwin ? x.slice(0, 8) : x).map((o) => <li key={o}>{o}</li>)}{x.length > 8 && zwin && <li><button type="button" className="link" onClick={() => setZwin(false)}>i jeszcze {x.length - 8}</button></li>}</ul> : <p className="cichy">{pusto}</p>);
  return (
    <main className={`przelom ${e.typ} ${zScena ? 'swieto' : ''} ${e.typ === 'scenariusz' && e.udany ? 'udany' : ''}`}>
      {zScena ? <Suspense fallback={null}><Ceremonia s={s} e={e} /></Suspense> : swieto && <Konfetti barwy={moj.barwy} />}
      <article aria-labelledby="przelom-tytul">
        {e.typ !== 'pozegnanie' && (swieto || e.typ === 'spadek') && <div className="wielki-herb"><Herb k={moj} barwy={moj.barwy} rozmiar={128} /></div>}
        <p className="kiedy">Sezon {nazwaSezonu(e.typ === 'koniecSezonu' ? e.dane.rok : e.rok)}</p>
        <h1 id="przelom-tytul">{e.typ === 'scenariusz' ? (e.udany ? 'Wyzwanie wygrane!' : 'Wyzwanie przegrane') : e.typ === 'mistrzostwo' && e.kraj ? KRAJE[e.kraj].mistrz : t.tytul}</h1>
        {tekst && <p className="opowiesc">{tekst}</p>}
        {e.typ === 'koniecSezonu' && (
          <>
            <p className="miejsce"><b>{e.dane.miejsce}.</b> miejsce, {nazwaLigi({ poziom: e.dane.poziom, zagranica: e.dane.kraj })}, {e.dane.punkty} punktów</p>
            <p><b>Cel:</b> {e.dane.cel.opis}. {OCENA[e.dane.ocenaZarzadu]}{e.dane.ocenaZarzadu === 'wyraznieNiespelniony' && ` ${coDalej(s)}`}</p>
            <dl className="fakty">
              <div><dt>Wynik finansowy</dt><dd>{zlZnak(e.dane.bilans)}</dd></div>
              <div><dt>Król strzelców ligi</dt><dd>{e.dane.krolStrzelcow ? `${e.dane.krolStrzelcow.nazwa} (${e.dane.krolStrzelcow.klub}), ${e.dane.krolStrzelcow.gole}` : 'brak'}</dd></div>
              <div><dt>Najlepszy u nas</dt><dd>{e.dane.najlepszy ? `${e.dane.najlepszy.nazwa}, średnia ${x1(e.dane.najlepszy.ocena)}` : 'brak'}</dd></div>
            </dl>
            <div className="siatka dwie"><section><h2>Odeszli latem</h2>{lista(e.dane.odeszli, 'Wszyscy zostali.')}</section><section><h2>Nowi juniorzy</h2>{lista(e.dane.juniorzy, 'Nikt nie dołączył.')}</section></div>
          </>
        )}
        {e.typ === 'pozegnanie' && <WieczorPozegnania s={s} e={e} />}
        {(e.typ === 'awans' || e.typ === 'spadek' || e.typ === 'mistrzostwo') && <p className="miejsce"><b>{e.miejsce}.</b> miejsce, {e.punkty} punktów</p>}
        {e.typ === 'puchar' && <p className="miejsce">Finał: {e.rywal}, wynik <b>{e.wynik}</b></p>}
        {e.typ === 'europa' && <p className="miejsce">{PUCHARY_EUROPY[e.rozgrywki].nazwa}, finał: {e.rywal}, wynik <b>{e.wynik}</b></p>}
        {e.typ === 'scenariusz' && <p><b>{SCENARIUSZE_TEKSTY[e.scenariusz].nazwa}.</b> {SCENARIUSZE_TEKSTY[e.scenariusz].cel} Gra toczy się dalej jako zwykła kariera.</p>}
        {(e.typ === 'bankructwo' || e.typ === 'rozwiazanie') && <p>Stan kasy na koniec: {zl(e.saldo)}. Sezonów w karierze: {s.kariera.length}.</p>}
        {e.typ === 'zwolnienie' ? (
          <>
            <h2>Trzy kluby czekają na odpowiedź</h2>
            <div className="wybory" role="group" aria-label="Propozycje pracy">{e.propozycje.map((id) => {
              const k = klub(s, id);
              return <button type="button" key={id} aria-pressed={praca === id} onClick={() => setPraca(id)}><strong><Herb k={k} barwy={k.barwy} /> {pelnaNazwa(k)}</strong><span>{LIGI[k.poziom].nazwa}, {k.historia.at(-1) ? `ostatnio ${k.historia.at(-1)!.miejsce}. miejsce` : `miejsce ${miejsceKlubu(s, id)}`}</span><small>siła {x1(silaKlubu(s, k))}, kasa {zl(k.saldo)}</small></button>;
            })}</div>
            <div className="przyciski"><button type="button" className="glowny" disabled={praca === null} onClick={() => zrob({ typ: 'wybierzKlub', klub: praca! })}>Podpisz umowę</button>{praca === null && <small>Najpierw wybierz klub.</small>}</div>
          </>
        ) : e.typ === 'propozycje' ? (
          <>
            <div className="wybory" role="group" aria-label="Propozycje pracy">{e.oferty.map((o, i) => {
              const k = o.kraj ? { ...klubZagraniczny(s.seed, o.kraj, o.klub), herb: undefined } : klub(s, o.klub);
              return <button type="button" key={i} aria-pressed={praca === i} disabled={o.rozmowa?.odpowiedz === 'koniec'} onClick={() => setPraca(praca === i ? null : i)}><strong><Herb k={{ id: k.id, nazwa: k.nazwa, ...(k.herb && { herb: k.herb }) }} barwy={k.barwy} /> {o.nazwa}</strong>
                <span>{o.kraj && `${KRAJE[o.kraj].nazwa}, `}{nazwaLigi({ poziom: o.poziom, zagranica: o.kraj })}, ostatnio {o.miejsce}. miejsce</span>
                <span>{o.kraj ? KRAJE[o.kraj].zaproszenie : '„Panie trenerze, u nas czajnik jest nowy, a cierpliwość stara.”'}</span>
                <small>siła {x1(o.sila)}, u nas {x1(silaKlubu(s, moj))}{o.kraj && `, poziom jak ${LIGI[o.poziom].nazwa}`}. Pensja {zl(Math.round(pensjaPodstawowa(o.poziom) * umowionaPensja(o)))} za sezon, teraz {zl(pensjaTrenera(s))}.</small></button>;
            })}</div>
            {praca !== null && <Negocjacje key={praca} s={s} p={e.oferty[praca]!} nr={praca} />}
            {praca !== null && <p className="cichy">Zostawisz kadrę, kasę i sztab, a dawny klub będzie miał żal. Zabierzesz portfel, umiejętności i renomę.{e.oferty[praca]!.kraj && ' W kraju są dwie ligi: dwa kluby awansują, dwa spadają, a do tego dochodzi puchar krajowy. Szatnia mówi w swoim języku, więc na początku rozmowy działają słabiej. Wrócić można po każdym sezonie, gdy ktoś z kraju zadzwoni.'} Tego nie da się cofnąć.</p>}
            <div className="przyciski">
              <button type="button" className={praca === null ? 'glowny' : ''} onClick={() => zrob({ typ: 'zamknijEkran' })}>Zostaję w klubie ›</button>
              <button type="button" className={praca === null ? '' : 'glowny'} disabled={praca === null || e.oferty[praca]?.rozmowa?.odpowiedz === 'koniec'} onClick={() => zrob({ typ: 'przyjmijPropozycje', nr: praca! })}>Podpisz umowę</button>
            </div>
          </>
        ) : (
          <div className="przyciski">{s.koniecGry ? <button type="button" className="glowny" onClick={doMenu}>Wróć do menu głównego</button> : <button type="button" className="glowny" onClick={() => zrob({ typ: 'zamknijEkran' })}>Dalej ›</button>}</div>
        )}
      </article>
    </main>
  );
}

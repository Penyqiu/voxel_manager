import { useEffect, useRef, useState, type RefObject } from 'react';
import { BOISKO } from '../config/transmisja.ts';
import { MIEJSCE_RZUTU, SPOSOB_RZUTU, W_STRONE } from '../content/rzuty.ts';
import { znamyTrenera } from '../sim/season/trenerzy.ts';
import { kodObrony, kodStrzalu, ulubiona } from '../sim/match/rzuty.ts';
import { minuta } from '../sim/match/silnik.ts';
import type { Barwy, MiejsceRzutu, SposobRzutu, StanGry } from '../sim/model/typy.ts';
import type { Transmisja } from '../state/transmisja.ts';
import type { Scena } from '../view3d/scena.ts';
import { Baner, naObrazie, useRzutnik } from './Akcja.tsx';
import { Buzia, Znak } from './obrazki.tsx';

const ZNAK_SPOSOBU = ['pewnie', 'mocno', 'podcinka'] as const;
const MIEJSCA = [0, 1, 2] as const;

/** Karny albo groźny wolny: miejsce i sposób strzału albo strona, w którą rzuci się nasz bramkarz. Wybiera się w panelu albo wprost na bramce. */
export function Rzut({ s, t, scena, barwy, odswiez }: { s: StanGry; t: Transmisja; scena: RefObject<Scena | null> | null; barwy: readonly [Barwy, Barwy]; odswiez: () => void }) {
  const [sposob, setSposob] = useState<SposobRzutu>(0);
  const [wskazane, setWskazane] = useState<MiejsceRzutu | null>(null);
  const pierwszy = useRef<HTMLButtonElement>(null);
  const warstwa = useRef<HTMLDivElement>(null);
  const R = useRzutnik(t, scena, warstwa);
  useEffect(() => pierwszy.current?.focus({ preventScroll: true }), []);
  const { typ, strzelec, bramkarz } = t.rzut!;
  const bronimy = typ === 'obrona';
  const z = t.stan.druzyny.flatMap((d) => d.zawodnicy).find((x) => x.id === strzelec)!;
  const obcy = bronimy ? strzelec : bramkarz;
  const znany = obcy !== null && (znamyTrenera(s, t.stan.druzyny[t.strona === 0 ? 1 : 0].klubId) || (s.wiedza[obcy] ?? 0) >= 2);
  const nawyk = obcy !== null && znany ? ulubiona(obcy, bronimy ? 'strzelec' : 'bramkarz') : null;
  const roznica = z.cechy.strzal - z.cechy.technika;
  const [barwyStrzelca, barwyBramkarza] = (bronimy ? t.strona === 1 : t.strona === 0) ? barwy : [barwy[1], barwy[0]];
  const wybierz = (kod: number) => { t.wybierzRzut(kod); odswiez(); };
  const w = (m: MiejsceRzutu) => wybierz(bronimy ? kodObrony(m) : kodStrzalu(m, sposob));
  const [POL, trzecia] = [BOISKO.dlugosc / 2, BOISKO.bramka / 3];
  const pole = (m: MiejsceRzutu): string => (R ? ([[-0.5, 0], [-0.5, 1], [0.5, 1], [0.5, 0]] as const).flatMap(([b, h]) => { const p = R.naEkran(POL, (m - 1 + b) * trzecia, h * BOISKO.wysokoscBramki); return p ? [p.map((n) => n.toFixed(1)).join()] : []; }).join(' ') : '');
  const wskaz = (m: MiejsceRzutu) => ({ onPointerEnter: () => setWskazane(m), onPointerLeave: () => setWskazane(null) });
  return (
    <>
      {/* Pola na bramce powtarzają przyciski z panelu, więc czytnik ekranu ich nie potrzebuje. */}
      {scena && <div className="celowanie na-bramce" ref={warstwa} style={naObrazie(warstwa.current)} aria-hidden="true">{R && <svg viewBox={`0 0 ${R.szer} ${R.wys}`}>{MIEJSCA.map((m) => <polygon key={m} points={pole(m)} className={`${wskazane === m ? 'wskazane' : ''} ${nawyk === m ? 'nawyk' : ''}`} {...wskaz(m)} onClick={() => w(m)} />)}</svg>}</div>}
      <section className={`pulpit rzut ${bronimy ? 'typ-bramkarz' : 'typ-strzal'}`} aria-label="Wybór rzutu">
        <Baner s={s} id={bronimy ? bramkarz ?? strzelec : strzelec} barwy={bronimy ? barwyBramkarza : barwyStrzelca} nad={t.stan.seria ? `Karne ${t.stan.seria.gole.join(':')}` : `${minuta(t.stan.sekunda)}'. ${bronimy ? 'Karny dla rywala' : `Przy piłce ${s.zawodnicy[strzelec]!.nazwisko}`}`}>{bronimy ? 'W którą stronę rzuca się bramkarz?' : typ === 'wolny' ? 'Groźny wolny. Gdzie uderzyć?' : 'Rzut karny. Gdzie uderzyć?'}</Baner>
        <div className="blat">
          <div className="pojedynek">
            <figure><Buzia z={s.zawodnicy[strzelec]!} rozmiar={44} barwy={barwyStrzelca} /><figcaption><small>strzela</small>{s.zawodnicy[strzelec]!.nazwisko}</figcaption></figure>
            <b aria-hidden="true">–</b>
            {bramkarz === null ? <p>W bramce nie ma nikogo z rękawicami.</p> : <figure><Buzia z={s.zawodnicy[bramkarz]!} rozmiar={44} barwy={barwyBramkarza} /><figcaption><small>broni</small>{s.zawodnicy[bramkarz]!.nazwisko}</figcaption></figure>}
          </div>
          <div className="srodek-blatu">
            {!bronimy && <div className="rodzaje" role="group" aria-label="Sposób strzału">{SPOSOB_RZUTU.map((x, i) => <button type="button" key={x.nazwa} aria-pressed={sposob === i} onClick={() => setSposob(i as SposobRzutu)}><Znak co={ZNAK_SPOSOBU[i]!} />{x.nazwa}</button>)}</div>}
            {!bronimy && <p className="cichy">{typ === 'wolny' ? 'Z wolnego gol pada rzadko, więc wybór znaczy tu mniej.' : SPOSOB_RZUTU[sposob].opis} {Math.abs(roznica) >= 4 && `${s.zawodnicy[strzelec]!.nazwisko} woli ${roznica > 0 ? 'uderzyć mocno' : 'podcinkę'}.`}</p>}
            {obcy !== null && <p className={nawyk === null ? 'cichy' : 'nawyk'}>{nawyk === null ? `Nie znamy nawyków ${bronimy ? 'strzelca' : 'bramkarza'}. Podgląd rywala przed meczem by pomógł.` : `${bronimy ? 'Strzela najczęściej' : 'Bramkarz rzuca się najczęściej'} ${W_STRONE[nawyk]}.`}</p>}
          </div>
          <div className="odpal">
            <div className="bramka" role="group" aria-label={bronimy ? 'Strona bramkarza' : 'Miejsce strzału'}>
              {MIEJSCA.map((m) => <button type="button" key={m} ref={m === 0 ? pierwszy : undefined} className={wskazane === m ? 'wskazane' : ''} {...wskaz(m)} onFocus={() => setWskazane(m)} onClick={() => w(m)}>{MIEJSCE_RZUTU[m]}</button>)}
            </div>
            <button type="button" className="lekki" onClick={() => wybierz(0)}>{bronimy ? 'Niech bramkarz sam zdecyduje' : 'Niech sam zdecyduje'}</button>
          </div>
        </div>
      </section>
    </>
  );
}

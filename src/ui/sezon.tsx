import { CoJesli } from './coJesli.tsx';
import { tutejsze } from '../sim/club/miejscowe.ts';
import { useState } from 'react';
import { OBOZ } from '../config/sezon.ts';
import { OPIS_MURAWY, OPIS_NACISKU, OPIS_OBOZU, OPIS_SEDZIEGO, OPIS_SPARINGU, OSTROSC_OPIS } from '../content/sezon.ts';
import { OPIS_TRENERA } from '../content/otoczenie.ts';
import { kosztObozu, obozTejPory, poraObozu, powodBezObozu, silaObozu, skutkiObozu } from '../sim/club/oboz.ts';
import { MIEJSCA_OBOZU, NACISKI_OBOZU, SPARINGI, type Mecz, type PlanObozu, type StanGry } from '../sim/model/typy.ts';
import { stawka, zNemezisem } from '../sim/season/nemezis.ts';
import { miejsceKlubu } from '../sim/season/tabela.ts';
import { znamyTrenera } from '../sim/season/trenerzy.ts';
import { radaOstrosci, warunkiMeczu } from '../sim/season/warunki.ts';
import { nazwaLigi, klub, mojKlub } from '../sim/stan.ts';
import { useGra } from '../state/gra.ts';
import { ile, SUWAK, tygodni, x1, zl } from './format.ts';
import { NazwaKlubu, Panel, Przycisk } from './wspolne.tsx';
import { Zwijane } from './zwijane.tsx';

/** Kto gwiżdże i po czym gramy, z radą i skrótem do zmiany ostrości. */
export function Warunki({ s, m }: { s: StanGry; m: Mecz }) {
  const zrob = useGra((g) => g.zrob);
  const { sedzia, murawa } = warunkiMeczu(s, m);
  const o = OPIS_SEDZIEGO[sedzia];
  const teraz = mojKlub(s).taktyka.ostrosc ?? 0;
  const rada = radaOstrosci(sedzia, m.dom === s.klubGracza);
  return (
    <Zwijane klucz="warunki" klasa="organizacja warunki" tytul={<b>Sędzia i murawa</b>} skrot={`${o.nazwa}, murawa: ${OPIS_MURAWY[murawa].nazwa.toLowerCase()}`}>
      <p><b>Sędzia: {o.nazwa}, {o.przydomek}.</b> {o.opis}</p>
      <p className="rada"><b>Rada: </b>{o.rada} Nasza gra jest teraz {OSTROSC_OPIS[teraz].nazwa}. {teraz !== rada && <button type="button" className="lekki" onClick={() => zrob({ typ: 'ustawTaktyke', taktyka: { ostrosc: rada } })}>Zmień na: {SUWAK.ostrosc.poziomy[rada]}</button>}</p>
      <p><b>Murawa: {OPIS_MURAWY[murawa].nazwa}.</b> {OPIS_MURAWY[murawa].opis}</p>
    </Zwijane>
  );
}

/** Trener, który wciąż wraca: gdzie jest, co powiedział i jaki mamy z nim bilans. */
export function PowracajacyRywal({ s, m }: { s: StanGry; m: Mecz | null }) {
  const n = s.nemezis;
  if (!n) return null;
  const k = klub(s, n.klub);
  const moj = mojKlub(s);
  const [w, r, p] = n.bilans;
  const dzis = m && zNemezisem(s, m);
  const { morale, kibice, zaufanie } = stawka(s);
  return (
    <Panel tytul="Wciąż wraca" klasa={`nemezis ${dzis ? 'dzis' : ''}`} obok={dzis ? <b className="znacznik uwaga">dziś gramy</b> : n.nazwa}>
      <p><b>{n.nazwa}</b>{znamyTrenera(s, n.klub) && `, ${OPIS_TRENERA[n.typ].nazwa.toLowerCase()}`}. Prowadzi: <NazwaKlubu k={k} />, {k.poziom === moj.poziom ? `${miejsceKlubu(s, k.id)}. miejsce` : nazwaLigi(k)}.</p>
      {n.slowa && <blockquote>„{n.slowa}”</blockquote>}
      <p>Nasz bilans: {ile(w, 'wygrana', 'wygrane', 'wygranych')}, {ile(r, 'remis', 'remisy', 'remisów')}, {ile(p, 'porażka', 'porażki', 'porażek')}.</p>
      <p className="cichy">{k.poziom === moj.poziom ? `Stawka następnego meczu z nim: morale ±${morale}, nastrój kibiców ±${kibice}, zaufanie zarządu ±${zaufanie}. Gramy z nim na koniec każdej rundy.` : 'W tym sezonie jest ligę wyżej. Awansuj, a znów się spotkacie.'}</p>
    </Panel>
  );
}

const znak = (x: number, j = ''): string => `${x > 0 ? '+' : x < 0 ? '−' : ''}${x1(Math.abs(x)).replace(',0', '')}${j}`;

export function ObozPrzygotowawczy({ s }: { s: StanGry }) {
  const zrob = useGra((g) => g.zrob);
  const [plan, setPlan] = useState<PlanObozu>({ miejsce: 'remiza', nacisk: 'pilka', sparing: 'rowny' });
  const obozy = tutejsze(mojKlub(s).zagranica, OPIS_OBOZU);
  const pora = poraObozu(s.sezon.tydzien);
  const o = obozTejPory(s);
  const premia = silaObozu(s);
  if (!o && !pora) {
    if (!premia || !s.oboz) return null;
    return <Panel tytul="Po obozie"><p>Forma z obozu trzyma: +{x1(premia)} siły jeszcze przez {ile(s.oboz.zostalo, 'kolejkę', 'kolejki', 'kolejek')}.</p></Panel>;
  }
  if (o) {
    return (
      <Panel tytul={`Obóz: ${obozy[o.miejsce].nazwa}`}>
        {o.byl ? <><ul className="relacja-obozu">{tutejsze(mojKlub(s).zagranica, o.relacja).map((t) => <li key={t}>{t}</li>)}</ul><p className="cichy">Przez {ile(o.zostalo, 'kolejkę', 'kolejki', 'kolejek')} gramy mocniej o {x1(o.sila)}{o.regeneracja > 0 && ` i odzyskujemy o ${x1(o.regeneracja)} więcej kondycji tygodniowo`}.</p></>
          : <p>Autobus zapakowany. Drużyna wyjeżdża, gdy ruszysz tydzień. {OPIS_NACISKU[o.nacisk].nazwa}, sparing: {OPIS_SPARINGU[o.sparing].nazwa.toLowerCase()}.</p>}
      </Panel>
    );
  }
  const x = skutkiObozu(plan);
  const koszt = kosztObozu(s, plan.miejsce);
  return (
    <Panel tytul="Obóz przygotowawczy" klasa="oboz" obok={<span>jeden na przerwę</span>}>
      <h3>Dokąd</h3>
      <div className="wybory plany" role="group" aria-label="Miejsce obozu">{MIEJSCA_OBOZU.map((m) => {
        const brak = powodBezObozu(s, m);
        return <button type="button" key={m} aria-pressed={plan.miejsce === m} onClick={() => setPlan({ ...plan, miejsce: m })}><strong>{obozy[m].nazwa}</strong><span>{obozy[m].opis}</span><small>{kosztObozu(s, m) ? zl(kosztObozu(s, m)) : 'za darmo'}{brak && `. ${brak}`}</small></button>;
      })}</div>
      <h3>Na co kładziemy nacisk</h3>
      <div className="wybory plany" role="group" aria-label="Nacisk treningu">{NACISKI_OBOZU.map((n) => <button type="button" key={n} aria-pressed={plan.nacisk === n} onClick={() => setPlan({ ...plan, nacisk: n })}><strong>{OPIS_NACISKU[n].nazwa}</strong><span>{OPIS_NACISKU[n].opis}</span></button>)}</div>
      <h3>Sparing</h3>
      <div className="wybory plany" role="group" aria-label="Sparing">{SPARINGI.map((n) => <button type="button" key={n} aria-pressed={plan.sparing === n} onClick={() => setPlan({ ...plan, sparing: n })}><strong>{OPIS_SPARINGU[n].nazwa}</strong><span>{OPIS_SPARINGU[n].opis}</span></button>)}</div>
      <p className="rada"><b>Razem: </b>siła {znak(x.sila)} przez {OBOZ.mecze} kolejek{x.regeneracja > 0 && `, regeneracja ${znak(x.regeneracja)}`}{x.rozwoj > 0 && `, trening jak przez ${tygodni(Math.max(1, Math.round(x.rozwoj)))} więcej`}, morale {znak(x.morale)}, kondycja {znak(-x.zmeczenie)}. Ryzyko urazu na osobę: {x1(x.uraz * 100)}%.</p>
      <CoJesli s={s} teraz={-koszt} />
      <Przycisk powod={powodBezObozu(s, plan.miejsce) ?? ''} onClick={() => zrob({ typ: 'jedzNaOboz', plan })}>Jedziemy ({koszt ? zl(koszt) : 'za darmo'})</Przycisk>
    </Panel>
  );
}

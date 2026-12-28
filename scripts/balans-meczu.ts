/** Raport balansu na ponad 60 000 meczów: node scripts/balans-meczu.ts */
import { LIGI } from '../src/config/ligi.ts';
import { POZIOMY } from '../src/sim/model/typy.ts';
import { WSZYSTKIE_TAKTYKI, type WynikSerii, type ZadanieSerii } from '../tests/pomoc/seria.ts';
import { rownolegle } from './rownolegle.ts';

const N = 2500;
const M = 648;
const ROZNICE = [0, 5, 10, 15];
const poziomy = [...POZIOMY].reverse();
const start = performance.now();
const zadania: ZadanieSerii[] = [
  ...ROZNICE.map((r) => ({ n: N, a: 40 + r / 2, b: 40 - r / 2 })),
  { n: N, a: 40, b: 40, bonus: 2 },
  ...poziomy.map((p) => ({ n: 1000, poziom: p, a: LIGI[p].sila + 2, b: LIGI[p].sila - 2, bonus: 2 })),
  ...WSZYSTKIE_TAKTYKI.map((t) => ({ n: M, a: 40, b: 40, tA: t, tB: WSZYSTKIE_TAKTYKI.filter((x) => x !== t) })),
];
const wyniki = await rownolegle<ZadanieSerii, WynikSerii>(new URL('../tests/pomoc/seria.ts', import.meta.url), zadania);
const pct = (x: number, n: number) => `${((100 * x) / n).toFixed(0)}%`.padStart(4);
const wpr = (w: WynikSerii) => `${pct(w.wygrane, w.n)} ${pct(w.remisy, w.n)} ${pct(w.porazki, w.n)}  gole ${w.gole.toFixed(2)}`;

console.log('Różnica siły (B-klasa): wygrana / remis / porażka');
ROZNICE.forEach((r, i) => console.log(`  ${String(r).padStart(2)}: ${wpr(wyniki[i]!)}`));
console.log(`Gospodarz przy równych siłach: ${wpr(wyniki[4]!)}`);
console.log('Poziomy: gole; na drużynę: strzały, faule, żółte, czerwone, kontuzje; kondycja na koniec, średnia ocena');
poziomy.forEach((p, i) => {
  const w = wyniki[5 + i]!;
  const s = (k: 'strzaly' | 'faule' | 'zolte' | 'czerwone') => (w.a[k] + w.b[k]) / 2;
  console.log(`  ${LIGI[p].nazwa.padEnd(12)} ${w.gole.toFixed(2)}  ${s('strzaly').toFixed(1)}  ${s('faule').toFixed(1)}  ${s('zolte').toFixed(2)}  ${s('czerwone').toFixed(3)}  ${w.kontuzje.toFixed(3)}  ${w.kondycja.toFixed(0)}  ${w.ocena.toFixed(2)}`);
});
const tab = wyniki.slice(13).map((w, i) => {
  const t = WSZYSTKIE_TAKTYKI[i]!;
  return { t: `${t.formacja} pressing ${t.pressing} tempo ${t.tempo} nast. ${t.nastawienie}`, w: w.wygrane / w.n, p: (w.wygrane + w.remisy / 2) / w.n };
}).sort((a, b) => b.p - a.p);
console.log(`Taktyki przeciw wszystkim innym, równe kadry (${M} meczów każda): wygrane; wynik z remisem jako pół`);
for (const x of [...tab.slice(0, 6), ...tab.slice(-4)]) console.log(`  ${x.t.padEnd(38)} ${(100 * x.w).toFixed(1)}%  ${(100 * x.p).toFixed(1)}%`);
const ile = zadania.reduce((a, z) => a + z.n, 0);
console.log(`${ile} meczów w ${((performance.now() - start) / 1000).toFixed(1)} s`);

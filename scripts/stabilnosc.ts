/** Osiem światów bez gracza: node scripts/stabilnosc.ts [sezonów] */
import { LIGI } from '../src/config/ligi.ts';
import { POZIOMY } from '../src/sim/model/typy.ts';
import { rownolegle } from './rownolegle.ts';
import type { WynikSwiata, ZadanieSwiata } from './swiat.ts';

const sezony = Number(process.argv[2] ?? 25);
const t = performance.now();
const w = await rownolegle<ZadanieSwiata, WynikSwiata>(new URL('./swiat.ts', import.meta.url), Array.from({ length: 6 }, (_, i) => ({ seed: `swiat${i}`, sezony })));
const sr = (f: (x: WynikSwiata) => number) => w.reduce((a, x) => a + f(x), 0) / w.length;
console.log(`${w.length} światów po ${sezony} sezonów. Liga: siła na starcie, na końcu; gole; wynik finansowy; na wynajętym`);
for (const p of POZIOMY) console.log(`  ${LIGI[p].nazwa.padEnd(12)} ${sr((x) => x.start[p]).toFixed(1)} → ${sr((x) => x.koniec[p]).toFixed(1)}  ${sr((x) => x.gole[p]).toFixed(2)}  ${(100 * sr((x) => x.wynik[p])).toFixed(1)}%  ${(100 * sr((x) => x.wynajem[p])).toFixed(0)}%`);
console.log(`Największe odchylenie siły ligi: ${Math.max(...w.map((x) => x.najwiekszeOdchylenie)).toFixed(2)}`);
console.log(`Beniaminek utrzymuje się: ${(100 * w.reduce((a, x) => a + x.utrzymani, 0) / w.reduce((a, x) => a + x.beniaminkowie, 0)).toFixed(1)}%`);
console.log(`Ratowanie klubów AI: ${(sr((x) => x.ratunki) / sezony).toFixed(2)} na sezon całego świata`);
const bledy = w.flatMap((x) => x.bledy);
console.log(`Błędy niezmienników: ${bledy.length}`, bledy.slice(0, 5));
console.log(`${((performance.now() - t) / 1000).toFixed(0)} s`);

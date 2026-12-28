/** Czy okrzyki i rozmowy w przerwie coś dają i czy żadne nie są zawsze najlepsze: node scripts/balans-lawki.ts */
import { OKRZYKI, TONY } from '../src/sim/model/typy.ts';
import type { WynikSerii, ZadanieSerii } from '../tests/pomoc/seria.ts';
import { rownolegle } from './rownolegle.ts';

const N = 8000;
const start = performance.now();
const baza = { n: N, a: 40, b: 40 };
const lista: [string, ZadanieSerii][] = [
  ['bez niczego', baza],
  ...OKRZYKI.map((okrzyk): [string, ZadanieSerii] => [`okrzyk ${okrzyk} cały mecz`, { ...baza, okrzyk }]),
  ...TONY.map((rozmowa): [string, ZadanieSerii] => [`rozmowa ${rozmowa}`, { ...baza, rozmowa }]),
  ...[-1, 0, 1].flatMap((koncowka) => [undefined, ...OKRZYKI].map((okrzyk): [string, ZadanieSerii] =>
    [`od 70. min przy ${koncowka > 0 ? '+' : ''}${koncowka}: ${okrzyk ?? 'nic'}`, { ...baza, koncowka, ...(okrzyk && { okrzyk }) }])),
];
const w = await rownolegle<ZadanieSerii, WynikSerii>(new URL('../tests/pomoc/seria.ts', import.meta.url), lista.map((x) => x[1]));
for (const [i, x] of w.entries()) {
  const p = (y: number) => `${((100 * y) / x.n).toFixed(1)}%`.padStart(6);
  console.log(`${lista[i]![0].padEnd(36)} wygrane ${p(x.wygrane)} remisy ${p(x.remisy)} punkty ${p(x.wygrane + x.remisy / 2)}  faule ${x.a.faule.toFixed(1)} żółte ${x.a.zolte.toFixed(2)} czerwone ${x.a.czerwone.toFixed(3)} kondycja ${x.kondycja.toFixed(0)}`);
}
console.log(`${((performance.now() - start) / 1000).toFixed(0)} s`);

/** Czy zadania zawodników się opłacają i komu: `node scripts/balans-zadan.ts [meczów]`. Te same mecze z zadaniem i bez niego. */
import { isMainThread } from 'node:worker_threads';
import { ZADANIA } from '../src/config/zadania.ts';
import { dopasowanie, jakPasuje, poziomDruzyny } from '../src/sim/match/zadania.ts';
import { TYPY_ZADAN, type Poziom, type Taktyka, type TypZadania } from '../src/sim/model/typy.ts';
import { klubTestowy, meczTestowy, strona } from '../tests/pomoc/druzyny.ts';
import { obslugujZadania, rownolegle } from './rownolegle.ts';

const KOSZYKI = ['swietnie', 'dobrze', 'srednio', 'slabo'] as const;
/** `kto`: najlepszy albo losowy kandydat; `komplet`: każde zadanie, do którego ktoś pasuje. */
interface Zadanie { typ: TypZadania | null; kto: 'najlepszy' | 'losowy' | 'komplet'; od: number; n: number; poziom: Poziom; sila: number }
/** W każdym koszyku: mecze, punkty z zadaniem, punkty bez zadania. */
type Wynik = [number, number, number][];

function policz({ typ, kto, od, n, poziom, sila }: Zadanie): Wynik {
  const w: Wynik = KOSZYKI.map(() => [0, 0, 0]);
  for (let i = od; i < od + n; i++) {
    const graj = (zadania?: Taktyka['zadania']): number => {
      const A = klubTestowy(i, sila, poziom, {}, 1);
      if (zadania) A.klub.taktyka.zadania = zadania;
      const [x, y] = meczTestowy(i * 7 + 1, strona(A, true), strona(klubTestowy(i + 90_000, sila, poziom, {}, 2), true)).druzyny.map((d) => d.staty.gole) as [number, number];
      return x > y ? 1 : x === y ? 0.5 : 0;
    };
    const { klub, zawodnicy } = klubTestowy(i, sila, poziom, {}, 1);
    const pole = klub.taktyka.sklad.slice(1).map((id) => zawodnicy[id]!);
    const srednia = poziomDruzyny(pole.map((z) => z.cechy));
    const kandydaci = (t: TypZadania) => pole.filter((z) => z.pozycja === ZADANIA[t].pozycja).map((z) => ({ z, d: dopasowanie(z.cechy, srednia, t) })).sort((a, b) => b.d - a.d);
    let koszyk = 0;
    const zadania: NonNullable<Taktyka['zadania']> = {};
    if (typ) {
      const k = kandydaci(typ);
      const x = k[kto === 'losowy' ? i % k.length : 0]!;
      zadania[typ] = x.z.id;
      koszyk = KOSZYKI.indexOf(jakPasuje(x.d));
    } else for (const t of TYPY_ZADAN) {
      const x = kandydaci(t).find((q) => q.d >= 0 && !Object.values(zadania).includes(q.z.id));
      if (x) zadania[t] = x.z.id;
    }
    w[koszyk]![0]++;
    w[koszyk]![1] += graj(zadania);
    w[koszyk]![2] += graj();
  }
  return w;
}
obslugujZadania(import.meta.url, policz);

if (isMainThread) {
  const n = Number(process.argv[2] ?? 12_000);
  const start = performance.now();
  const wiersze = ([[8, 40], [1, 85]] as const).flatMap(([poziom, sila]) => [
    ...TYPY_ZADAN.flatMap((typ) => (['najlepszy', 'losowy'] as const).map((kto) => ({ typ, kto, poziom, sila }))), { typ: null, kto: 'komplet' as const, poziom, sila },
  ]);
  const czesci = 3;
  const w = await rownolegle<Zadanie, Wynik>(new URL(import.meta.url), wiersze.flatMap((x) => Array.from({ length: czesci }, (_, c) => ({ ...x, od: (c * n) / czesci, n: n / czesci }))));
  wiersze.forEach((x, i) => {
    const suma = KOSZYKI.map((_, k) => [0, 1, 2].map((j) => w.slice(i * czesci, (i + 1) * czesci).reduce((a, q) => a + q[k]![j as 0], 0)));
    const razem = [0, 1, 2].map((j) => suma.reduce((a, q) => a + q[j]!, 0));
    const zysk = (q: number[]) => (q[0]! < 200 ? '     -' : `${((100 * (q[1]! - q[2]!)) / q[0]!).toFixed(1).padStart(6)}`);
    console.log(`liga ${x.poziom} ${(x.typ ?? 'wszystkie pasujące').padEnd(19)} ${x.kto.padEnd(10)} razem ${zysk(razem)}  ${KOSZYKI.map((k, j) => `${k} ${zysk(suma[j]!)} (${Math.round((100 * suma[j]![0]!) / razem[0]!)}%)`).join('  ')}`);
  });
  console.log(`Zysk w punktach procentowych. ${((performance.now() - start) / 1000).toFixed(0)} s`);
}

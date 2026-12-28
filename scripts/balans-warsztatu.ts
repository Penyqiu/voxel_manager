/** Ile dają odprawa i uczący się rywale: `node scripts/balans-warsztatu.ts [meczów]`. Te same mecze z planem i bez niego. */
import { isMainThread } from 'node:worker_threads';
import { czyTrafiona, tropy } from '../src/sim/season/odprawa.ts';
import { autorytet, hierarchia } from '../src/sim/club/kapitan.ts';
import { TYPY_ODPRAW, type DruzynaMeczu, type Poziom } from '../src/sim/model/typy.ts';
import { rozpoznaj } from '../src/sim/season/trenerzy.ts';
import { klubTestowy, meczTestowy, strona } from '../tests/pomoc/druzyny.ts';
import { testowaGra } from './automat.ts';
import { obslugujZadania, rownolegle } from './rownolegle.ts';

type Dodatek = Pick<DruzynaMeczu, 'odprawa' | 'przeciw'>;
interface Zadanie { poziom: Poziom; sila: number; od: number; n: number; dodatek: Dodatek }

function policz({ poziom, sila, od, n, dodatek }: Zadanie): number {
  let zysk = 0;
  for (let i = od; i < od + n; i++) {
    const graj = (d: Partial<Dodatek>): number => {
      const [x, y] = meczTestowy(i * 7 + 1, { ...strona(klubTestowy(i, sila, poziom, {}, 1), true), ...d }, strona(klubTestowy(i + 90_000, sila, poziom, {}, 2), true)).druzyny.map((q) => q.staty.gole) as [number, number];
      return x > y ? 1 : x === y ? 0.5 : 0;
    };
    zysk += graj(dodatek) - graj({});
  }
  return zysk;
}
obslugujZadania(import.meta.url, policz);

if (isMainThread) {
  const n = Number(process.argv[2] ?? 9_000);
  const znane = (ile: number, pilnosc: number): Dodatek => ({ przeciw: { trener: 'rzemieslnik', ostatnia: '', pamiec: Array<string>(ile).fill('4-4-2|0,0,0'), pilnosc } });
  const wiersze = ([[8, 40, 0.4], [1, 85, 1]] as const).flatMap(([poziom, sila, p]) => [
    ...TYPY_ODPRAW.flatMap((typ) => [true, false].map((trafiona) => ({ nazwa: `${typ} ${trafiona ? 'trafiona' : 'chybiona'}`, poziom, sila, dodatek: { odprawa: { typ, trafiona } } as Dodatek }))),
    ...[3, 5].map((ile) => ({ nazwa: `to samo ustawienie ${ile} razy`, poziom, sila, dodatek: znane(ile, p) })),
  ]);
  const czesci = 3;
  const w = await rownolegle<Zadanie, number>(new URL(import.meta.url), wiersze.flatMap(({ poziom, sila, dodatek }) => Array.from({ length: czesci }, (_, c) => ({ poziom, sila, dodatek, od: (c * n) / czesci, n: n / czesci }))));
  wiersze.forEach((x, i) => console.log(`liga ${x.poziom} ${x.nazwa.padEnd(32)} ${((100 * w.slice(i * czesci, (i + 1) * czesci).reduce((a, b) => a + b, 0)) / n).toFixed(1).padStart(6)} pp`));

  const trafia = Object.fromEntries(TYPY_ODPRAW.map((t) => [t, 0]));
  let [klubow, tropow, dobrych] = [0, 0, 0];
  const aut: number[] = [];
  for (let i = 0; i < 6; i++) {
    const s = testowaGra(`warsztat${i}`);
    aut.push(...hierarchia(s).slice(0, 3).map((x) => Math.round(autorytet(s, x.z))));
    for (const k of s.kluby) {
      if (k.id === s.klubGracza) continue;
      rozpoznaj(s, k);
      const t = tropy(s, k.id);
      klubow++;
      tropow += t.length;
      dobrych += t.filter((o) => czyTrafiona(s, k.id, o)).length;
      for (const o of TYPY_ODPRAW) if (czyTrafiona(s, k.id, o)) trafia[o]!++;
    }
  }
  console.log(`Trafne plany: ${TYPY_ODPRAW.map((t) => `${t} ${Math.round((100 * trafia[t]!) / klubow)}%`).join(', ')}. Trop trafia w ${Math.round((100 * dobrych) / tropow)}%.`);
  console.log(`Autorytet trzech pierwszych w szatni: ${aut.join(' ')}`);
}

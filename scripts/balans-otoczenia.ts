/** Punkty drużyny gracza przeciwko trenerom rywali i zysk ze stałych fragmentów: node scripts/balans-otoczenia.ts [meczów] */
import { STYL_TRENERA } from '../src/sim/season/trenerzy.ts';
import { taktykaAI } from '../src/sim/ai/sklad.ts';
import { TYPY_TRENEROW, WARIANTY_ROZNEGO, WARIANTY_WOLNEGO, type Suwak, type Taktyka, type TypTrenera } from '../src/sim/model/typy.ts';
import { klubTestowy, meczTestowy, strona } from '../tests/pomoc/druzyny.ts';
import { isMainThread } from 'node:worker_threads';
import { obslugujZadania, rownolegle } from './rownolegle.ts';

interface Zadanie { trener: TypTrenera; taktyka: Partial<Taktyka>; stale: number; meczow: number }
interface Wynik { punkty: number; gole: number; stracone: number }
/** Równe drużyny na neutralnym boisku. */
function seria({ trener, taktyka, stale, meczow }: Zadanie): Wynik {
  const w = { punkty: 0, gole: 0, stracone: 0 };
  for (let i = 0; i < meczow; i++) {
    const [a, b] = [klubTestowy(i * 2 + 1, 50, 6, taktyka, 1), klubTestowy(i * 2 + 2, 50, 6, {}, 2)];
    b.klub.taktyka = taktykaAI(b.klub, Object.values(b.zawodnicy), 0, STYL_TRENERA[trener]);
    const st = meczTestowy(i + 1, { ...strona(a, true), stale, przeciw: { trener, ostatnia: '0,0,0' } }, { ...strona(b), trener });
    const [x, y] = [st.druzyny[0].staty.gole, st.druzyny[1].staty.gole];
    w.punkty += x > y ? 100 : x === y ? 50 : 0;
    w.gole += x; w.stracone += y;
  }
  return { punkty: w.punkty / meczow, gole: w.gole / meczow, stracone: w.stracone / meczow };
}

obslugujZadania(import.meta.url, seria);
if (isMainThread) {
  const n = Number(process.argv[2] ?? 3000);
  const suwaki: [string, Partial<Taktyka>][] = [['wszystko na 0', {}], ['tempo -1', { tempo: -1 as Suwak }], ['tempo +1', { tempo: 1 }], ['nastaw. -1', { nastawienie: -1 }], ['nastaw. +1', { nastawienie: 1 }]];
  const z: (Zadanie & { nazwa: string })[] = [
    ...TYPY_TRENEROW.flatMap((trener) => suwaki.map(([t, taktyka]) => ({ nazwa: `${trener.padEnd(12)} ${t}`, trener, taktyka, stale: 0.3, meczow: n }))),
    ...WARIANTY_ROZNEGO.flatMap((w) => [0.3, 1].map((stale) => ({ nazwa: `rożny ${w}, wyćwiczenie ${stale}`, trener: 'rzemieslnik' as const, taktyka: { wariantRoznego: w }, stale, meczow: n }))),
    ...WARIANTY_WOLNEGO.map((w) => ({ nazwa: `wolny ${w}`, trener: 'rzemieslnik' as const, taktyka: { wariantWolnego: w }, stale: 0.3, meczow: n })),
  ];
  const wyniki = await rownolegle<Zadanie, Wynik>(new URL(import.meta.url), z);
  wyniki.forEach((w, i) => console.log(`${z[i]!.nazwa.padEnd(34)} punkty ${w.punkty.toFixed(1)}%  gole ${w.gole.toFixed(2)}:${w.stracone.toFixed(2)}`));
}

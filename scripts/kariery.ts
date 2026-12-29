/** Próby kariery automatów: node scripts/kariery.ts [rozsadny|losowy|oba|trudnosci|spokojny|zwykly|twardy] [prób] */
import { rownolegle } from './rownolegle.ts';
import { TRUDNOSCI, type Trudnosc } from '../src/sim/model/typy.ts';
import type { WynikProby, ZadanieProby } from './proby.ts';

const kto = process.argv[2] ?? 'oba';
const n = Number(process.argv[3] ?? 50);
const t = performance.now();
const trudnosci = kto === 'trudnosci' || (TRUDNOSCI as readonly string[]).includes(kto);
const gracze: string[] = kto === 'trudnosci' ? [...TRUDNOSCI] : kto === 'oba' ? ['rozsadny', 'losowy'] : [kto];
const zadania = gracze.flatMap((gracz) => Array.from({ length: n }, (_, i) => (trudnosci
  ? { seed: `rozsadny${i}`, gracz: 'rozsadny' as const, sezony: 20, trudnosc: gracz as Trudnosc }
  : { seed: `${gracz}${i}`, gracz: gracz as ZadanieProby['gracz'], sezony: 20 })));
const w = await rownolegle<ZadanieProby, WynikProby>(new URL('./proby.ts', import.meta.url), zadania);
gracze.forEach((g, i) => {
  const moje = w.slice(i * n, (i + 1) * n);
  const doszli = moje.filter((x) => x.ekstraklasa !== null).map((x) => x.ekstraklasa!).sort((a, b) => a - b);
  const ile = (f: (x: WynikProby) => boolean) => moje.filter(f).length;
  console.log(`${g}: Ekstraklasa w 20 sezonów ${doszli.length}/${n}, w tym w 10-20: ${doszli.filter((x) => x >= 10).length}, szybciej niż w 10: ${doszli.filter((x) => x < 10).length}`);
  console.log(`  sezony: ${doszli.join(' ')}`);
  console.log(`  bankructwa ${ile((x) => x.koniec === 'bankructwo')}, rozwiązania ${ile((x) => x.koniec === 'rozwiazanie')}, zwolnienia ${moje.reduce((a, x) => a + x.zwolnienia, 0)}, spadki ${moje.reduce((a, x) => a + x.spadki, 0)}`);
  const naj = [1, 2, 3, 4, 5, 6, 7, 8].map((p) => `${p}:${ile((x) => x.naj === p)}`).join(' ');
  console.log(`  najwyższy poziom: ${naj}`);
  const srP = [0, 3, 7, 11, 15].map((j) => { const q = moje.map((x) => x.przewaga[j]).filter((x) => x !== undefined); return `${j + 1}: ${(q.reduce((a, b) => a + b, 0) / Math.max(1, q.length)).toFixed(1)}`; });
  console.log(`  przewaga siły po sezonie ${srP.join('  ')}`);
  for (const x of moje.slice(0, 6)) console.log('   ', x.slad);
});
console.log(`${((performance.now() - t) / 1000).toFixed(0)} s`);

/** Wypisuje wygenerowany świat: node scripts/ligi.ts [seed] */
import { LIGI } from '../src/config/ligi.ts';
import { generujSwiat, silaKadry } from '../src/sim/model/generator.ts';
import { zawodnicyKlubu } from '../src/sim/model/zawodnik.ts';
import { POZIOMY } from '../src/sim/model/typy.ts';
import { nowyRng, skrot } from '../src/sim/rng/rng.ts';

const s = generujSwiat(nowyRng(skrot(process.argv[2] ?? 'demo', 'generator')));
for (const p of POZIOMY) {
  console.log(`\n${LIGI[p].nazwa} (średnia ${LIGI[p].sila})`);
  for (const k of s.kluby.filter((x) => x.poziom === p)) {
    const z = zawodnicyKlubu(s, k.kadra);
    console.log(`  ${`${k.nazwa} ${k.miejscowosc}`.padEnd(32)} siła ${silaKadry(z).toFixed(1)}  kadra ${z.length}  bramkarze ${z.filter((x) => x.pozycja === 'BR').length}`);
  }
}

/** Skuteczność karnych i wolnych: bez wyboru, na ślepo i przy znanych nawykach rywala: `node scripts/balans-rzutow.ts [meczów]`. */
import { isMainThread } from 'node:worker_threads';
import { krokMeczu, nowyMecz, rzutPrzedNami } from '../src/sim/match/silnik.ts';
import { kodObrony, kodStrzalu, nawyk, ulubiona } from '../src/sim/match/rzuty.ts';
import { losInt, nowyRng } from '../src/sim/rng/rng.ts';
import type { DecyzjaMeczu, MiejsceRzutu } from '../src/sim/model/typy.ts';
import { klubTestowy, strona } from '../tests/pomoc/druzyny.ts';
import { obslugujZadania, rownolegle } from './rownolegle.ts';

type Sposob = 'bez' | 'slepo' | 'czyta';
interface Zadanie { sposob: Sposob; od: number; n: number }
interface Wynik { karny: [number, number]; obrona: [number, number]; wolny: [number, number]; wolnych: number; punkty: number; awans: number; serie: number }

const najrzadsza = (id: number): MiejsceRzutu => { const n = nawyk(id, 'bramkarz'); return n.indexOf(Math.min(...n)) as MiejsceRzutu; };
function policz({ sposob, od, n }: Zadanie): Wynik {
  const w: Wynik = { karny: [0, 0], obrona: [0, 0], wolny: [0, 0], wolnych: 0, punkty: 0, awans: 0, serie: 0 };
  for (let i = od; i < od + n; i++) {
    const r = nowyRng(i + 17);
    const st = nowyMecz(i * 7 + 1, 8, { ...strona(klubTestowy(i, 40, 8, {}, 1)), momenty: true }, strona(klubTestowy(i + 90_000, 40, 8, {}, 2)), true);
    const decyzje: DecyzjaMeczu[] = [];
    while (!st.koniec) {
      const x = rzutPrzedNami(st);
      if (x && sposob !== 'bez') {
        const kod = x.typ === 'obrona' ? kodObrony(sposob === 'slepo' ? losInt(r, 0, 2) as MiejsceRzutu : ulubiona(x.strzelec, 'strzelec'))
          : sposob === 'slepo' ? losInt(r, 1, 9) : kodStrzalu(najrzadsza(x.bramkarz ?? 0), 2);
        decyzje.push({ faza: st.faza, rzut: kod });
      }
      const seria = st.seria !== null;
      const o = krokMeczu(st, decyzje.slice(-1));
      if (x?.typ === 'wolny') w.wolnych++;
      if (x && o && (x.typ !== 'wolny' || o.strzelec !== undefined)) { w[x.typ][0] += o.wynik === 'gol' ? 1 : 0; w[x.typ][1]++; }
      if (!seria && st.seria) w.serie++;
    }
    const [a, b] = [st.druzyny[0].staty.gole, st.druzyny[1].staty.gole];
    w.punkty += a > b ? 1 : a === b ? 0.5 : 0;
    if (st.seria && st.seria.gole[0] > st.seria.gole[1]) w.awans++;
  }
  return w;
}
obslugujZadania(import.meta.url, policz);

if (isMainThread) {
  const n = Number(process.argv[2] ?? 24_000);
  const czesci = 8;
  const sposoby: Sposob[] = ['bez', 'slepo', 'czyta'];
  const w = await rownolegle<Zadanie, Wynik>(new URL(import.meta.url), sposoby.flatMap((sposob) => Array.from({ length: czesci }, (_, c) => ({ sposob, od: (c * n) / czesci, n: n / czesci }))));
  sposoby.forEach((x, i) => {
    const t = w.slice(i * czesci, (i + 1) * czesci);
    const suma = (f: (q: Wynik) => number) => t.reduce((a, q) => a + f(q), 0);
    const proc = (k: 'karny' | 'obrona' | 'wolny') => `${(100 * suma((q) => q[k][0]) / suma((q) => q[k][1])).toFixed(1)}% z ${suma((q) => q[k][1])}`;
    console.log(`${x.padEnd(6)} nasze karne ${proc('karny')}  ich karne ${proc('obrona')}  wolne ${proc('wolny')} (${(suma((q) => q.wolnych) / n).toFixed(2)} na mecz)  punkty ${(100 * suma((q) => q.punkty) / n).toFixed(2)}%  serie wygrane ${(100 * suma((q) => q.awans) / suma((q) => q.serie)).toFixed(1)}%`);
  });
}

/** Decyzje na boisku: ile ich jest i ile dają trzem różnym graczom: `node scripts/balans-akcji.ts [meczów] [osobno]`. */
import { isMainThread } from 'node:worker_threads';
import { akcjaPrzedNami, krokMeczu, nowyMecz } from '../src/sim/match/silnik.ts';
import { rozegrajAkcje } from '../src/sim/match/akcje.ts';
import { nowyRng } from '../src/sim/rng/rng.ts';
import type { Akcja, DecyzjaMeczu, Poziom, RuchAkcji } from '../src/sim/model/typy.ts';
import { klubTestowy, strona } from '../tests/pomoc/druzyny.ts';
import { obslugujZadania, rownolegle } from './rownolegle.ts';
import { ILE_RUCHOW, wybierzRuch, type StylAkcji } from './style-akcji.ts';

interface Zadanie { styl: StylAkcji; co: 'oba' | 'atak' | 'obrona'; od: number; n: number }
interface Wynik { mecze: number; atak: number; obrona: number; golA: number; golO: number; pA: number; pO: number; bilans: number; punkty: number; goli: number; ruchy: Record<string, number>; wyniki: Record<string, number> }

function policz({ styl, co, od, n }: Zadanie): Wynik {
  const w: Wynik = { mecze: n, atak: 0, obrona: 0, golA: 0, golO: 0, pA: 0, pO: 0, bilans: 0, punkty: 0, goli: 0, ruchy: {}, wyniki: {} };
  for (let i = od; i < od + n; i++) {
    const r = nowyRng(i + 31);
    const poziom = (8 - (i % 8)) as Poziom;
    const sila = 40 + (8 - poziom) * 6;
    const st = nowyMecz(i * 7 + 1, poziom, { ...strona(klubTestowy(i, sila, poziom, {}, 1)), momenty: true }, strona(klubTestowy(i + 90_000, sila, poziom, {}, 2)));
    while (!st.koniec) {
      const a: Akcja | null = akcjaPrzedNami(st, [], 0);
      const dec: DecyzjaMeczu[] = [];
      if (a) {
        w[a.strona]++;
        w[a.strona === 'atak' ? 'pA' : 'pO'] += a.p;
        if (styl !== 'bez' && (co === 'oba' || co === a.strona)) {
          const ruchy: RuchAkcji[] = [];
          for (let nr = 0; nr < ILE_RUCHOW; nr++) {
            const p = rozegrajAkcje(a, ruchy);
            const x = p.wyniki.at(-1);
            if (x && x.stan !== 'dalej') break;
            const q = wybierzRuch(styl, a, p.uklady.at(-1)!, nr, r);
            const klucz = q.typ + (q.typ === 'strzal' ? ':' + q.uderzenie : '');
            w.ruchy[klucz] = (w.ruchy[klucz] ?? 0) + 1;
            ruchy.push(q);
          }
          dec.push({ faza: st.faza, akcja: ruchy });
        }
      }
      const o = krokMeczu(st, dec);
      if (a && o) {
        if (o.wynik === 'gol' || (o.wynik === 'faul' && st.nastepna.typ === 'karny')) w[a.strona === 'atak' ? 'golA' : 'golO'] += o.wynik === 'gol' ? 1 : 0.75;
        const k = `${a.strona} ${o.wynik}`;
        w.wyniki[k] = (w.wyniki[k] ?? 0) + 1;
      }
    }
    const [x, y] = [st.druzyny[0].staty.gole, st.druzyny[1].staty.gole];
    w.bilans += x - y;
    w.goli += x + y;
    w.punkty += x > y ? 3 : x === y ? 1 : 0;
  }
  return w;
}
obslugujZadania(import.meta.url, policz);

if (isMainThread) {
  const n = Number(process.argv[2] ?? 8000);
  const czesci = 8;
  const pelny = process.argv[3] === 'osobno';
  const plan = (['bez', 'slepo', 'zwykly', 'mistrz'] as const).flatMap((styl) => (pelny && styl !== 'bez' ? (['atak', 'obrona'] as const) : (['oba'] as const)).map((co) => [styl, co] as const));
  const w = await rownolegle<Zadanie, Wynik>(new URL(import.meta.url), plan.flatMap(([styl, co]) => Array.from({ length: czesci }, (_, c) => ({ styl, co, od: (c * n) / czesci, n: n / czesci }))));
  plan.forEach(([styl, co], i) => {
    const t = w.slice(i * czesci, (i + 1) * czesci);
    const s = (f: (q: Wynik) => number) => t.reduce((a, q) => a + f(q), 0);
    const m = s((q) => q.mecze);
    const zlicz = (k: 'ruchy' | 'wyniki') => { const o: Record<string, number> = {}; for (const q of t) for (const [a, b] of Object.entries(q[k])) o[a] = (o[a] ?? 0) + b; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a} ${(b / m).toFixed(2)}`).join(', '); };
    console.log(`${styl.padEnd(6)} ${co.padEnd(6)} akcji ${(s((q) => q.atak) / m).toFixed(2)}+${(s((q) => q.obrona) / m).toFixed(2)}  gol w ataku ${(100 * s((q) => q.golA) / s((q) => q.atak)).toFixed(1)}% (silnik ${(100 * s((q) => q.pA) / s((q) => q.atak)).toFixed(1)}), stracony ${(100 * s((q) => q.golO) / s((q) => q.obrona)).toFixed(1)}% (${(100 * s((q) => q.pO) / s((q) => q.obrona)).toFixed(1)})  bilans ${(s((q) => q.bilans) / m).toFixed(3)}  pkt ${(s((q) => q.punkty) / m).toFixed(3)}  goli ${(s((q) => q.goli) / m).toFixed(2)}`);
    if (co === 'oba') console.log(`   ${zlicz('ruchy')}\n   ${zlicz('wyniki')}`);
  });
}

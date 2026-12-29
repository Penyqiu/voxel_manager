/** Ile daje dobór piątki i stylu w turnieju w hali: `node scripts/balans-hali.ts [turniejów]`. */
import { STYLE_HALI, type StanGry } from '../src/sim/model/typy.ts';
import { najlepszaPiatka, przewagaStylu } from '../src/sim/match/hala.ts';
import { meczHali, naParkiet, naszaHala, naszMeczHali, zapiszNaHale, znamyStyl } from '../src/sim/season/hala.ts';
import { HALA } from '../src/config/okolica.ts';
import { nowyRng, potasuj, wybierz } from '../src/sim/rng/rng.ts';
import { testowaGra } from './automat.ts';

const n = Number(process.argv[2] ?? 400);
const jak: Record<string, (s: StanGry, r: ReturnType<typeof nowyRng>) => [number[], (typeof STYLE_HALI)[number]]> = {
  'losowo': (s, r) => [potasuj(r, naParkiet(s)).slice(0, 5).map((z) => z.id), wybierz(r, STYLE_HALI)],
  'najlepsza piątka, styl losowy': (s, r) => [najlepszaPiatka(naParkiet(s)), wybierz(r, STYLE_HALI)],
  'najlepsza piątka i dobry styl': (s) => {
    const [t, m] = [naszaHala(s)!, naszMeczHali(s)!];
    const on = m.a === s.klubGracza ? m.b : m.a;
    return [najlepszaPiatka(naParkiet(s)), znamyStyl(t, on) ? STYLE_HALI.find((y) => przewagaStylu(y, t.style[on]!) > 0)! : 'klepka'];
  },
};
const swiaty = Array.from({ length: 12 }, (_, i) => testowaGra(`hala${i}`));
for (const [nazwa, wybor] of Object.entries(jak)) {
  const miejsca = [0, 0, 0, 0];
  let [gole, stracone, mecze, zagran, urazy, kondycja, karne] = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const s = structuredClone(swiaty[i % swiaty.length]!);
    s.sezon.tydzien = HALA.tydzien;
    s.sezon.rok += Math.floor(i / swiaty.length);
    const r = nowyRng(i);
    zapiszNaHale(s);
    while (naszMeczHali(s)) { const [p, st] = wybor(s, r); const b = meczHali(s, p, st); if (b) throw new Error(b); zagran += s.hala!.ostatni!.zagrania.length; }
    miejsca[s.hala!.osiagniete]!++;
    for (const m of s.hala!.mecze) if (m.a === s.klubGracza || m.b === s.klubGracza) { const ja = m.a === s.klubGracza ? 0 : 1; gole += m.wynik![ja]!; stracone += m.wynik![1 - ja]!; mecze++; if (m.karne) karne++; }
    const k = s.kluby[s.klubGracza - 1]!.kadra.map((id) => s.zawodnicy[id]!);
    urazy += k.filter((z) => z.kontuzja > 0).length;
    kondycja += Math.min(...k.map((z) => z.kondycja));
  }
  const pr = (x: number) => `${((100 * x) / n).toFixed(1)}%`;
  console.log(`${nazwa}: grupa ${pr(miejsca[0]!)}, półfinał ${pr(miejsca[1]!)}, finał ${pr(miejsca[2]!)}, zwycięstwo ${pr(miejsca[3]!)}; gole ${(gole / mecze).toFixed(1)}:${(stracone / mecze).toFixed(1)}, zagrań ${(zagran / mecze).toFixed(0)}, karne w ${((100 * karne) / mecze).toFixed(0)}% meczów, urazów na turniej ${(urazy / n).toFixed(2)}, najniższa kondycja ${(kondycja / n).toFixed(0)}`);
}

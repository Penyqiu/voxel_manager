/** Pomiar stołu, rozmów przy ławce i diagnoz: node scripts/balans-zarzadu.ts [mecze] */
import { STOL } from '../src/config/zarzad.ts';
import { diagnozy, przegrany } from '../src/sim/club/analiza.ts';
import { powodBezStolu, rozmowca, ruchPrzyStole, stolZ } from '../src/sim/club/stol.ts';
import { nowyMecz, rozegrajMecz, wynikMeczu } from '../src/sim/match/silnik.ts';
import { RUCHY, SEDZIOWIE_ID, type DecyzjaMeczu, type RozmowaLawki, type RuchPrzyStole, type StanGry, type Zawodnik } from '../src/sim/model/typy.ts';
import { klubTestowy, strona } from '../tests/pomoc/druzyny.ts';
import { kariera, rozsadny, testowaGra } from './automat.ts';

const ile = Number(process.argv[2] ?? 4000);
const srednia = (t: number[]) => t.reduce((a, b) => a + b, 0) / t.length;

const [a, b] = [klubTestowy(1, 45), klubTestowy(2, 45, 8, {}, 2)];
console.log(`Ławka, punkty w % (${ile} meczów równych drużyn)`);
for (const co of [null, 'protest', 'spokoj', 'prowokacja'] as (RozmowaLawki | null)[]) {
  let [pkt, wyrzucen] = [0, 0];
  for (let i = 0; i < ile; i++) {
    const decyzje: DecyzjaMeczu[] = co ? [10, 60, 100].map((faza) => ({ faza, lawka: co })) : [];
    const st = rozegrajMecz(nowyMecz(i, 8, { ...strona(a, true), momenty: true }, strona(b), false, { sedzia: SEDZIOWIE_ID[i % SEDZIOWIE_ID.length]!, murawa: 'sucha' }), decyzje);
    const [x, y] = wynikMeczu(st);
    pkt += x > y ? 1 : x === y ? 0.5 : 0;
    if (st.lawka!.wyrzucony) wyrzucen++;
  }
  console.log(`  ${(co ?? 'bez rozmów').padEnd(12)} ${((100 * pkt) / ile).toFixed(1)}  trybuny ${((100 * wyrzucen) / ile).toFixed(1)}%`);
}

const stoly: [string, (s: StanGry, z: Zawodnik, n: number) => RuchPrzyStole | 'wstan'][] = [
  ['losowo', (_, z, n) => RUCHY[(z.id * 7 + n * 5) % 3]!],
  ['zawsze blef', () => 'blef'],
  ['czyta rozmówcę', (s, z, n) => (stolZ(s, z.id).cierpliwosc < 2 || n > 2 ? 'wstan' : [...RUCHY].sort((x, y) => STOL.szansa[rozmowca(s, z).typ][y] - STOL.szansa[rozmowca(s, z).typ][x])[n % 2]!)],
];
for (const [nazwa, ruch] of stoly) {
  const ceny: number[] = [];
  for (let i = 0; i < 25; i++) {
    const s = testowaGra(`stol-${i}`);
    for (const z of s.lista.map((id) => s.zawodnicy[id]!)) {
      if (powodBezStolu(s, z)) continue;
      for (let n = 0; !powodBezStolu(s, z); n++) ruchPrzyStole(s, z.id, ruch(s, z, n));
      ceny.push(stolZ(s, z.id).mnoznik);
    }
  }
  console.log(`Stół, ${nazwa}: średnia cena ${(100 * srednia(ceny)).toFixed(1)}%, zerwane ${((100 * ceny.filter((x) => x > 1).length) / ceny.length).toFixed(0)}% (${ceny.length} rozmów)`);
}

const licz = new Map<string, number>();
let [porazki, przewaga] = [0, 0];
for (const seed of ['a', 'b', 'c']) kariera({ seed: `diagnozy-${seed}`, gracz: rozsadny, sezony: 6, poTygodniu: (s) => {
  const r = przegrany(s);
  if (!r) return;
  const d = diagnozy(r, r.dom === s.klubGracza ? 0 : 1);
  porazki++;
  if (d[0]!.ile - d[1]!.ile > 0.25) przewaga++;
  licz.set(d[0]!.co, (licz.get(d[0]!.co) ?? 0) + 1);
} });
console.log(`Diagnozy z ${porazki} porażek: ${[...licz].map(([k, n]) => `${k} ${Math.round((100 * n) / porazki)}%`).join(', ')}. Jednoznaczne: ${Math.round((100 * przewaga) / porazki)}%`);

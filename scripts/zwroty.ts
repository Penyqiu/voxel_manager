/** Czy zawodnik patrzy tam, dokąd kopie: kąt między twarzą a lotem piłki w chwili zagrania. `node scripts/zwroty.ts [mecze]`. */
import { klatkiFazy, interpoluj, LUDZI, nowaOs, type AkcjaOsi } from '../src/sim/match/os.ts';
import { nowyMecz, krokMeczu } from '../src/sim/match/silnik.ts';
import { Postacie, trwajacaAkcja, type Wyglad } from '../src/view3d/postacie.ts';
import { klubTestowy, strona } from '../tests/pomoc/druzyny.ts';

const mecze = Number(process.argv[2] ?? 3);
const wyglad: Wyglad = { barwy: { koszulka: '#ffffff', dodatek: '#000000', spodenki: '#000000', wzor: 'gladkie' }, twarz: { skora: 0, wlosy: 0, fryzura: 'jez', zarost: 'brak', okulary: false, zmarszczki: false, piegi: false }, bramkarz: false };
const katy: Record<string, number[]> = {};
const przod: number[] = [];
let [tylem, biegiem, zdalnie] = [0, 0, 0];
const roznica = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 180 / Math.PI;
for (let seed = 1; seed <= mecze; seed++) {
  const st = nowyMecz(seed, 5, strona(klubTestowy(1, 60), true), strona(klubTestowy(2, 60, 8, {}, 2)));
  const os = nowaOs(seed);
  const P = new Postacie(Array.from({ length: LUDZI }, () => wyglad), false);
  const l = new Float32Array(LUDZI * 2);
  while (!st.koniec) {
    const od = st.zdarzenia.length;
    const opis = krokMeczu(st);
    if (!opis) continue;
    const f = klatkiFazy(os, st, opis, st.zdarzenia.slice(od));
    const bylo = new Set<AkcjaOsi>();
    const stare = new Float32Array(LUDZI * 2);
    for (let t = 0; t <= f.dlugosc; t += 1 / 60) {
      stare.set(l);
      const p = interpoluj(f, t, l);
      for (let i = 0; i < LUDZI; i++) P.ustaw(i, l[i * 2]!, l[i * 2 + 1]!, 1 / 60, trwajacaAkcja(f, t, i), t, p[0], p[2]);
      for (let i = 0; i < LUDZI; i++) {
        const [dx, dz] = [l[i * 2]! - stare[i * 2]!, l[i * 2 + 1]! - stare[i * 2 + 1]!];
        if (t > 0 && Math.hypot(dx, dz) * 60 > 5) { biegiem++; if (roznica(P.usta(i)[2], Math.atan2(dx, dz)) > 100) tylem++; }
      }
      for (const a of f.akcje) if (['podanie', 'strzal', 'glowka', 'wolej', 'wybicie', 'aut'].includes(a.typ) && t >= a.t && !bylo.has(a)) {
        bylo.add(a);
        const dalej = interpoluj(f, a.t + 0.25, new Float32Array(LUDZI * 2));
        const teraz = interpoluj(f, a.t, new Float32Array(LUDZI * 2));
        const [dx, dz] = [dalej[0] - teraz[0], dalej[2] - teraz[2]];
        if (Math.hypot(dx, dz) < 1) continue;
        (katy[a.typ] ??= []).push(roznica(P.usta(a.kto)[2], Math.atan2(dx, dz)));
        if (Math.hypot(teraz[0] - l[a.kto * 2]!, teraz[2] - l[a.kto * 2 + 1]!) > 2.2) zdalnie++;
        if (a.typ === 'podanie') przod.push(roznica(Math.atan2(teraz[0] - l[a.kto * 2]!, teraz[2] - l[a.kto * 2 + 1]!), Math.atan2(dx, dz)));
      }
    }
  }
}
const opis = (k: number[]) => { const s = [...k].sort((a, b) => a - b); return `${s.length} razy, mediana ${s[s.length >> 1]!.toFixed(0)}°, 95% poniżej ${s[Math.floor(s.length * 0.95)]!.toFixed(0)}°, bokiem lub tyłem (ponad 60°) ${(100 * s.filter((x) => x > 60).length / s.length).toFixed(1)}%, tyłem (ponad 120°) ${(100 * s.filter((x) => x > 120).length / s.length).toFixed(1)}%`; };
for (const [typ, k] of Object.entries(katy)) console.log(`${typ}: ${opis(k)}`);
console.log(`piłka względem podającego: ${opis(przod)}`);
console.log(`kopnięcia piłki dalszej niż 2,2 m: ${zdalnie}`);
console.log(`szybki bieg tyłem: ${(100 * tylem / biegiem).toFixed(2)}% czasu biegu`);

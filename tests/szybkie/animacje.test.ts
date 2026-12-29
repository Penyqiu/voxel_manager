import { expect, it } from 'vitest';
import { interpoluj, klatkiFazy, LUDZI, nowaOs } from '../../src/sim/match/os.ts';
import { krokMeczu, nowyMecz } from '../../src/sim/match/silnik.ts';
import type { Zagranie } from '../../src/sim/model/typy.ts';
import { PokazHali } from '../../src/state/pokazHali.ts';
import { Postacie, trwajacaAkcja, type Wyglad } from '../../src/view3d/postacie.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';

const w: Wyglad = { barwy: { koszulka: '#ffffff', dodatek: '#000000', spodenki: '#000000', wzor: 'gladkie' }, twarz: { skora: 0, wlosy: 0, fryzura: 'jez', zarost: 'brak', okulary: false, zmarszczki: false, piegi: false }, bramkarz: false };
const ludzie = (ilu: number) => new Postacie(Array.from({ length: ilu }, () => w), false);
const kat = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

it('kopiący patrzy tam, dokąd leci piłka, i ma ją przy nodze', () => {
  let [ile, bokiem, daleko] = [0, 0, 0];
  for (let i = 0; i < 2; i++) {
    const st = nowyMecz(i, 8, strona(klubTestowy(i, 41, 8, {}, 1), true), strona(klubTestowy(i + 500, 40, 8, {}, 2)));
    const os = nowaOs(i);
    const P = ludzie(LUDZI);
    const [l, reszta] = [new Float32Array(LUDZI * 2), new Float32Array(LUDZI * 2)];
    while (!st.koniec) {
      const od = st.zdarzenia.length;
      const opis = krokMeczu(st)!;
      const f = klatkiFazy(os, st, opis, st.zdarzenia.slice(od));
      const kopniecia = f.akcje.filter((a) => ['podanie', 'strzal', 'glowka', 'wolej', 'wybicie'].includes(a.typ));
      for (let t = 0; t <= f.dlugosc; t += 1 / 30) {
        const p = interpoluj(f, t, l);
        for (let k = 0; k < LUDZI; k++) P.ustaw(k, l[k * 2]!, l[k * 2 + 1]!, 1 / 30, trwajacaAkcja(f, t, k), t, p[0], p[2]);
        while (kopniecia[0] && t >= kopniecia[0].t) {
          const a = kopniecia.shift()!;
          const [q, r] = [interpoluj(f, a.t, reszta), interpoluj(f, a.t + 0.25, reszta)];
          if (Math.hypot(r[0] - q[0], r[2] - q[2]) < 1) continue;
          ile++;
          if (kat(P.usta(a.kto)[2], Math.atan2(r[0] - q[0], r[2] - q[2])) > Math.PI / 3) bokiem++;
          if (Math.hypot(q[0] - l[a.kto * 2]!, q[2] - l[a.kto * 2 + 1]!) > 2.2) daleko++;
        }
      }
    }
  }
  expect(ile).toBeGreaterThan(250);
  expect(bokiem / ile).toBeLessThan(0.02);
  expect(daleko / ile).toBeLessThan(0.03);
});

it('w hali też podaje się przodem', () => {
  const zagrania = Array.from({ length: 60 }, (_, s) => ({ typ: 'podanie', s, d: 0, kto: 1 + ((s * 3) % 4), do: 1 + (((s + 1) * 3) % 4) })) as Zagranie[];
  const pokaz = new PokazHali(zagrania, 5);
  const P = ludzie(10);
  let [ile, bokiem, nr] = [0, 0, -1];
  for (; !pokaz.koniec; pokaz.tik(1 / 60)) {
    const k = pokaz.klatka();
    for (let i = 0; i < 10; i++) P.ustaw(i, k.ludzie[i * 2]!, k.ludzie[i * 2 + 1]!, 1 / 60, k.akcje[i], k.t, k.pilka[0], k.pilka[2]);
    const a = k.akcje[zagrania[k.nr]!.kto];
    if (k.nr === nr || k.nr === 0 || !a?.ku || k.t < a.t + 0.05 || k.nr >= 58) continue;
    nr = k.nr;
    ile++;
    if (kat(P.usta(a.kto)[2], Math.atan2(a.ku[0] - k.ludzie[a.kto * 2]!, a.ku[1] - k.ludzie[a.kto * 2 + 1]!)) > Math.PI / 3) bokiem++;
  }
  expect(ile).toBeGreaterThan(50);
  expect(bokiem / ile).toBeLessThan(0.1);
});

import { beforeAll, describe, expect, it } from 'vitest';
import { rownolegle } from '../../scripts/rownolegle.ts';
import { LIGI } from '../../src/config/ligi.ts';
import { FORMACJA, NASTAWIENIE, PRESSING, TEMPO, type Ustawienie } from '../../src/config/mecz.ts';
import type { Taktyka } from '../../src/sim/model/typy.ts';
import { WSZYSTKIE_TAKTYKI, type Staty, type WynikSerii, type ZadanieSerii } from '../pomoc/seria.ts';

const seria = (z: ZadanieSerii[]) => rownolegle<ZadanieSerii, WynikSerii>(new URL('../pomoc/seria.ts', import.meta.url), z);

describe('balans meczu', () => {
  it('gole i przewaga siły mieszczą się w widełkach', async () => {
    const [rowni, dziesiec, ekstra] = await seria([
      { n: 3000, a: 40, b: 40 },
      { n: 3000, a: 45, b: 35 },
      { n: 3000, poziom: 1, a: LIGI[1].sila, b: LIGI[1].sila },
    ]);
    expect(rowni!.gole).toBeGreaterThan(3);
    expect(rowni!.gole).toBeLessThan(4.5);
    expect(ekstra!.gole).toBeGreaterThan(2.3);
    expect(ekstra!.gole).toBeLessThan(3.2);
    expect(dziesiec!.wygrane / 3000).toBeGreaterThan(0.65);
    expect(dziesiec!.wygrane / 3000).toBeLessThan(0.8);
    for (const w of [rowni!.a, ekstra!.a]) {
      expect(w.faule).toBeGreaterThan(8);
      expect(w.faule).toBeLessThan(14);
      expect(w.zolte).toBeGreaterThan(1);
      expect(w.zolte).toBeLessThan(3);
    }
    expect(1 / rowni!.kontuzje).toBeGreaterThan(3.6);
    expect(1 / rowni!.kontuzje).toBeLessThan(5.4);
  });

  it('żadne ustawienie nie wygrywa ponad 55% meczów przeciwko wszystkim innym', async () => {
    const w = await seria(WSZYSTKIE_TAKTYKI.map((t) => ({ n: 480, a: 40, b: 40, tA: t, tB: WSZYSTKIE_TAKTYKI.filter((x) => x !== t) })));
    for (const x of w) expect(x.wygrane / x.n).toBeLessThan(0.55);
  });
});

describe('ustawienia taktyki', () => {
  let baza: WynikSerii;
  const wyniki = new Map<string, WynikSerii>();
  const przypadki: [string, Partial<Taktyka>, (z: WynikSerii, b: WynikSerii) => [zysk: number, koszt: number]][] = [
    ['4-3-3', { formacja: '4-3-3' }, (z, b) => [z.a.strzaly - b.a.strzaly, z.b.strzaly - b.b.strzaly]],
    ['5-3-2', { formacja: '5-3-2' }, (z, b) => [b.b.strzaly - z.b.strzaly, b.a.strzaly - z.a.strzaly]],
    ['wysoki pressing', { pressing: 1 }, (z, b) => [skut(b.b) - skut(z.b), b.kondycja - z.kondycja]],
    ['niski pressing', { pressing: -1 }, (z, b) => [z.kondycja - b.kondycja, skut(z.b) - skut(b.b)]],
    ['szybkie tempo', { tempo: 1 }, (z, b) => [z.a.rozegrania + z.b.rozegrania - b.a.rozegrania - b.b.rozegrania, skut(b.a) - skut(z.a)]],
    ['wolne tempo', { tempo: -1 }, (z, b) => [skut(z.a) - skut(b.a), b.a.strzaly - z.a.strzaly]],
    ['ofensywa', { nastawienie: 1 }, (z, b) => [z.a.strzaly - b.a.strzaly, z.b.strzaly - b.b.strzaly]],
    ['wysoka linia', { linia: 1 }, (z, b) => [b.b.strzaly - z.b.strzaly, naStrzal(z.b) - naStrzal(b.b)]],
    ['głęboka linia', { linia: -1 }, (z, b) => [naStrzal(b.b) - naStrzal(z.b), z.b.strzaly - b.b.strzaly]],
    ['defensywa', { nastawienie: -1 }, (z, b) => [b.b.strzaly - z.b.strzaly, b.a.strzaly - z.a.strzaly]],
  ];
  const naStrzal = (s: Staty) => s.xg / s.strzaly;
  const skut = (s: Staty) => s.udaneRozegrania / s.rozegrania;

  beforeAll(async () => {
    const [b, ...w] = await seria([{}, ...przypadki.map((p) => p[1])].map((tA) => ({ n: 2500, a: 40, b: 40, tA })));
    baza = b!;
    przypadki.forEach((p, i) => wyniki.set(p[0], w[i]!));
  });

  it.each(przypadki)('%s poprawia jedną statystykę i pogarsza inną', (nazwa, _t, roznice) => {
    const [zysk, koszt] = roznice(wyniki.get(nazwa)!, baza);
    expect(zysk).toBeGreaterThan(0.004);
    expect(koszt).toBeGreaterThan(0.004);
  });

  it('pojedyncze ustawienie zmienia krok o najwyżej 4 punkty', () => {
    const t: Ustawienie[] = [FORMACJA, PRESSING, TEMPO, NASTAWIENIE].flatMap((x) => Object.values(x) as Ustawienie[]);
    for (const { czas: _c, zmeczenie: _z, ...kroki } of t) for (const x of Object.values(kroki)) expect(Math.abs(x)).toBeLessThanOrEqual(4);
  });
});

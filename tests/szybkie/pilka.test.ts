import { describe, expect, it } from 'vitest';
import { BRAMKARZ } from '../../src/config/bramkarz.ts';
import { BOISKO, OS } from '../../src/config/transmisja.ts';
import { interwencja, miejsceBramkarza } from '../../src/sim/match/bramkarz.ts';
import { interpoluj, klatkiFazy, LUDZI, nowaOs, type OsFazy } from '../../src/sim/match/os.ts';
import { droga, poDrodze, Swobodna, wysokoscLotu } from '../../src/sim/match/pilka.ts';
import { krokMeczu, nowyMecz } from '../../src/sim/match/silnik.ts';
import type { OpisFazy, StanMeczu, Taktyka, ZdarzenieMeczu } from '../../src/sim/model/typy.ts';
import { Postacie, trwajacaAkcja, type Wyglad } from '../../src/view3d/postacie.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';

const POL = BOISKO.dlugosc / 2;
const SLUPEK = BOISKO.bramka / 2;
const mecz = (i: number, a: Partial<Taktyka> = {}): StanMeczu => nowyMecz(i, 8, strona(klubTestowy(i, 41, 8, a), true), strona(klubTestowy(i + 500, 40, 8, {}, 2), true));
function przejdz(ile: number, co: (f: OsFazy, opis: OpisFazy, z: ZdarzenieMeczu[]) => void): void {
  for (let i = 0; i < ile; i++) {
    const st = mecz(i);
    const os = nowaOs(i);
    while (!st.koniec) { const od = st.zdarzenia.length; const opis = krokMeczu(st)!; const z = st.zdarzenia.slice(od); co(klatkiFazy(os, st, opis, z), opis, z); }
  }
}

describe('lot piłki', () => {
  it('zaczyna i kończy w podanych punktach, a najszybszy jest tuż po kopnięciu', () => {
    expect(droga(0)).toBe(0);
    expect(droga(1)).toBeCloseTo(1);
    expect(droga(0.1)).toBeGreaterThan(1 - droga(0.9));
    for (const s of [0.1, 0.5, 0.9]) expect(droga(poDrodze(s))).toBeCloseTo(s);
    expect(wysokoscLotu(0.2, 2.7, 1.2, 0)).toBeCloseTo(0.2);
    expect(wysokoscLotu(0.2, 2.7, 1.2, 1.2)).toBeCloseTo(2.7);
    expect(wysokoscLotu(0.2, 0.2, 1.6, 0.8)).toBeGreaterThan(wysokoscLotu(0.2, 0.2, 0.8, 0.4) * 2);
  });

  it('niczyja piłka odbija się coraz niżej i w końcu staje', () => {
    const b = new Swobodna([0, 5, 0], [10, 0, 0]);
    const szczyty: number[] = [];
    let [poprzednia, rosla] = [5, false];
    for (let i = 0; i < 4000; i++) {
      b.krok(1 / 400);
      if (b.p[1] < poprzednia && rosla) szczyty.push(poprzednia);
      rosla = b.p[1] > poprzednia;
      poprzednia = b.p[1];
      expect(b.p[1]).toBeGreaterThanOrEqual(OS.pilka.promien);
    }
    expect(szczyty.length).toBeGreaterThan(2);
    for (let i = 1; i < szczyty.length; i++) expect(szczyty[i]!).toBeLessThan(szczyty[i - 1]!);
    expect(Math.hypot(...b.v)).toBeLessThan(0.1);
  });

  it('siatka zatrzymuje piłkę w bramce, a pudło ląduje za nią', () => {
    const gol = new Swobodna([POL - 1, 1, 1], [30, 2, 8]);
    const pudlo = new Swobodna([POL - 1, 3.5, 1], [20, 1, 0]);
    for (let i = 0; i < 1200; i++) { gol.krok(1 / 400); pudlo.krok(1 / 400); }
    expect(gol.p[0]).toBeGreaterThan(POL);
    expect(gol.p[0]).toBeLessThanOrEqual(POL + OS.pilka.siatka.glebokosc);
    expect(Math.abs(gol.p[2])).toBeLessThan(SLUPEK);
    expect(pudlo.p[0]).toBeGreaterThan(POL + OS.pilka.siatka.glebokosc);
  });

  it('w meczu tor jest ciągły, nie schodzi pod murawę i tylko gol wpada w światło bramki', () => {
    let [goli, slupkow] = [0, 0];
    przejdz(25, (f, opis, z) => {
      const strzal = f.akcje.find((a) => ['strzal', 'glowka', 'wolej'].includes(a.typ));
      if (opis.wynik === 'gol') goli++;
      if (opis.slupek) { slupkow++; expect(z.some((x) => x.typ === 'pudlo' && x.slupek === opis.slupek)).toBe(true); }
      let wpadla = false;
      const l = new Float32Array(LUDZI * 2);
      let p = interpoluj(f, 0, l);
      for (let t = 1 / 60; t <= f.dlugosc; t += 1 / 60) {
        const q = interpoluj(f, t, l);
        if (Math.hypot(q[0] - p[0], q[2] - p[2]) > 60 / 60) throw new Error(`skok piłki ${q.join()} po ${p.join()}`);
        expect(q[1]).toBeGreaterThan(0.19);
        if (strzal && t > strzal.t && Math.abs(p[0]) <= POL && Math.abs(q[0]) > POL && Math.abs(q[2]) < SLUPEK && q[1] < BOISKO.wysokoscBramki) wpadla = true;
        p = q;
      }
      expect(wpadla, `${opis.wynik} ${opis.typ}`).toBe(opis.wynik === 'gol');
    });
    expect(goli).toBeGreaterThan(50);
    expect(slupkow).toBeGreaterThan(10);
  });
});

describe('bramkarz', () => {
  it('stoi na linii między piłką a bramką, a daleko od gry wychodzi wyżej', () => {
    const [blisko, daleko] = [miejsceBramkarza(-35, 10), miejsceBramkarza(40, 0)];
    expect(blisko[0]).toBeGreaterThan(-POL + 1);
    expect(blisko[0]).toBeLessThan(-POL + 4);
    expect(blisko[1]).toBeGreaterThan(0.3);
    expect(daleko[0]).toBeGreaterThan(blisko[0] + 5);
    expect(miejsceBramkarza(-35, 0, true)[0]).toBeGreaterThan(miejsceBramkarza(-35, 0)[0] + 1);
  });

  it('do bliskiej piłki się nie rzuca, a w rzucie mieści się w zasięgu ramion', () => {
    expect(interwencja([50, 0], [50, 1, 0.4], [30, 0]).lapie).toBe(true);
    for (const z of [-3, -1.8, 1.8, 3]) for (const y of [0.4, 1.4, 2.2]) {
      const i = interwencja([50, 0], [50, y, z], [30, 0]);
      expect(i.lapie).toBe(false);
      expect(Math.hypot(i.x - 50, i.z - z)).toBeLessThanOrEqual(BRAMKARZ.rzut.zasieg);
      expect(interwencja([50, 0], [50, y, z], [30, 0], 0.9).lapie).toBe(false);
    }
  });

  it('przy obronie ręce spotykają piłkę', () => {
    const w: Wyglad = { barwy: { koszulka: '#ffffff', dodatek: '#000000', spodenki: '#000000', wzor: 'gladkie' }, twarz: { skora: 0, wlosy: 0, fryzura: 'jez', zarost: 'brak', okulary: false, zmarszczki: false, piegi: false }, bramkarz: true };
    const P = new Postacie(Array.from({ length: LUDZI }, () => w), false);
    const odl: number[] = [];
    przejdz(15, (f, opis) => {
      const a = f.akcje.find((x) => x.typ === 'interwencja' && x.wys !== undefined);
      if (opis.wynik !== 'obrona' || !a) return;
      P.zapomnij();
      const l = new Float32Array(LUDZI * 2);
      for (let t = Math.max(0, a.t - 1); t < a.t + 1 / 120; t += 1 / 60) {
        const p = interpoluj(f, t, l);
        P.ustaw(a.kto, l[a.kto * 2]!, l[a.kto * 2 + 1]!, 1 / 60, trwajacaAkcja(f, t, a.kto), t, p[0], p[2]);
        if (t > a.t - 1 / 120) { const [x, y, z] = P.dlonie(a.kto); odl.push(Math.hypot(x - p[0], y - p[1], z - p[2])); }
      }
    });
    odl.sort((x, y) => x - y);
    expect(odl.length).toBeGreaterThan(50);
    // Ludzie są powiększeni 1,6 raza, więc dłoń z piłką zajmuje prawie metr.
    expect(odl[odl.length >> 1]!).toBeLessThan(0.8);
    expect(odl[Math.floor(odl.length * 0.9)]!).toBeLessThan(1.5);
  });
});

describe('linia obrony', () => {
  const gra = (linia: -1 | 0 | 1, zmiana: number) => {
    const w = { spalone: 0, strzaly: 0, xg: 0 };
    for (let i = 0; i < 400; i++) {
      const [a, b] = [klubTestowy(i, 40, 8, { linia }), klubTestowy(i + 5000, 40, 8, {}, 2)];
      for (const z of Object.values(b.zawodnicy)) if (z.pozycja === 'NA') z.cechy.szybkosc += zmiana;
      const st = nowyMecz(i, 8, strona(a, true), strona(b, true));
      while (!st.koniec) krokMeczu(st);
      const s = st.druzyny[1].staty;
      w.spalone += s.spalone!; w.strzaly += s.strzaly; w.xg += s.xg;
    }
    return w;
  };
  it('wysoka łapie na spalonych i ogranicza strzały, ale szybki napastnik za nią ucieka', () => {
    const [gleboka, wysoka, wysokaSzybcy, glebokaSzybcy] = [gra(-1, 0), gra(1, 0), gra(1, 25), gra(-1, 25)];
    expect(wysoka.spalone).toBeGreaterThan(gleboka.spalone * 2.5);
    expect(wysoka.strzaly).toBeLessThan(gleboka.strzaly);
    expect(wysoka.xg / wysoka.strzaly).toBeGreaterThan(gleboka.xg / gleboka.strzaly);
    expect(wysokaSzybcy.xg / glebokaSzybcy.xg).toBeGreaterThan(wysoka.xg / gleboka.xg);
  });
});

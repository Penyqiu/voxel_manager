import { describe, expect, it } from 'vitest';
import { RZUTY } from '../../src/config/rzuty.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { krokMeczu, nowyMecz, rozegrajMecz, rzutPrzedNami } from '../../src/sim/match/silnik.ts';
import { kodObrony, kodStrzalu, nawyk, premiaSposobu, rozegrajRzut, ulubiona, zmianaSzansy } from '../../src/sim/match/rzuty.ts';
import type { DecyzjaMeczu, MiejsceRzutu, SposobRzutu } from '../../src/sim/model/typy.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';

const TRZY = [0, 1, 2] as const;
const pucharowy = (i: number, momenty = true) => nowyMecz(i, 8, { ...strona(klubTestowy(i, 40, 8, {}, 1)), ...(momenty && { momenty: true }) }, strona(klubTestowy(i + 5000, 40, 8, {}, 2)), true);

describe('karne z wyborem', () => {
  it('na ślepo dają dokładnie tę samą szansę, a dobre czytanie najwyżej kilka punktów', () => {
    const zawodnik = pucharowy(1).druzyny[0].zawodnicy[9]!;
    for (let id = 1; id < 60; id++) {
      const q: readonly number[] = nawyk(id, 'bramkarz');
      expect(q.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      expect(q[ulubiona(id, 'bramkarz')]).toBe(0.5);
      const ev = (m: MiejsceRzutu, s: SposobRzutu) => premiaSposobu(zawodnik, s) + TRZY.reduce<number>((a, k) => a + q[k]! * zmianaSzansy(k === m, RZUTY.stawka[s]), 0);
      const wszystkie = TRZY.flatMap((m) => TRZY.map((s) => ev(m, s)));
      expect(wszystkie.reduce((a, b) => a + b)).toBeCloseTo(0, 10);
      expect(Math.max(...wszystkie)).toBeLessThanOrEqual(0.06);
      const obrona = TRZY.map((k) => TRZY.reduce<number>((a, m) => a + q[m]! * zmianaSzansy(k === m, RZUTY.obrona), 0));
      expect(obrona.reduce((a, b) => a + b)).toBeCloseTo(0, 10);
      expect(Math.min(...obrona)).toBeGreaterThanOrEqual(-0.06);
    }
  });

  it('odrzuca kody spoza zakresu i trzyma szansę w granicach', () => {
    const st = pucharowy(2);
    const [z, b] = [st.druzyny[0].zawodnicy[9]!, st.druzyny[1].zawodnicy[0]!];
    for (const kod of [0, -1, 10, 1.5, NaN]) expect(rozegrajRzut(nowyRng(1), 0.75, kod, true, z, b, false)).toBeNull();
    expect(rozegrajRzut(nowyRng(1), 0.75, 4, false, z, b, false)).toBeNull();
    for (const p of [0.03, 0.4, 0.97]) for (let kod = 1; kod <= 9; kod++) {
      const w = rozegrajRzut(nowyRng(kod), p, kod, true, z, b, false)!;
      expect(w.p).toBeGreaterThan(0);
      expect(w.p).toBeLessThan(1);
      expect(kodStrzalu(w.rzut.miejsce, w.rzut.sposob)).toBe(kod);
    }
  });

  it('bez wyboru mecz jest taki sam jak dotąd, a te same wybory dają ten sam wynik', () => {
    let serie = 0;
    for (let i = 1; i < 60 && serie < 6; i++) {
      const zwykly = rozegrajMecz(pucharowy(i));
      const zera = rozegrajMecz(pucharowy(i), Array.from({ length: 400 }, (_, faza) => ({ faza, rzut: 0 })));
      expect(zera.zdarzenia).toEqual(zwykly.zdarzenia);
      if (!zwykly.seria) continue;
      serie++;
      const st = pucharowy(i);
      const decyzje: DecyzjaMeczu[] = [];
      while (!st.koniec) {
        const r = rzutPrzedNami(st);
        if (r) decyzje.push({ faza: st.faza, rzut: r.typ === 'obrona' ? kodObrony(2) : kodStrzalu(0, 2) });
        const opis = krokMeczu(st, decyzje);
        if (r && r.typ !== 'wolny' && opis) {
          expect(opis.rzut).toBeDefined();
          expect(opis.strzelec).toBe(r.strzelec);
          if (opis.wynik === 'obrona') expect(opis.rzut!.bramkarz).toBe(opis.rzut!.miejsce);
        }
      }
      expect(rozegrajMecz(pucharowy(i), decyzje).zdarzenia).toEqual(st.zdarzenia);
    }
    expect(serie).toBe(6);
  });
});

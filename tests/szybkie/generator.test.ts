import { describe, expect, it } from 'vitest';
import { LIGI } from '../../src/config/ligi.ts';
import { WAGI } from '../../src/config/zawodnicy.ts';
import { generujSwiat, silaKadry } from '../../src/sim/model/generator.ts';
import { silaZawodnika, zawodnicyKlubu } from '../../src/sim/model/zawodnik.ts';
import { POZIOMY } from '../../src/sim/model/typy.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';

describe('generator świata', () => {
  const swiat = generujSwiat(nowyRng(7));
  it('tworzy 8 lig po 10 różnych klubów', () => {
    expect(new Set(swiat.kluby.map((k) => `${k.nazwa} ${k.miejscowosc}`)).size).toBe(80);
    expect(new Set(swiat.kluby.map((k) => k.id)).size).toBe(80);
    for (const p of POZIOMY) expect(swiat.kluby.filter((k) => k.poziom === p)).toHaveLength(10);
  });
  it('każda kadra ma 18-22 osoby i co najmniej 2 bramkarzy', () => {
    for (const k of swiat.kluby) {
      const z = zawodnicyKlubu(swiat, k.kadra);
      expect(z.length).toBeGreaterThanOrEqual(18);
      expect(z.length).toBeLessThanOrEqual(22);
      expect(z.filter((x) => x.pozycja === 'BR').length).toBeGreaterThanOrEqual(2);
      for (const x of z) expect(x.potencjal).toBeGreaterThanOrEqual(silaZawodnika(x) - 0.1);
    }
  });
  it('średnia siła lig odpowiada założeniom', () => {
    for (const p of POZIOMY) {
      const s = swiat.kluby.filter((k) => k.poziom === p).map((k) => silaKadry(zawodnicyKlubu(swiat, k.kadra)));
      expect(Math.abs(s.reduce((a, b) => a + b) / 10 - LIGI[p].sila)).toBeLessThan(1);
    }
  });
  it('ten sam seed daje ten sam świat', () => expect(generujSwiat(nowyRng(7))).toEqual(swiat));
  it('wagi cech sumują się do 1', () => {
    for (const w of Object.values(WAGI)) expect(Object.values(w).reduce((a, b) => a + b)).toBeCloseTo(1);
  });
});

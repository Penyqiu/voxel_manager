import { describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';
import { los, losInt, noweStrumienie, nowyRng, skrot } from '../../src/sim/rng/rng.ts';
import { okraglaKwota, rata } from '../../src/sim/liczby.ts';

describe('losowość', () => {
  it('ten sam seed daje te same liczby', () => {
    const a = nowyRng(skrot('kiełbaska'));
    const b = nowyRng(skrot('kiełbaska'));
    expect(Array.from({ length: 50 }, () => los(a))).toEqual(Array.from({ length: 50 }, () => los(b)));
  });
  it('strumienie są niezależne', () => {
    const a = noweStrumienie('x');
    const b = noweStrumienie('x');
    for (let i = 0; i < 20; i++) los(a.zdarzenia);
    expect(los(a.transfery)).toBe(los(b.transfery));
  });
  it('rozkład jest równomierny', () => {
    const r = nowyRng(1);
    const k = Array<number>(6).fill(0);
    for (let i = 0; i < 60_000; i++) k[losInt(r, 0, 5)]!++;
    for (const x of k) expect(Math.abs(x - 10_000)).toBeLessThan(400);
  });
});

describe('kwoty', () => {
  it('raty sumują się dokładnie do kwoty', () => {
    for (const k of [6000, 3601, 7]) {
      let s = 0;
      for (let i = 0; i < 26; i++) s += rata(k, i, 26);
      expect(s).toBe(k);
    }
  });
  it('zaokrągla do ceny', () => expect(okraglaKwota(12_345)).toBe(12_000));
});

describe('granice modułów', () => {
  const lint = async (kod: string, filePath: string) => {
    const [w] = await new ESLint().lintText(kod, { filePath });
    return w!.messages.map((m) => m.ruleId);
  };
  it('import Reacta i Math.random w sim/ psują lint', async () => {
    expect(await lint("import React from 'react';\nexport default React;\n", 'src/sim/x.ts')).toContain('no-restricted-imports');
    expect(await lint("import { a } from '../ui/a.ts';\nexport default a;\n", 'src/sim/x.ts')).toContain('no-restricted-imports');
    expect(await lint('export const a = Math.random();\n', 'src/sim/x.ts')).toContain('no-restricted-properties');
    expect(await lint("import React from 'react';\nexport default React;\n", 'src/ui/x.ts')).toEqual([]);
  });
});

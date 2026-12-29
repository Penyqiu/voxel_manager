import { expect, it } from 'vitest';
import { ODSLONY } from '../../src/config/odslony.ts';
import { KOMENTARZ } from '../../src/content/komentarz.ts';
import { NOWE_FUNKCJE } from '../../src/content/odslony.ts';
import { cosUkryte, nowosc, tydzienOdslon, widac, widacEkran } from '../../src/sim/season/odslony.ts';
import { nowyMecz, rozegrajMecz } from '../../src/sim/match/silnik.ts';
import type { ZdarzenieMeczu } from '../../src/sim/model/typy.ts';
import { komentarze } from '../../src/state/komentarz.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';
import { gra } from '../pomoc/gra.ts';

it('w pierwszym sezonie ekrany odsłaniają się po kolei, a potem widać wszystko', () => {
  const s = gra('odslony');
  expect(s.odsloniete).toBe(false);
  expect(['klub', 'kadra', 'taktyka', 'trening', 'liga'].every((e) => widacEkran(s, e))).toBe(true);
  expect(Object.keys(ODSLONY).some((e) => widacEkran(s, e))).toBe(false);
  s.wiadomosci = [];
  for (let t = 0; t < 26; t++) {
    s.sezon.tydzien = t;
    tydzienOdslon(s);
    for (const [co, od] of Object.entries(ODSLONY)) {
      expect(widacEkran(s, co)).toBe(t >= od);
      expect(nowosc(s, co)).toBe(t === od);
    }
  }
  expect(s.wiadomosci.map((w) => w.tekst).sort()).toEqual(Object.values(NOWE_FUNKCJE).sort());
  expect(cosUkryte(s)).toBe(false);
  s.sezon.tydzien = 0;
  s.odsloniete = true;
  expect(widac(s, 'historia') && !cosUkryte(s) && !nowosc(s, 'transfery')).toBe(true);
  Object.assign(s, { odsloniete: false, archiwum: [{ rok: 1998, ligi: [] }] });
  expect(widac(s, 'historia')).toBe(true);
});

it('komentator nie powtarza zdania, dopóki ma inne', () => {
  const s = gra('komentarz');
  const kluby = [1, 2] as const;
  // Zdania bez nazwisk, żeby porównywać same szablony.
  const faul = (sekunda: number): ZdarzenieMeczu => ({ typ: 'faul', sekunda, druzyna: 0, wynik: [0, 0] }) as ZdarzenieMeczu;
  const n = KOMENTARZ.faul.length;
  const teksty = komentarze(s, kluby, Array.from({ length: n * 2 }, (_, i) => faul(i)));
  expect(new Set(teksty.slice(0, n)).size).toBe(n);
  expect(teksty.slice(n)).toEqual(teksty.slice(0, n));
  // Dochodzące zdarzenia nie zmieniają zdań, które już padły.
  expect(komentarze(s, kluby, Array.from({ length: 5 }, (_, i) => faul(i)))).toEqual(teksty.slice(0, 5));
  expect(teksty.concat(Object.values(KOMENTARZ).flat()).every((t) => !/\{(?!(z2?|d|w|k)\})/.test(t))).toBe(true);
  // W typowym meczu zdań starcza bez powtórki, a w najostrzejszym każde pada najwyżej dwa razy.
  const fauli: number[] = [];
  for (let i = 1; i <= 100; i++) fauli.push(rozegrajMecz(nowyMecz(i, 8, strona(klubTestowy(i, 40, 8), true), strona(klubTestowy(i + 900, 40, 8, {}, 2)), false)).zdarzenia.filter((z) => z.typ === 'faul').length);
  expect(fauli.reduce((a, b) => a + b, 0) / 100).toBeLessThan(n);
  expect(Math.max(...fauli)).toBeLessThanOrEqual(n * 2);
});

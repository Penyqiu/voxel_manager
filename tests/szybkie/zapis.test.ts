import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { BladZapisu, odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { rozsadny } from '../../scripts/automat.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import type { StanGry } from '../../src/sim/model/typy.ts';
import { gra, zakonczNaMiejscu } from '../pomoc/gra.ts';

const graj = (s: StanGry, ile: number) => {
  for (let i = 0; i < ile; i++) {
    rozsadny(s, nowyRng(i));
    const w = zastosujAkcje(s, { typ: 'rozegrajKolejke' });
    if (w.blad) throw new Error(w.blad);
    while (s.ekrany.length) zastosujAkcje(s, { typ: 'zamknijEkran' });
  }
};

describe('zapis', () => {
  it('po zapisie i odczycie stan jest identyczny, a gra toczy się tak samo', () => {
    const s = gra('zapis');
    graj(s, 8);
    const kopia = odczytaj(zapiszTekst(s));
    expect(kopia).toEqual(s);
    graj(s, 5);
    graj(kopia, 5);
    expect(zapiszTekst(kopia) === zapiszTekst(s)).toBe(true);
  });
  it('zapis przechodzi walidację w każdym tygodniu sezonu i na każdym ekranie przełomowym', () => {
    const s = gra('walidacja');
    for (let i = 0; i < 27; i++) { odczytaj(zapiszTekst(s)); graj(s, 1); }
    for (const m of [1, 10, 10]) { zakonczNaMiejscu(s, m); odczytaj(zapiszTekst(s)); s.ekrany = []; }
    const dno = gra('dno');
    zakonczNaMiejscu(dno, 10);
    zakonczNaMiejscu(dno, 10);
    expect(odczytaj(zapiszTekst(dno)).koniecGry).toBe('rozwiazanie');
  });
  it('uszkodzony plik daje czytelny komunikat', () => {
    const t = zapiszTekst(gra('zly'));
    const zle: [string, RegExp][] = [
      [t.slice(0, 5000), /uszkodzony/],
      ['{"a":1}', /nie jest zapis/],
      ['null', /nie jest zapis/],
      [t.replace('"saldo":3000', '"saldo":"dużo"'), /uszkodzony w miejscu/],
      [t.replace('"saldo":3000', '"saldo":99999'), /niespójny/],
      [t.replace(/"wersja":\d+/, '"wersja":999'), /nowszej wersji/],
    ];
    for (const [tekst, wzor] of zle) {
      expect(() => odczytaj(tekst)).toThrow(BladZapisu);
      expect(() => odczytaj(tekst)).toThrow(wzor);
    }
  });
  it('zapisy z wcześniejszych wersji wczytują się i dają się dalej grać', () => {
    const kat = new URL('../dane/', import.meta.url);
    const pliki = existsSync(kat) ? readdirSync(kat).filter((p) => p.endsWith('.json.gz')) : [];
    expect(pliki.length).toBeGreaterThan(0);
    for (const p of pliki) {
      const s = odczytaj(gunzipSync(readFileSync(new URL(p, kat))).toString('utf8'));
      graj(s, 3);
    }
  });
});

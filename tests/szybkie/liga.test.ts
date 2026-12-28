import { describe, expect, it } from 'vitest';
import type { Mecz } from '../../src/sim/model/typy.ts';
import { terminarzLigi } from '../../src/sim/season/terminarz.ts';
import { tabela } from '../../src/sim/season/tabela.ts';
import { rozsadny } from '../../scripts/automat.ts';
import { zastosujAkcje, wykonaj } from '../../src/state/akcje.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { bledySkladu, przygotujMeczGracza } from '../../src/sim/season/tydzien.ts';
import { rozegrajMecz, wynikMeczu } from '../../src/sim/match/silnik.ts';
import { mojKlub, mojaKadra } from '../../src/sim/stan.ts';
import { gra } from '../pomoc/gra.ts';

describe('terminarz', () => {
  const t = terminarzLigi([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  it('18 kolejek po 5 meczów, każda para raz u siebie i raz na wyjeździe', () => {
    expect(t).toHaveLength(90);
    expect(new Set(t.map((m) => `${m.dom}-${m.gosc}`)).size).toBe(90);
    for (let k = 1; k <= 18; k++) {
      const kluby = t.filter((m) => m.kolejka === k).flatMap((m) => [m.dom, m.gosc]);
      expect(new Set(kluby).size).toBe(10);
    }
  });
  it('nikt nie gra u siebie więcej niż 3 razy z rzędu', () => {
    for (let id = 1; id <= 10; id++) {
      const s = t.filter((m) => m.dom === id || m.gosc === id).map((m) => (m.dom === id ? 'D' : 'W')).join('');
      expect(s).not.toMatch(/D{4}|W{4}/);
    }
  });
});

describe('tabela', () => {
  const m = (dom: number, gosc: number, a: number, b: number): Mecz =>
    ({ id: 0, poziom: 8, kolejka: 1, dom, gosc, wynik: [a, b], gole: [], strzaly: [0, 0], kartki: [], kontuzje: [], widzow: 0 });
  it('liczy punkty 3/1/0', () => {
    const t = tabela([1, 2, 3], [m(1, 2, 2, 0), m(2, 3, 1, 1)], 'x');
    expect(t.map((w) => [w.klub, w.punkty])).toEqual([[1, 3], [3, 1], [2, 1]]);
  });
  it('przy równych punktach mecz bezpośredni jest ważniejszy od różnicy goli', () => {
    // 1 i 2 mają po 3 punkty; 2 wygrał bezpośrednio, choć 1 ma dużo lepszy bilans.
    const t = tabela([1, 2, 3, 4], [m(1, 3, 9, 0), m(2, 1, 1, 0), m(4, 2, 1, 0), m(3, 4, 1, 1)], 'x');
    expect(t.map((w) => w.punkty)).toEqual([4, 3, 3, 1]);
    expect(t.findIndex((w) => w.klub === 2)).toBeLessThan(t.findIndex((w) => w.klub === 1));
  });
  it('pełny remis rozstrzyga powtarzalne losowanie', () => {
    const a = tabela([1, 2, 3], [], 'seed').map((w) => w.klub);
    expect(tabela([3, 2, 1], [], 'seed').map((w) => w.klub)).toEqual(a);
  });
});

describe('kolejka', () => {
  it('ten sam seed i te same decyzje dają ten sam sezon', () => {
    const graj = () => {
      const s = gra('powtorka');
      for (let i = 0; i < 12; i++) { rozsadny(s, nowyRng(1)); expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toBeNull(); }
      return JSON.stringify(s);
    };
    expect(graj()).toBe(graj());
  });

  it('mecz obejrzany w interfejsie jest tym samym meczem, który trafia do tabeli', () => {
    const s = gra('widok');
    for (let i = 0; i < 6; i++) {
      rozsadny(s, nowyRng(1));
      const p = przygotujMeczGracza(s);
      const dec = [{ faza: 40, taktyka: { nastawienie: 1 as const } }, { faza: 60, zmiana: { schodzi: mojKlub(s).taktyka.sklad[8]!, wchodzi: mojKlub(s).taktyka.lawka[2]! } }];
      if (p) rozegrajMecz(p.stan, dec, p.strona);
      expect(zastosujAkcje(s, { typ: 'rozegrajKolejke', decyzje: dec }).blad).toBeNull();
      if (p) {
        expect(s.raport!.wynik).toEqual(wynikMeczu(p.stan));
        expect(s.raport!.staty[0]).toEqual(p.stan.druzyny[0].staty);
        expect(s.raport!.przyczyny.length).toBeGreaterThanOrEqual(2);
        expect(s.raport!.przyczyny.length).toBeLessThanOrEqual(3);
      }
    }
  });

  it('40 meczów kolejki trwa poniżej sekundy', () => {
    const s = gra('szybkosc');
    let naj = 0;
    for (let i = 0; i < 12; i++) {
      rozsadny(s, nowyRng(1));
      const t = performance.now();
      zastosujAkcje(s, { typ: 'rozegrajKolejke' });
      naj = Math.max(naj, performance.now() - t);
    }
    expect(s.sezon.mecze.filter((m) => m.wynik)).toHaveLength(9 * 40);
    console.log(`najwolniejsza kolejka: ${naj.toFixed(0)} ms`);
    expect(naj).toBeLessThan(1000);
  });
});

describe('skład', () => {
  const przygotuj = () => {
    const s = gra('sklad');
    s.zdarzenie = null;
    s.oferty = [];
    s.sezon.tydzien = 3;
    return s;
  };
  it('kontuzjowany, zawieszony, nieobecny i zdublowany zawodnik blokują mecz', () => {
    for (const pole of ['kontuzja', 'zawieszenie', 'nieobecny'] as const) {
      const s = przygotuj();
      s.zawodnicy[mojKlub(s).taktyka.sklad[3]!]![pole] = 1;
      expect(bledySkladu(s)).toHaveLength(1);
      expect(wykonaj(s, { typ: 'rozegrajKolejke' }).blad).toBeTruthy();
      zastosujAkcje(s, { typ: 'automatycznySklad' });
      expect(bledySkladu(s)).toEqual([]);
    }
    const s = przygotuj();
    mojKlub(s).taktyka.sklad[5] = mojKlub(s).taktyka.sklad[6]!;
    expect(bledySkladu(s)[0]).toContain('dwa razy');
  });
  it('puste miejsce jest błędem, dopóki są zdrowi zawodnicy', () => {
    const s = przygotuj();
    mojKlub(s).taktyka.sklad[10] = 0;
    expect(bledySkladu(s)[0]).toContain('napastnik');
    const wlasciwi = new Set(mojKlub(s).taktyka.sklad);
    mojKlub(s).taktyka.lawka = [];
    for (const z of mojaKadra(s)) if (!wlasciwi.has(z.id)) z.kontuzja = 3;
    expect(bledySkladu(s)).toEqual([]);
  });
  it('gdy brakuje ludzi do pola, automat wystawia drugiego bramkarza', () => {
    const s = przygotuj();
    const wPolu = mojaKadra(s).filter((z) => z.pozycja !== 'BR');
    for (const z of wPolu.slice(9)) z.kontuzja = 2;
    zastosujAkcje(s, { typ: 'automatycznySklad' });
    expect(mojKlub(s).taktyka.sklad.filter(Boolean)).toHaveLength(11);
    expect(bledySkladu(s)).toEqual([]);
  });
  it('odrzucona akcja nie zmienia stanu', () => {
    const s = przygotuj();
    const kopia = JSON.stringify(s);
    expect(wykonaj(s, { typ: 'ustawCeneBiletu', cena: 99 }).stan).toBe(s);
    expect(JSON.stringify(s)).toBe(kopia);
  });
});

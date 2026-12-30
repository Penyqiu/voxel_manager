import { beforeAll, describe, expect, it } from 'vitest';
import { rownolegle } from '../../scripts/rownolegle.ts';
import type { Wynik as WynikPolowania, Zadanie as ZadaniePolowania } from '../../scripts/polowanie.ts';
import type { Wynik as WynikMeczow, Zadanie as ZadanieMeczow } from '../../scripts/polowanieMeczow.ts';
import type { WynikProby } from '../../scripts/proby.ts';
import type { WynikSwiata } from '../../scripts/swiat.ts';
import { POZIOMY } from '../../src/sim/model/typy.ts';
import type { Wynik, WynikNiezmiennikow, Zadanie } from './zadania.ts';

/** Wszystkie długie próby dzielą jedną pulę wątków. Najdłuższe zadania idą pierwsze, żeby nie czekać na nie na końcu. */
const PROB = 50;
const zadania: Zadanie[] = [
  { rodzaj: 'swiat', seed: 'stulecie', sezony: 100 },
  { rodzaj: 'swiat', seed: 'stulecie-2', sezony: 100 },
  ...Array.from({ length: 3 }, (_, i): Zadanie => ({ rodzaj: 'niezmienniki', seed: `niezmienniki${i}`, sezony: 20 })),
  ...Array.from({ length: PROB }, (_, i): Zadanie => ({ rodzaj: 'proba', seed: `rozsadny${i}`, gracz: 'rozsadny', sezony: 20 })),
  ...Array.from({ length: PROB }, (_, i): Zadanie => ({ rodzaj: 'proba', seed: `losowy${i}`, gracz: 'losowy', sezony: 20 })),
];

let swiaty: WynikSwiata[];
let niezmienniki: WynikNiezmiennikow[];
let rozsadny: WynikProby[];
let losowy: WynikProby[];
let polowania: WynikPolowania[];
let mecze: WynikMeczow[];

beforeAll(async () => {
  const w = await rownolegle<Zadanie, Wynik>(new URL('./zadania.ts', import.meta.url), zadania);
  swiaty = w.slice(0, 2) as WynikSwiata[];
  niezmienniki = w.slice(2, 5) as WynikNiezmiennikow[];
  rozsadny = w.slice(5, 5 + PROB) as WynikProby[];
  losowy = w.slice(5 + PROB) as WynikProby[];
  polowania = await rownolegle<ZadaniePolowania, WynikPolowania>(new URL('../../scripts/polowanie.ts', import.meta.url), Array.from({ length: 8 }, (_, i) => ({ seed: `polowanie${i}`, sezony: 6, rozsadnie: i % 2 > 0 })));
  mecze = await rownolegle<ZadanieMeczow, WynikMeczow>(new URL('../../scripts/polowanieMeczow.ts', import.meta.url), Array.from({ length: 8 }, (_, i) => ({ seed: `mecze${i}`, sezony: 2 })));
});

const srednia = (t: number[]) => t.reduce((a, b) => a + b, 0) / t.length;

describe('100 sezonów bez gracza', () => {
  it('ligi mają po 10 klubów, kadry są poprawne, salda nieujemne', () => {
    for (const w of swiaty) expect(w.bledy).toEqual([]);
  });
  it('siła lig jest stabilna, a poziomy się nie odwracają', () => {
    for (const w of swiaty) {
      for (const p of POZIOMY) expect(Math.abs(w.koniec[p] - w.start[p])).toBeLessThan(5);
      for (let p = 1; p < 8; p++) expect(w.koniec[p as 1]).toBeGreaterThan(w.koniec[(p + 1) as 2]);
      expect(w.najwiekszeOdchylenie).toBeLessThan(5);
    }
  });
  it('beniaminek utrzymuje się w 35-65% przypadków', () => {
    const u = swiaty.reduce((a, w) => a + w.utrzymani, 0) / swiaty.reduce((a, w) => a + w.beniaminkowie, 0);
    console.log(`beniaminek: ${(100 * u).toFixed(1)}%, największe odchylenie siły: ${swiaty.map((w) => w.najwiekszeOdchylenie.toFixed(2))}`);
    expect(u).toBeGreaterThan(0.35);
    expect(u).toBeLessThan(0.65);
  });
  it('przeciętny klub na poziomach 7-1 kończy sezon z wynikiem 0-15% przychodu', () => {
    for (const p of [1, 2, 3, 4, 5, 6, 7] as const) {
      const x = srednia(swiaty.map((w) => w.wynik[p]));
      console.log(`poziom ${p}: wynik ${(100 * x).toFixed(1)}%, gole ${srednia(swiaty.map((w) => w.gole[p])).toFixed(2)}`);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(0.15);
    }
  });
  it('2000 sezonów klubów B-klasy zgadza się z tabelą finansów', () => {
    const b = swiaty.flatMap((w) => w.bklasa);
    // Wzór z rozdziału 9: bilety i kiełbaski, sponsor i dotacja minus koszty stałe i premie.
    const plan = (w: number, wygrane: number) => w * 9 * 6 + 10_000 - (250 * 9 + 200 * 9 + 3600 + 1000 + wygrane * 420);
    expect(plan(120, 7)).toBe(4890);
    const roznica = srednia(b.map((x) => x.wynik - plan(x.widzow, x.wygrane)));
    console.log(`B-klasa: ${b.length} sezonów, średnio ${srednia(b.map((x) => x.widzow)).toFixed(0)} widzów, ${srednia(b.map((x) => x.wygrane)).toFixed(1)} wygranych, wynik ${srednia(b.map((x) => x.wynik)).toFixed(0)} zł, różnica od planu ${roznica.toFixed(0)} zł`);
    expect(Math.abs(roznica)).toBeLessThan(700);
    expect(Math.abs(srednia(b.map((x) => x.wynik)) - 4890)).toBeLessThan(1500);
  });
});

describe('polowanie na błędy', () => {
  it('złośliwe akcje, zagranica i Europa nie psują stanu gry', () => {
    expect(polowania.flatMap((w) => w.bledy)).toEqual([]);
    expect(polowania.some((w) => w.zaGranica) && polowania.some((w) => w.wEuropie)).toBe(true);
  });
  it('obejrzany mecz kończy się tak samo jak zapisany, a wczytana gra toczy się tak samo', () => {
    expect(mecze.flatMap((w) => w.bledy)).toEqual([]);
    expect(mecze.reduce((a, w) => a + w.meczow, 0)).toBeGreaterThan(150);
  });
});

describe('automat rozgrywa 20 sezonów', () => {
  it('bez błędów, z saldem równym sumie transakcji', () => {
    for (const w of niezmienniki) {
      expect(w.bledy).toEqual([]);
      expect(w.sezonow).toBe(20);
    }
  });
  it('zapis po 10 sezonach ma mniej niż 10 MB', () => {
    console.log(`zapis po 10 sezonach: ${niezmienniki.map((w) => w.megabajty10.toFixed(2))} MB`);
    for (const w of niezmienniki) expect(w.megabajty10).toBeLessThan(10);
  });
});

describe('kariera', () => {
  it('rozsądny dochodzi do Ekstraklasy w 10-20 sezonów w co najmniej połowie prób', () => {
    const s = rozsadny.map((x) => x.ekstraklasa).filter((x) => x !== null);
    console.log(`rozsądny: ${s.length}/${PROB}, sezony ${s.sort((a, b) => a - b).join(' ')}`);
    expect(s.filter((x) => x >= 10 && x <= 20).length).toBeGreaterThanOrEqual(PROB / 2);
  });
  it('losowy dochodzi w mniej niż 5% prób', () => {
    const n = losowy.filter((x) => x.ekstraklasa !== null).length;
    console.log(`losowy: ${n}/${PROB}, rozwiązania ${losowy.filter((x) => x.koniec === 'rozwiazanie').length}, bankructwa ${losowy.filter((x) => x.koniec === 'bankructwo').length}`);
    expect(n / PROB).toBeLessThan(0.05);
  });
});

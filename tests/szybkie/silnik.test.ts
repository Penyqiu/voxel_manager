import { describe, expect, it } from 'vitest';
import { krokMeczu, nowyMecz, rozegrajMecz, wynikMeczu } from '../../src/sim/match/silnik.ts';
import type { DecyzjaMeczu, StanMeczu } from '../../src/sim/model/typy.ts';
import { klubTestowy, meczTestowy, strona } from '../pomoc/druzyny.ts';

const para = (seed: number) => [strona(klubTestowy(seed, 41, 8, {}, 1), true), strona(klubTestowy(seed + 999, 40, 8, {}, 2))] as const;
const kopia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('silnik meczu', () => {
  it('suma goli ze zdarzeń, strzelców i statystyk równa się wynikowi', () => {
    for (let i = 0; i < 200; i++) {
      const m = meczTestowy(i, ...para(i));
      if (m.walkower >= 0) continue;
      for (const s of [0, 1] as const) {
        const gole = m.zdarzenia.filter((z) => z.typ === 'gol' && z.druzyna === s).length;
        expect(gole).toBe(wynikMeczu(m)[s]);
        expect(m.druzyny[s].zawodnicy.reduce((a, z) => a + z.gole, 0)).toBe(gole);
        expect(m.druzyny[s].staty.celne).toBeGreaterThanOrEqual(gole);
        expect(m.druzyny[s].staty.strzaly).toBeGreaterThanOrEqual(m.druzyny[s].staty.celne);
      }
      expect(m.zdarzenia.at(-1)!.wynik).toEqual(wynikMeczu(m));
    }
  });

  it('mecz ma około 120 faz', () => {
    let suma = 0;
    for (let i = 0; i < 100; i++) suma += meczTestowy(i, ...para(i)).faza;
    expect(suma / 100).toBeGreaterThan(112);
    expect(suma / 100).toBeLessThan(135);
  });

  it('wznowiony po dowolnej fazie mecz ma identyczny przebieg', () => {
    const wzor = meczTestowy(5, ...para(5));
    for (const faza of [1, 17, 60, 101]) {
      let m = nowyMecz(5, 8, ...para(5));
      while (m.faza < faza) krokMeczu(m);
      m = kopia(m);
      expect(kopia(rozegrajMecz(m))).toEqual(kopia(wzor));
    }
  });

  it('te same decyzje dają ten sam mecz, a korekta nie zmienia przeszłości', () => {
    const [a, b] = para(8);
    const dec: DecyzjaMeczu[] = [
      { faza: 50, taktyka: { formacja: '4-3-3', pressing: 1, nastawienie: 1 } },
      { faza: 70, zmiana: { schodzi: a.klub.taktyka.sklad[9]!, wchodzi: a.klub.taktyka.lawka[1]! } },
    ];
    const bez = meczTestowy(8, a, b);
    const z = meczTestowy(8, a, b, dec);
    expect(kopia(meczTestowy(8, a, b, dec))).toEqual(kopia(z));
    expect(z.zdarzenia.filter((x) => x.faza < 50)).toEqual(bez.zdarzenia.filter((x) => x.faza < 50));
    expect(z.zdarzenia).not.toEqual(bez.zdarzenia);
    expect(z.zdarzenia.some((x) => x.typ === 'zmiana' && x.faza === 70 && x.zawodnik === a.klub.taktyka.lawka[1])).toBe(true);
  });

  it('nikt nie gra po zejściu, a zmian jest najwyżej 5', () => {
    for (let i = 0; i < 100; i++) {
      const m = meczTestowy(i, ...para(i));
      for (const d of m.druzyny) {
        const naBoisku = d.boisko.filter((x) => x >= 0);
        expect(new Set(naBoisku).size).toBe(naBoisku.length);
        for (const x of naBoisku) expect(d.zawodnicy[x]!.zszedl).toBe(-1);
        expect(d.zmiany).toBeGreaterThanOrEqual(0);
        expect(d.zawodnicy.filter((z) => z.wszedl > 0).length).toBe(5 - d.zmiany);
      }
    }
  });
});

describe('przerwania gry', () => {
  const szukaj = (warunek: (m: StanMeczu) => boolean, przygotuj?: (m: StanMeczu) => void) => {
    for (let i = 0; i < 8000; i++) {
      const m = nowyMecz(i, 8, ...para(i % 40));
      przygotuj?.(m);
      while (!m.koniec) {
        krokMeczu(m);
        if (warunek(m)) return m;
      }
    }
    throw new Error('Nie znaleziono sytuacji');
  };
  const maZdarzenie = (m: StanMeczu, typ: string) => m.zdarzenia.some((z) => z.typ === typ);

  it('czerwona kartka oznacza grę w osłabieniu do końca', () => {
    const m = szukaj((x) => maZdarzenie(x, 'czerwona'));
    const s = m.zdarzenia.find((z) => z.typ === 'czerwona')!.druzyna;
    rozegrajMecz(m);
    expect(m.druzyny[s].boisko.filter((i) => i >= 0).length).toBeLessThanOrEqual(10);
    expect(m.druzyny[s].wklad.oslabienie).toBeLessThan(0);
  });

  it('kontuzja bez dostępnej zmiany oznacza grę w osłabieniu', () => {
    const m = szukaj((x) => maZdarzenie(x, 'kontuzja') && !maZdarzenie(x, 'czerwona'), (x) => { for (const d of x.druzyny) d.lawka = []; });
    const s = m.zdarzenia.find((z) => z.typ === 'kontuzja')!.druzyna;
    expect(m.druzyny[s].boisko.filter((i) => i >= 0).length).toBe(10);
  });

  it('po kontuzji bramkarza wchodzi rezerwowy bramkarz, a bez ławki zawodnik z pola', () => {
    const kontuzjaBramkarza = (m: StanMeczu) => m.druzyny.some((d) => d.zawodnicy[0]!.kontuzja > 0);
    const z = szukaj(kontuzjaBramkarza);
    const d1 = z.druzyny.find((d) => d.zawodnicy[0]!.kontuzja > 0)!;
    expect(d1.zawodnicy[d1.boisko[0]!]!.pozycja).toBe('BR');
    const bez = szukaj(kontuzjaBramkarza, (x) => { for (const d of x.druzyny) d.lawka = []; });
    const d2 = bez.druzyny.find((d) => d.zawodnicy[0]!.kontuzja > 0)!;
    expect(d2.boisko[0]).toBeGreaterThan(0);
    expect(d2.zawodnicy[d2.boisko[0]!]!.pozycja).not.toBe('BR');
  });

  it('poniżej 7 zawodników mecz kończy się walkowerem 0:3', () => {
    const [a, b] = para(1);
    a.klub.taktyka.sklad = a.klub.taktyka.sklad.map((x, i) => (i < 6 ? x : 0));
    const m = meczTestowy(1, a, b);
    expect(m.walkower).toBe(0);
    expect(wynikMeczu(m)).toEqual([0, 3]);
  });

  it('są karne, rożne i wolne', () => {
    for (const typ of ['karny', 'rozny', 'wolny']) expect(szukaj((m) => maZdarzenie(m, typ))).toBeTruthy();
  });
});

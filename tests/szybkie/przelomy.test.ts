import { describe, expect, it } from 'vitest';
import { FINANSE } from '../../src/config/klub.ts';
import { LIGI } from '../../src/config/ligi.ts';
import { ocenaCelu, propozycjePracy, streszczTransakcje } from '../../src/sim/season/koniec.ts';
import { silaKlubu } from '../../src/sim/club/transfery.ts';
import { POZIOMY, type Poziom, type StanGry } from '../../src/sim/model/typy.ts';
import { klub, klubyLigi, ksieguj, mojKlub, mojaKadra } from '../../src/sim/stan.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import { rozsadny } from '../../scripts/automat.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { gra, zakonczNaMiejscu } from '../pomoc/gra.ts';

const typy = (s: StanGry) => s.ekrany.map((e) => e.typ);
/** Przenosi gracza do klubu z innej ligi, żeby przetestować wyższe poziomy. */
function wLidze(seed: string, poziom: Poziom): StanGry {
  const s = gra(seed);
  s.klubGracza = klubyLigi(s, poziom)[4]!.id;
  s.transakcje = [];
  mojKlub(s).saldo = 0;
  ksieguj(s, mojKlub(s), Math.round(LIGI[poziom].przychod * 0.2), 'saldo', 'Start');
  return s;
}

describe('przełomy', () => {
  it('awans: dwa pierwsze miejsca, wyższa liga i własny ekran', () => {
    for (const m of [1, 2]) {
      const s = gra('awans');
      zakonczNaMiejscu(s, m);
      expect(typy(s)).toEqual(['koniecSezonu', 'awans']);
      expect(mojKlub(s).poziom).toBe(7);
      expect(s.kariera.at(-1)!.wydarzenie).toBe('awans');
    }
    const s = gra('awans');
    zakonczNaMiejscu(s, 3);
    expect(typy(s)).toEqual(['koniecSezonu']);
    expect(mojKlub(s).poziom).toBe(8);
  });

  it('każda liga ma po awansach i spadkach 10 klubów', () => {
    const s = gra('dziesiec');
    for (let i = 0; i < 4; i++) {
      zakonczNaMiejscu(s, 1);
      for (const p of POZIOMY) expect(klubyLigi(s, p)).toHaveLength(10);
      s.ekrany = [];
    }
    expect(mojKlub(s).poziom).toBe(4);
  });

  it('spadek: niższe morale i przychody, niższe pensje, bez automatycznego bankructwa', () => {
    const s = wLidze('spadek', 3);
    const pensje = () => mojaKadra(s).reduce((a, z) => a + z.kontrakt.pensja, 0);
    const p0 = pensje();
    const morale = mojaKadra(s).map((z) => z.morale);
    const id = s.klubGracza;
    zakonczNaMiejscu(s, 9);
    expect(typy(s)).toEqual(['koniecSezonu', 'spadek']);
    expect(mojKlub(s).id).toBe(id);
    expect(mojKlub(s).poziom).toBe(4);
    expect(pensje()).toBeLessThan(p0 * 0.75);
    expect(mojaKadra(s).reduce((a, z) => a + z.morale, 0) / mojaKadra(s).length).toBeLessThan(morale.reduce((a, b) => a + b, 0) / morale.length);
    expect(s.koniecGry).toBeNull();
    // Rozsądny gracz przetrwa sezon po spadku.
    s.ekrany = [];
    for (let i = 0; i < 25; i++) { rozsadny(s, nowyRng(i)); expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toBeNull(); }
    expect(s.koniecGry).toBeNull();
  });

  it('mistrzostwo ma ekran, a gra toczy się dalej', () => {
    const s = wLidze('mistrz', 1);
    zakonczNaMiejscu(s, 1);
    expect(typy(s)).toEqual(['koniecSezonu', 'mistrzostwo']);
    expect(mojKlub(s).poziom).toBe(1);
    expect(mojKlub(s).tytuly).toBe(1);
    expect(s.koniecGry).toBeNull();
    zastosujAkcje(s, { typ: 'zamknijEkran' });
    zastosujAkcje(s, { typ: 'zamknijEkran' });
    rozsadny(s, nowyRng(1));
    expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toBeNull();
  });

  it('zwolnienie po dwóch wyraźnie niespełnionych celach i wybór jednego z 3 słabszych klubów', () => {
    const s = wLidze('zwolnienie', 4);
    s.cel = { miejsce: 2, opis: 'Awans' };
    zakonczNaMiejscu(s, 7);
    expect(typy(s)).not.toContain('zwolnienie');
    expect(s.niespelnione).toBe(1);
    s.ekrany = [];
    s.cel = { miejsce: 2, opis: 'Awans' };
    const stary = mojKlub(s);
    zakonczNaMiejscu(s, 7);
    const e = s.ekrany.at(-1)!;
    if (e.typ !== 'zwolnienie') throw new Error('Brak ekranu zwolnienia');
    expect(new Set(e.propozycje).size).toBe(3);
    for (const id of e.propozycje) expect(silaKlubu(s, klub(s, id))).toBeLessThan(silaKlubu(s, stary));
    while (s.ekrany[0]!.typ !== 'zwolnienie') zastosujAkcje(s, { typ: 'zamknijEkran' });
    expect(zastosujAkcje(s, { typ: 'zamknijEkran' }).blad).toBeTruthy();
    expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toBeTruthy();
    expect(zastosujAkcje(s, { typ: 'wybierzKlub', klub: stary.id }).blad).toBeTruthy();
    expect(zastosujAkcje(s, { typ: 'wybierzKlub', klub: e.propozycje[1]! }).blad).toBeNull();
    expect(s.klubGracza).toBe(e.propozycje[1]);
    expect(s.transakcje.reduce((a, t) => a + t.kwota, 0)).toBe(mojKlub(s).saldo);
    expect(s.ekrany).toEqual([]);
  });

  it('spełniony cel kasuje ostrzeżenie zarządu', () => {
    expect(ocenaCelu({ miejsce: 4, opis: '' }, 4)).toBe('spelniony');
    expect(ocenaCelu({ miejsce: 4, opis: '' }, 6)).toBe('niespelniony');
    expect(ocenaCelu({ miejsce: 4, opis: '' }, 7)).toBe('wyraznieNiespelniony');
    expect(ocenaCelu({ miejsce: 8, opis: '' }, 9)).toBe('wyraznieNiespelniony');
  });

  it('nawet najsłabszy klub w kraju dostaje 3 propozycje', () => {
    const s = gra('dno');
    s.klubGracza = s.kluby.reduce((a, k) => (silaKlubu(s, k) < silaKlubu(s, a) ? k : a)).id;
    expect(new Set(propozycjePracy(s, nowyRng(1))).size).toBe(3);
  });

  it('ostatnie miejsce w B-klasie zabiera sponsora i reputację, drugie z rzędu rozwiązuje klub', () => {
    const s = gra('dno');
    const reputacja = mojKlub(s).reputacja;
    zakonczNaMiejscu(s, 10);
    expect(mojKlub(s).sponsor).toBe(0);
    expect(mojKlub(s).reputacja).toBeLessThan(reputacja - 15);
    expect(s.koniecGry).toBeNull();
    s.ekrany = [];
    zakonczNaMiejscu(s, 10);
    expect(s.koniecGry).toBe('rozwiazanie');
    expect(typy(s)).toEqual(['rozwiazanie']);
    expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toBeTruthy();
  });

  it('bankructwo po 4 tygodniach pod progiem, z ostrzeżeniem w każdym z wcześniejszych', () => {
    const s = gra('bankrut');
    ksieguj(s, mojKlub(s), -50_000, 'zdarzenie', 'test');
    for (let i = 1; i <= FINANSE.tygodniDoBankructwa; i++) {
      expect(s.koniecGry).toBeNull();
      s.zdarzenie = null;
      s.oferty = [];
      zastosujAkcje(s, { typ: 'automatycznySklad' });
      expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toBeNull();
      if (i < FINANSE.tygodniDoBankructwa) expect(s.wiadomosci.some((w) => w.tekst.includes(`Bankructwo za ${FINANSE.tygodniDoBankructwa - i} tyg.`))).toBe(true);
    }
    expect(s.koniecGry).toBe('bankructwo');
    expect(typy(s)).toEqual(['bankructwo']);
  });

  it('pożyczka od prezesa jest jedna i wraca w następnym sezonie', () => {
    const s = gra('pozyczka');
    expect(zastosujAkcje(s, { typ: 'wezPozyczke' }).blad).toBeTruthy();
    ksieguj(s, mojKlub(s), -5_000, 'zdarzenie', 'test');
    expect(zastosujAkcje(s, { typ: 'wezPozyczke' }).blad).toBeNull();
    expect(mojKlub(s).saldo).toBe(1000);
    expect(s.pozyczka).toEqual({ kwota: 3000, splataW: 1999 });
    ksieguj(s, mojKlub(s), -5_000, 'zdarzenie', 'test');
    expect(zastosujAkcje(s, { typ: 'wezPozyczke' }).blad).toContain('raz');
  });

  it('streszczenie starych transakcji nie zmienia sumy', () => {
    const s = gra('streszczenie');
    s.transakcje.push({ rok: 1990, tydzien: 1, kwota: 777, kategoria: 'bilety', opis: 'a' }, { rok: 1991, tydzien: 1, kwota: -300, kategoria: 'wyjazd', opis: 'b' });
    const suma = (t: StanGry['transakcje']) => t.reduce((a, x) => a + x.kwota, 0);
    const nowe = streszczTransakcje(s);
    expect(suma(nowe)).toBe(suma(s.transakcje));
    expect(nowe.length).toBeLessThan(s.transakcje.length);
  });
});

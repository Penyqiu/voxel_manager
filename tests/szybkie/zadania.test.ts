import { describe, expect, it } from 'vitest';
import { losowy, kariera, rozsadny } from '../../scripts/automat.ts';
import { MIEJSCA } from '../../src/config/mecz.ts';
import { ZADANIA } from '../../src/config/zadania.ts';
import { OPIS_ZADANIA } from '../../src/content/zadaniaZawodnikow.ts';
import { niespojnosc, schematStanu } from '../../src/save/schemat.ts';
import { dopasowanie, kandydaci, mnoznikZysku, poziomDruzyny, proponowaneZadania } from '../../src/sim/match/zadania.ts';
import { krokMeczu, nowyMecz } from '../../src/sim/match/silnik.ts';
import { TYPY_ZADAN, type Taktyka } from '../../src/sim/model/typy.ts';
import { mojaKadra, mojKlub, usunZKadry } from '../../src/sim/stan.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import { klubTestowy, meczTestowy, strona } from '../pomoc/druzyny.ts';
import { gra } from '../pomoc/gra.ts';

function mecz(seed: number, zadania?: Taktyka['zadania'] | ((k: ReturnType<typeof klubTestowy>) => Taktyka['zadania'])) {
  const A = klubTestowy(seed, 50, 5, {}, 1);
  const z = typeof zadania === 'function' ? zadania(A) : zadania;
  if (z) A.klub.taktyka.zadania = z;
  return { A, a: strona(A, true), b: strona(klubTestowy(seed + 500, 50, 5, {}, 2), true) };
}
const naPozycji = (k: ReturnType<typeof klubTestowy>, typ: (typeof TYPY_ZADAN)[number]) => k.klub.taktyka.sklad[MIEJSCA['4-4-2'].indexOf(ZADANIA[typ].pozycja)]!;

describe('zadania zawodników', () => {
  it('każde zadanie ma opis, zysk i cenę', () => {
    for (const t of TYPY_ZADAN) {
      expect(OPIS_ZADANIA[t].cena.length).toBeGreaterThan(10);
      expect(Object.values(ZADANIA[t].cena).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
      if (t !== 'plaster') expect(Object.values(ZADANIA[t].zysk).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    }
  });

  it('puste zadania i zadanie na złej pozycji niczego nie zmieniają', () => {
    for (let i = 1; i < 6; i++) {
      const bez = mecz(i);
      const puste = mecz(i, {});
      const zle = mecz(i, (k) => ({ lis: naPozycji(k, 'plaster') }));
      const wynik = (m: ReturnType<typeof mecz>) => JSON.stringify(meczTestowy(i, m.a, m.b).druzyny.map((d) => [d.staty, d.zawodnicy]));
      expect(wynik(puste)).toBe(wynik(bez));
      expect(wynik(zle)).toBe(wynik(bez));
    }
  });

  it('zysk rośnie z dopasowaniem, a poniżej progu znika', () => {
    expect(mnoznikZysku(-10)).toBe(0);
    expect(mnoznikZysku(0)).toBe(1);
    expect(mnoznikZysku(4)).toBe(2);
    expect(mnoznikZysku(50)).toBe(3);
    const c = { szybkosc: 50, technika: 60, podania: 60, strzal: 50, obrona: 50, wytrzymalosc: 50, bramkarstwo: 10 };
    expect(dopasowanie(c, 50, 'rozgrywajacy')).toBeGreaterThan(dopasowanie({ ...c, podania: 50 }, 50, 'rozgrywajacy'));
    expect(poziomDruzyny([c])).toBe(60);
  });

  it('plaster kryje najwyżej jednego rywala i przestaje po zejściu z boiska', () => {
    const { A, a, b } = mecz(3, (k) => ({ plaster: naPozycji(k, 'plaster') }));
    const st = nowyMecz(3, 5, a, b);
    krokMeczu(st);
    const kryci = () => st.druzyny[1].zawodnicy.filter((z) => z.kryty !== undefined);
    expect(kryci()).toHaveLength(1);
    expect(kryci()[0]!.kryty).toBeLessThanOrEqual(1);
    expect(kryci()[0]!.pozycja).not.toBe('OB');
    expect(st.druzyny[0].zawodnicy.some((z) => z.kryty !== undefined)).toBe(false);
    const nr = A.klub.taktyka.sklad.indexOf(A.klub.taktyka.zadania!.plaster!);
    st.druzyny[0].boisko[nr] = -1;
    krokMeczu(st);
    expect(kryci()).toHaveLength(0);
  });

  it('lis pola karnego częściej strzela', () => {
    const strzaly = (z: boolean) => {
      let n = 0;
      for (let i = 0; i < 150; i++) {
        const m = mecz(i, z ? (k) => ({ lis: naPozycji(k, 'lis') }) : undefined);
        const id = naPozycji(m.A, 'lis');
        n += meczTestowy(i, m.a, m.b).druzyny[0].zawodnicy.find((x) => x.id === id)!.gole;
      }
      return n;
    };
    expect(strzaly(true)).toBeGreaterThan(strzaly(false) * 1.1);
  });

  it('asystent proponuje tylko pasujących, każdemu jedno zadanie', () => {
    const s = gra('zadania');
    const t = mojKlub(s).taktyka;
    const z = proponowaneZadania(t, s.zawodnicy);
    const ludzie = Object.values(z);
    expect(new Set(ludzie).size).toBe(ludzie.length);
    for (const typ of TYPY_ZADAN) if (z[typ]) expect(kandydaci(t, s.zawodnicy, typ).find((k) => k.z.id === z[typ])!.d).toBeGreaterThanOrEqual(0);
    expect(zastosujAkcje(s, { typ: 'ustawTaktyke', taktyka: { zadania: z } }).blad).toBeFalsy();
    expect(schematStanu.safeParse(s).success).toBe(true);
  });

  it('odrzuca obcego zawodnika i dwa zadania dla jednego', () => {
    const s = gra('zadania');
    const id = mojaKadra(s)[0]!.id;
    const obcy = Object.values(s.zawodnicy).find((z) => z.klubId !== s.klubGracza)!.id;
    expect(zastosujAkcje(s, { typ: 'ustawTaktyke', taktyka: { zadania: { lis: obcy } } }).blad).toBeTruthy();
    expect(zastosujAkcje(s, { typ: 'ustawTaktyke', taktyka: { zadania: { lis: id, plaster: id } } }).blad).toBeTruthy();
  });

  it('sprzedany zawodnik traci zadanie', () => {
    const s = gra('zadania');
    const z = mojaKadra(s)[3]!;
    zastosujAkcje(s, { typ: 'ustawTaktyke', taktyka: { zadania: { plaster: z.id } } });
    usunZKadry(s, z);
    expect(mojKlub(s).taktyka.zadania).toEqual({});
  });

  it('kariery z zadaniami trzymają spójny stan', () => {
    for (const gracz of [rozsadny, losowy]) {
      let tygodni = 0;
      kariera({ seed: 'zadania', gracz, losowo: gracz === losowy, sezony: 2, poTygodniu: (s) => {
        if (Object.keys(mojKlub(s).taktyka.zadania ?? {}).length) tygodni++;
        expect(niespojnosc(s)).toBeNull();
        expect(Object.values(mojKlub(s).taktyka.zadania ?? {}).every((id) => mojKlub(s).kadra.includes(id))).toBe(true);
      } });
      expect(tygodni).toBeGreaterThan(20);
    }
  }, 30_000);
});

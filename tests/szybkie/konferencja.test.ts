import { describe, expect, it } from 'vitest';
import { KONFERENCJA } from '../../src/config/zycie.ts';
import { ECHO, OKAZJE_KONFERENCJI, PYTANIA_KONFERENCJI, REAKCJA_TRENERA } from '../../src/content/konferencja.ts';
import { niespojnosc } from '../../src/save/schemat.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { biezacePytanie, echoKonferencji, okazjaKonferencji, silaZaczepki, zwolajKonferencje } from '../../src/sim/events/konferencja.ts';
import { OKAZJE_KONFERENCJI as OKAZJE, TYPY_TRENEROW, type Mecz, type StanGry, type TonKonferencji } from '../../src/sim/model/typy.ts';
import { trenerRywala } from '../../src/sim/season/trenerzy.ts';
import { meczGracza, przygotujMeczGracza, rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import { gra } from '../pomoc/gra.ts';

/** Tydzień derbów z otwartą konferencją. */
function derby(seed: string): { s: StanGry; m: Mecz; rywal: number } {
  const s = gra(seed);
  s.zdarzenie = null; s.oferty = []; s.prosba = null;
  s.sezon.tydzien = 3;
  const g = meczGracza(s)!;
  const rywal = g.dom === s.klubGracza ? g.gosc : g.dom;
  s.derby.rywal = rywal;
  zastosujAkcje(s, { typ: 'automatycznySklad' });
  zwolajKonferencje(s, g);
  return { s, m: g, rywal };
}
const nrTonu = (s: StanGry, ton: TonKonferencji): number => biezacePytanie(s)!.odpowiedzi.findIndex((o) => o.ton === ton);
const mow = (s: StanGry, wybor: number) => zastosujAkcje(s, { typ: 'odpowiedzNaKonferencji', wybor });

describe('konferencja prasowa', () => {
  it('każda okazja ma pytania, a teksty nie mają luk', () => {
    expect(new Set(PYTANIA_KONFERENCJI.map((p) => p.id)).size).toBe(PYTANIA_KONFERENCJI.length);
    for (const o of OKAZJE) { expect(PYTANIA_KONFERENCJI.some((p) => p.okazja === o)).toBe(true); expect(OKAZJE_KONFERENCJI[o]).toBeTruthy(); }
    for (const p of PYTANIA_KONFERENCJI) expect(new Set(p.odpowiedzi.map((o) => o.ton)).size).toBe(3);
    for (const e of Object.values(ECHO)) for (const w of Object.values(e)) for (const t of w) expect(t).toContain('{c}');
    for (const t of TYPY_TRENEROW) expect(REAKCJA_TRENERA[t]).toContain('{t}');
  });
  it('prasa przychodzi tylko na ważne mecze, kilka razy w sezonie', () => {
    let ile = 0;
    let meczow = 0;
    for (let i = 0; i < 12; i++) {
      const s = gra(`prasa-${i}`);
      const byly = s.sezon.mecze.filter((m) => m.dom === s.klubGracza || m.gosc === s.klubGracza);
      meczow += byly.length;
      ile += byly.filter((m) => okazjaKonferencji(s, m)).length;
      expect(okazjaKonferencji(s, byly.find((m) => m.kolejka === 1)!)).not.toBeNull();
    }
    expect(ile / 12).toBeGreaterThan(3);
    expect(ile).toBeLessThan(meczow * 0.6);
  });
  it('prasa robi przerwy, a pytania wracają dopiero po dłuższym czasie', () => {
    const { s, m } = derby('przerwy');
    const pierwsze = s.konferencja!.pytania;
    s.derby.rywal = 0; s.nemezis = null;
    const pierwsza = { ...m, kolejka: 1 };
    s.sezon.tydzien += 1;
    zwolajKonferencje(s, pierwsza);
    expect(s.konferencja).toBeNull();
    s.sezon.tydzien += KONFERENCJA.odstep;
    zwolajKonferencje(s, pierwsza);
    expect(s.konferencja!.pytania.filter((p) => pierwsze.includes(p))).toEqual([]);
    const ogolne = new Set<string>();
    for (let i = 0; i < 6; i++) { s.sezon.tydzien += KONFERENCJA.odstep; zwolajKonferencje(s, pierwsza); ogolne.add(s.konferencja!.pytania[1]!); }
    expect(ogolne.size).toBe(6);
  });
  it('dwa pytania, potem koniec, a zła odpowiedź niczego nie zmienia', () => {
    const { s } = derby('dwa');
    const przed = structuredClone(s);
    for (const zly of [3, -1, NaN, 0.5]) expect(mow(s, zly).blad).toBeTruthy();
    expect(s).toEqual(przed);
    expect(mow(s, 0).blad).toBeFalsy();
    expect(mow(s, 1).blad).toBeFalsy();
    expect(biezacePytanie(s)).toBeNull();
    expect(mow(s, 0).blad).toBeTruthy();
    const t = odczytaj(zapiszTekst(s));
    expect(t).toEqual(s);
    expect(niespojnosc(t)).toBeNull();
  });
  it('zaczepka zmienia siłę tego rywala zależnie od trenera i tylko w tym meczu', () => {
    const widziane = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const { s, m, rywal } = derby(`zaczep-${i}`);
      const bez = przygotujMeczGracza(s)!;
      const nr = nrTonu(s, 'zaczepka');
      if (nr < 0) continue;
      mow(s, nr);
      const typ = trenerRywala(s, rywal).typ;
      widziane.add(typ);
      expect(silaZaczepki(s, rywal, m)).toBe(KONFERENCJA.reakcja[typ]);
      expect(silaZaczepki(s, rywal, { ...m, id: m.id + 1 })).toBe(0);
      const z = przygotujMeczGracza(s)!;
      const on = z.strona === 0 ? 1 : 0;
      expect(z.stan.druzyny[on].bonus - bez.stan.druzyny[on].bonus).toBeCloseTo(KONFERENCJA.reakcja[typ]);
    }
    expect(widziane.size).toBeGreaterThan(2);
  });
  it('gazeta po meczu cytuje najgłośniejsze słowa, a skutek zależy od wyniku', () => {
    for (const [wynik, jak] of [[[3, 0], 'wygrana'], [[1, 1], 'remis'], [[0, 2], 'porazka']] as const) {
      const { s, m } = derby('echo');
      const nr = nrTonu(s, 'obietnica');
      const cytat = biezacePytanie(s)!.odpowiedzi[nr]!.tekst;
      mow(s, nr);
      const kibice = s.kibice.nastroj;
      m.wynik = m.dom === s.klubGracza ? [...wynik] : [wynik[1], wynik[0]];
      echoKonferencji(s, m);
      expect(s.konferencja).toBeNull();
      expect(s.wiadomosci[0]!.tekst).toContain(cytat);
      expect(s.kibice.nastroj - kibice).toBeCloseTo(KONFERENCJA.po.obietnica[jak].kibice!);
    }
  });
  it('po rozegranym tygodniu raport ma nagłówek, a bez konferencji nie ma go wcale', () => {
    const { s } = derby('tydzien');
    const cicho = structuredClone(s);
    mow(s, 0);
    expect(rozegrajTydzien(s)).toBeNull();
    expect(rozegrajTydzien(cicho)).toBeNull();
    expect(s.raport!.konferencja!.naglowek).toBeTruthy();
    expect(cicho.raport!.konferencja).toBeUndefined();
    expect(s.konferencja?.odpowiedzi ?? []).toEqual([]);
    expect(odczytaj(zapiszTekst(s))).toEqual(s);
  });
});

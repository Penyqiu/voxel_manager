import { describe, expect, it } from 'vitest';
import { oplataWypozyczenia } from '../../src/sim/club/wypozyczenia.ts';
import { pensjaRoli } from '../../src/sim/club/otoczenie.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import { rozsadny, testowaGra } from '../../scripts/automat.ts';
import { FINANSE } from '../../src/config/klub.ts';
import { LIGI } from '../../src/config/ligi.ts';
import { coJesli, coJesliBudowa, kosztWypozyczenia } from '../../src/sim/club/coJesli.ts';
import { prognoza, szansaWygranej } from '../../src/sim/club/prognoza.ts';
import { zacznijEurope } from '../../src/sim/season/europa.ts';
import { meczeRundy, nowyPuchar } from '../../src/sim/season/puchar.ts';
import { miejsceKlubu } from '../../src/sim/season/tabela.ts';
import { rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import type { StanGry } from '../../src/sim/model/typy.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { mojKlub } from '../../src/sim/stan.ts';

const pozycja = (s: StanGry, opis: RegExp) => prognoza(s, mojKlub(s)).pozycje.find((p) => opis.test(p.opis));
const r = nowyRng(7);
const graj = (s: StanGry, do_: number) => { while (s.sezon.tydzien < do_) { rozsadny(s, r); rozegrajTydzien(s); } };

describe('prognoza finansów', () => {
  it('suma pozycji i stanu kasy daje saldo, a samo patrzenie nie zmienia gry', () => {
    const s = testowaGra('prognoza-suma');
    const przed = JSON.stringify(s);
    const p = prognoza(s, mojKlub(s));
    expect(p.saldo).toBe(mojKlub(s).saldo + p.pozycje.reduce((a, x) => a + x.kwota, 0));
    expect(JSON.stringify(s)).toBe(przed);
  });

  it('mocniejszy ma większą szansę, a własne boisko pomaga', () => {
    expect(szansaWygranej(5, true)).toBeGreaterThan(szansaWygranej(0, true));
    expect(szansaWygranej(0, true)).toBeGreaterThan(szansaWygranej(0, false));
  });

  it('puchar liczy się, dopóki w nim gramy, i znika po odpadnięciu', () => {
    const s = testowaGra('prognoza-puchar');
    s.puchar = nowyPuchar(s);
    expect(pozycja(s, /^Puchar gminny/)).toBeDefined();
    const moj = meczeRundy(s.puchar, 1).find((m) => m.dom === s.klubGracza || m.gosc === s.klubGracza)!;
    for (const m of meczeRundy(s.puchar, 1)) m.wynik = [1, 0];
    moj.wynik = moj.dom === s.klubGracza ? [0, 1] : [1, 0];
    s.puchar.runda = 2;
    expect(pozycja(s, /^Puchar gminny/)).toBeUndefined();
  });

  it('Europa dokłada pozycję z szansą na wyjście z grupy', () => {
    const s = testowaGra('prognoza-europa');
    zacznijEurope(s, 'mistrzow');
    expect(pozycja(s, /^Puchar w Europie \(szansa na wyjście z grupy: \d+%\)/)).toBeDefined();
    s.europa!.stan = 'odpadl';
    expect(pozycja(s, /^Puchar w Europie/)).toBeUndefined();
  });

  it('nagroda za miejsce pojawia się dopiero, gdy tabela coś znaczy', () => {
    const s = testowaGra('prognoza-miejsce');
    expect(pozycja(s, /^Nagroda za/)).toBeUndefined();
    graj(s, 24);
    const miejsce = miejsceKlubu(s, s.klubGracza);
    const nagroda = Math.round((FINANSE.nagrody[miejsce - 1] ?? 0) * LIGI[8].przychod);
    expect(pozycja(s, /^Nagroda za/)?.kwota ?? 0).toBe(nagroda);
  });

  it('rezerwy i organizacja meczów mają swoje koszty', () => {
    const s = testowaGra('prognoza-rezerwy');
    expect(pozycja(s, /^Mecze rezerw/)).toBeUndefined();
    s.rezerwy.aktywne = true;
    Object.assign(s.organizacja, { catering: 1, ochrona: 2 });
    expect(pozycja(s, /^Mecze rezerw/)!.kwota).toBeLessThan(0);
    expect(pozycja(s, /^Organizacja meczów/)!.kwota).toBeLessThan(0);
  });

  it('trafia w przewidywalne wpływy i koszty z błędem do 15% przychodu ligi od połowy sezonu', () => {
    for (const seed of ['p1', 'p2', 'p3']) {
      const s = testowaGra(`prognoza-${seed}`);
      graj(s, 17);
      const p = prognoza(s, mojKlub(s));
      const od = s.transakcje.length;
      const rok = s.sezon.rok;
      const k = s.klubGracza;
      while (s.sezon.rok === rok && s.klubGracza === k) { rozsadny(s, r); rozegrajTydzien(s); if (s.ekrany.length) break; }
      const przewidywalne = s.transakcje.slice(od).filter((t) => t.rok === rok && !['transfer', 'stadion', 'zdarzenie', 'pozyczka'].includes(t.kategoria)).reduce((a, t) => a + t.kwota, 0);
      expect(Math.abs(przewidywalne - p.pozycje.reduce((a, x) => a + x.kwota, 0))).toBeLessThan(LIGI[8].przychod * 0.15);
    }
  });
});

describe('co, jeśli', () => {
  it('kwota liczy się cała, a pensja tylko za resztę sezonu', () => {
    const s = testowaGra('co-jesli');
    const { przed, po } = coJesli(s, { teraz: -100, rocznie: -2600 });
    expect(po).toBe(przed - 100 - 100 * (26 - s.sezon.tydzien));
  });

  it('wypożyczenie kosztuje opłatę i pensję tylko do dnia powrotu', () => {
    const s = testowaGra('co-jesli-wypozyczenie');
    const z = s.zawodnicy[s.lista[0]!]!;
    z.kontrakt.pensja = 26_000;
    expect(kosztWypozyczenia(s, z)).toBe(oplataWypozyczenia(s, z));
    mojKlub(s).poziom = 2;
    const pensja = kosztWypozyczenia(s, z) - oplataWypozyczenia(s, z);
    expect(pensja).toBeGreaterThan(0);
    expect(pensja).toBeLessThan(26_000);
  });

  it('zapowiedź zgadza się z prognozą po podpisaniu i po budowie', () => {
    const s = testowaGra('co-jesli-po');
    const k = mojKlub(s);
    k.saldo = 50_000;
    const sztab = coJesli(s, { rocznie: -pensjaRoli('masazysta', k.poziom) });
    expect(zastosujAkcje(s, { typ: 'zatrudnij', rola: 'masazysta' }).blad).toBeNull();
    expect(Math.abs(prognoza(s, k).saldo - sztab.po)).toBeLessThanOrEqual(1);
    const budowa = coJesliBudowa(s)!;
    expect(budowa.rocznie).toBeGreaterThan(0);
    expect(budowa.po).toBeGreaterThan(budowa.przed - 1500);
    k.stadion = 7;
    expect(coJesliBudowa(s)).toBeNull();
  });
});

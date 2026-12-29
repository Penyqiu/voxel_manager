import { describe, expect, it } from 'vitest';
import { AFERY, KALENDARZ, NAWIAZANIA, POPKULTURA, SLEDZTWO, WIESCI } from '../../src/content/nawiazania.ts';
import { ZADANIA } from '../../src/content/zadania.ts';
import { ZDARZENIA } from '../../src/content/zdarzenia.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { definicja, losujZdarzenie, opisSkutku, pasuje, rozstrzygnij, wypelnij } from '../../src/sim/events/zdarzenia.ts';
import { TYGODNI } from '../../src/config/ligi.ts';
import { kartki, sprawdzOsiagniecia } from '../../src/sim/club/kronika.ts';
import type { StanGry } from '../../src/sim/model/typy.ts';
import { tabelaLigi } from '../../src/sim/season/tabela.ts';
import { mojKlub } from '../../src/sim/stan.ts';
import { gra } from '../pomoc/gra.ts';

const suma = (s: StanGry) => s.transakcje.reduce((a, t) => a + t.kwota, 0);
const punkty = (s: StanGry) => tabelaLigi(s, mojKlub(s).poziom).find((w) => w.klub === s.klubGracza)!.punkty;

describe('nawiązania', () => {
  it('mają własne identyfikatory, a każdy wybór działa i mówi, co zrobi', () => {
    const wszystkie = [...ZDARZENIA, ...ZADANIA, ...NAWIAZANIA];
    expect(new Set(wszystkie.map((z) => z.id)).size).toBe(wszystkie.length);
    for (const z of NAWIAZANIA) z.wybory.forEach((w, i) => {
      const s = gra(`naw-${z.id}`);
      mojKlub(s).poziom = z.poziomy[0];
      s.zdarzenie = { id: z.id, zawodnik: mojKlub(s).kadra[3]! };
      expect(definicja(z.id)).toBe(z);
      for (const t of [z.opis, w.epilog]) expect(wypelnij(s, t), z.id).not.toMatch(/[{}]|undefined/);
      for (const x of w.skutki) expect(opisSkutku(s, x), z.id).not.toContain('undefined');
      expect(rozstrzygnij(s, i)).toBeNull();
      expect(suma(s)).toBe(mojKlub(s).saldo);
      odczytaj(zapiszTekst(s));
    });
  });

  it('wydarzenia z epoki trafiają w swój rok i zdarzają się najwyżej raz', () => {
    for (const z of KALENDARZ) {
      const [rok, tydzien] = [z.warunek!.lata![0], z.warunek!.tygodnie![0]];
      let ile = 0;
      for (let i = 0; i < 20; i++) {
        const s = gra(`epoka-${i}`);
        s.sezon.rok = rok;
        let razem = 0;
        for (let t = tydzien; t <= z.warunek!.tygodnie![1]; t++) {
          s.sezon.tydzien = t;
          losujZdarzenie(s);
          if (s.zdarzenie?.id === z.id) razem++;
        }
        expect(razem, z.id).toBeLessThanOrEqual(1);
        ile += razem;
      }
      expect(ile, z.id).toBeGreaterThan(8);
      const s = gra('inny rok');
      s.sezon.rok = z.warunek!.lata![1] + 1;
      s.sezon.tydzien = tydzien;
      expect(pasuje(s, z)).toBe(false);
    }
  });

  it('w B-klasie w 1998 roku nie ma niczego z przyszłości', () => {
    const s = gra('przyszlosc');
    s.sezon.tydzien = 5;
    const dostepne = [...AFERY, ...POPKULTURA].filter((z) => pasuje(s, z)).map((z) => z.id);
    expect(dostepne).toContain('pisklak');
    for (const id of ['plaszcz', 'waz', 'autobus', 'obstawianie']) expect(dostepne).not.toContain(id);
  });

  it('wieści ze świata przychodzą w swoim tygodniu', () => {
    const w = WIESCI[0]!;
    const s = gra('wiesci');
    s.sezon.rok = w.rok;
    s.sezon.tydzien = w.tydzien;
    losujZdarzenie(s);
    expect(s.wiadomosci.some((x) => x.tekst.includes(w.tekst))).toBe(true);
  });
});

describe('lata 1998-2026', () => {
  it('każdy sezon ma własne wydarzenie do rozstrzygnięcia i wieść ze świata', () => {
    for (let rok = 1998; rok <= 2026; rok++) {
      expect(KALENDARZ.some((z) => z.warunek!.lata![0] <= rok && z.warunek!.lata![1] >= rok), `wydarzenie ${rok}`).toBe(true);
      expect(WIESCI.some((w) => w.rok === rok), `wieść ${rok}`).toBe(true);
    }
    for (const w of WIESCI) expect(w.tydzien).toBeLessThan(TYGODNI);
    expect(new Set(WIESCI.map((w) => w.tekst)).size).toBe(WIESCI.length);
  });

  it('kartki pokazują tylko to, co już było, z naszym wydarzeniem w jego sezonie', () => {
    const s = gra('kartki');
    s.sezon.rok = 2003;
    s.sezon.tydzien = 5;
    s.ostatnieZdarzenia['blond'] = 1998 * TYGODNI + 2;
    const k = kartki(s);
    expect(k.map((x) => x.rok)).toEqual([2002, 2001, 2000, 1999, 1998]);
    expect(k.at(-1)!.wpisy.filter((w) => w.nasze)).toEqual([{ tydzien: 2, tekst: 'Cała drużyna na blond', nasze: true }]);
  });
});

describe('afera sędziowska', () => {
  it('bez śladów śledztwo nie przychodzi, a z nimi w końcu tak', () => {
    const tygodnie = (slady: number) => {
      let ile = 0;
      for (let i = 0; i < 300; i++) {
        const s = gra(`sl-${i % 5}`);
        s.sezon.rok = 2020 + i;
        s.sezon.tydzien = 6;
        s.afera.slady = slady;
        losujZdarzenie(s);
        if (s.zdarzenie?.id === SLEDZTWO.id) ile++;
      }
      return ile;
    };
    expect(tygodnie(0)).toBe(0);
    const [jeden, trzy] = [tygodnie(1), tygodnie(3)];
    expect(jeden).toBeGreaterThan(2);
    expect(trzy).toBeGreaterThan(jeden);
  });

  it('łapówka pomaga w meczu i zostawia ślad, a przyznanie się odejmuje punkty', () => {
    const s = gra('lapowka');
    s.zdarzenie = { id: 'golibroda' };
    rozstrzygnij(s, 0);
    expect(s.efekty.sila).toBe(4);
    expect(s.afera.slady).toBe(1);
    const przed = punkty(s);
    s.zdarzenie = { id: 'sledztwo' };
    rozstrzygnij(s, 0);
    expect(s.afera.slady).toBe(0);
    expect(punkty(s)).toBe(przed - 3);
    expect(suma(s)).toBe(mojKlub(s).saldo);
    expect(tabelaLigi(s, 1).every((w) => w.punkty === 0)).toBe(true);
    odczytaj(zapiszTekst(s));
  });

  it('zgłoszenie daje osiągnięcie, a dwadzieścia nawiązań drugie', () => {
    const s = gra('uczciwy');
    s.zdarzenie = { id: 'golibroda' };
    rozstrzygnij(s, 2);
    NAWIAZANIA.slice(1, 20).forEach((z) => { s.ostatnieZdarzenia[z.id] = 1; });
    sprawdzOsiagniecia(s);
    const ma = () => s.osiagniecia.map((o) => o.id);
    expect(ma()).toContain('czysteRece');
    expect(ma()).not.toContain('epoka');
    s.ostatnieZdarzenia[NAWIAZANIA[20]!.id] = 1;
    sprawdzOsiagniecia(s);
    expect(ma()).toContain('epoka');
  });
});

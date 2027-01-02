import { NOWE_NAGLOWKI, SMACZKI, WIESCI_KRAJOW } from '../../src/content/nawiazaniaZagraniczne.ts';
import { describe, expect, it } from 'vitest';
import { rozsadny, testowaGra } from '../../scripts/automat.ts';
import { JEZYK, NEGOCJACJE } from '../../src/config/zagranica.ts';
import { PUCHAR } from '../../src/config/klub.ts';
import { LIGI, TYGODNI } from '../../src/config/ligi.ts';
import { ZDARZENIA_ZAGRANICZNE, TYLKO_W_KRAJU } from '../../src/content/zdarzeniaZagraniczne.ts';
import { KRAJE } from '../../src/content/zagranica.ts';
import { trescProsby } from '../../src/sim/club/prosby.ts';
import { nowiSponsorzy } from '../../src/sim/club/sponsorzy.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { gazetaKlubu, jezyk, kosztLekcji, zrozumienie } from '../../src/sim/club/jezyk.ts';
import { celPo, granicaPrezesa, propozycja, zwyklyCel } from '../../src/sim/club/negocjacje.ts';
import { pogodaMeczu } from '../../src/sim/club/finanse.ts';
import { definicja, losujZdarzenie, opisSkutku, pasuje, rozstrzygnij, wypelnij } from '../../src/sim/events/zdarzenia.ts';
import { KRAJE_ID, type Kraj, type StanGry, type WarunkiPracy } from '../../src/sim/model/typy.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { nazwaPucharu } from '../../src/sim/season/puchar.ts';
import { rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import { trenerRywala } from '../../src/sim/season/trenerzy.ts';
import { mojKlub } from '../../src/sim/stan.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';

const zOferta = (seed: string, kraj: Kraj, renoma = 40): StanGry => {
  const s = testowaGra(seed);
  s.renoma = renoma;
  s.ekrany = [{ typ: 'propozycje', rok: 1998, klub: '', poziom: 8, oferty: [{ klub: 84, kraj, nazwa: 'X', poziom: 6, sila: 1, miejsce: 5, mnoznik: 1.2 }] }];
  return s;
};
const zaGranica = (seed: string, kraj: Kraj): StanGry => {
  const s = zOferta(seed, kraj);
  expect(zastosujAkcje(s, { typ: 'przyjmijPropozycje', nr: 0 }).blad).toBeNull();
  return s;
};
const popros = (s: StanGry, warunki: WarunkiPracy, nr: number | null = 0) => zastosujAkcje(s, { typ: 'negocjujPrace', nr, warunki }).blad;
const oferta = (s: StanGry) => { const e = s.ekrany[0]!; if (e.typ !== 'propozycje') throw new Error('brak propozycji'); return e.oferty[0]!; };

describe('puchar krajowy', () => {
  it('łączy obie ligi i ma zwycięzcę po czterech rundach', () => {
    for (const kraj of ['czechy', 'hiszpania'] as const) {
      const s = zaGranica(`puchar-${kraj}`, kraj);
      const r = nowyRng(3);
      expect(nazwaPucharu(s)).toBe(KRAJE[kraj].puchar);
      while (s.sezon.tydzien <= PUCHAR.tygodnie.at(-1)!) { rozsadny(s, r); expect(rozegrajTydzien(s)).toBeNull(); s.ekrany = []; }
      const p = s.puchar!;
      expect([1, 2, 3, 4].map((n) => p.mecze.filter((m) => m.kolejka === n).length)).toEqual([8, 4, 2, 1]);
      const start = p.mecze.filter((m) => m.kolejka === 1).flatMap((m) => [m.dom, m.gosc]);
      expect(new Set(start).size).toBe(16);
      expect(new Set(start.map((id) => s.kluby[id - 1]!.poziom)).size).toBe(2);
      const cwierc = p.mecze.filter((m) => m.kolejka === 2).flatMap((m) => [m.dom, m.gosc]);
      expect(new Set(cwierc).size).toBe(8);
      expect(p.zwyciezca).toBeGreaterThan(80);
      expect(odczytaj(zapiszTekst(s)).puchar).toEqual(p);
    }
  });
});

describe('negocjacje pracy', () => {
  it('prezes zgadza się do swojej granicy, a ustalenia obowiązują po podpisie', () => {
    const s = zOferta('umowa', 'norwegia', 90);
    expect(granicaPrezesa(s, propozycja(s, 0)!)).toBeGreaterThan(NEGOCJACJE.cena[1]! * 2);
    const zwykly = zwyklyCel(s, propozycja(s, 0)!);
    const cel = celPo(zwykly, -1) !== zwykly ? -1 : 0;
    expect(popros(s, { pensja: 1, budzet: 1, cel })).toBeNull();
    expect(oferta(s).rozmowa).toMatchObject({ odpowiedz: 'zgoda', proby: 1 });
    expect(popros(s, { pensja: 3, budzet: 3, cel: 0 })).toBe('Wszystko już ustalone.');
    expect(zastosujAkcje(s, { typ: 'przyjmijPropozycje', nr: 0 }).blad).toBeNull();
    expect(s.portfel.mnoznik).toBeCloseTo(1.2 + NEGOCJACJE.pensja[1]!);
    if (cel) expect(s.cel.miejsce).toBe(celPo(zwykly, cel));
    expect(s.transakcje.some((x) => x.opis === 'Budżet obiecany przez prezesa' && x.kwota > 0)).toBe(true);
    expect(() => odczytaj(zapiszTekst(s))).not.toThrow();
  });
  it('trzy odmowy albo bezczelna prośba kończą rozmowę', () => {
    const s = zOferta('odmowa', 'niemcy', 0);
    expect(popros(s, { pensja: 0, budzet: 0, cel: 0 })).not.toBeNull();
    expect(popros(s, { pensja: 9, budzet: 0, cel: 0 })).not.toBeNull();
    for (const odp of ['blisko', 'daleko', 'koniec']) {
      expect(popros(s, { pensja: 2, budzet: 1, cel: 0 })).toBeNull();
      expect(oferta(s).rozmowa!.odpowiedz === 'koniec').toBe(odp === 'koniec');
    }
    expect(zastosujAkcje(s, { typ: 'przyjmijPropozycje', nr: 0 }).blad).not.toBeNull();
    const b = zOferta('bezczelny', 'niemcy', 0);
    expect(popros(b, { pensja: 3, budzet: 3, cel: 0 })).toBeNull();
    expect(oferta(b).rozmowa).toMatchObject({ odpowiedz: 'koniec', proby: 1 });
  });
  it('działa też przy zimowym telefonie, a odmowa zostawia pracę', () => {
    const s = testowaGra('telefon');
    s.renoma = 0;
    s.ofertaPracy = { klub: 60, mnoznik: 1 };
    expect(popros(s, { pensja: 3, budzet: 3, cel: 0 }, null)).toBeNull();
    expect(s.ofertaPracy).toBeNull();
    s.ofertaPracy = { klub: 60, mnoznik: 1 };
    s.renoma = 100;
    expect(popros(s, { pensja: 1, budzet: 1, cel: 0 }, null)).toBeNull();
    expect(zastosujAkcje(s, { typ: 'przyjmijPrace' }).blad).toBeNull();
    expect(s.klubGracza).toBe(60);
    expect(s.portfel.mnoznik).toBeCloseTo(1 + NEGOCJACJE.pensja[1]!);
  });
  it('bez rozmów wszystko zostaje jak dotąd', () => {
    const s = zOferta('bez', 'wlochy');
    const cel = zwyklyCel(s, propozycja(s, 0)!);
    zastosujAkcje(s, { typ: 'przyjmijPropozycje', nr: 0 });
    expect(s.portfel.mnoznik).toBe(1.2);
    expect(cel).toBeGreaterThanOrEqual(2);
    expect(s.transakcje.some((x) => x.opis.startsWith('Budżet obiecany'))).toBe(false);
  });
});

describe('język i miejscowe życie', () => {
  it('lekcje uczą szybciej, kosztują i wzmacniają rozmowę w przerwie', () => {
    const graj = (lekcje: boolean) => {
      const s = zaGranica('lekcje', 'turcja');
      s.portfel.gotowka = 100_000;
      if (lekcje) expect(zastosujAkcje(s, { typ: 'ustawLekcje', tak: true }).blad).toBeNull();
      const r = nowyRng(1);
      for (let i = 0; i < 8; i++) { rozsadny(s, r); s.zdarzenie = null; rozegrajTydzien(s); }
      return s;
    };
    const [bez, z] = [graj(false), graj(true)];
    expect(jezyk(bez)).toBeGreaterThan(JEZYK.start.turcja);
    expect(jezyk(z)).toBeGreaterThan(jezyk(bez) + 10);
    expect(zrozumienie(z)).toBeGreaterThan(zrozumienie(bez));
    expect(z.portfel.gotowka).toBeLessThan(bez.portfel.gotowka);
    expect(bez.wiadomosci.some((w) => w.tekst.startsWith(KRAJE.turcja.gazeta))).toBe(true);
  });
  it('w kraju języka się nie uczymy, a słowa działają w całości', () => {
    const s = testowaGra('dom');
    expect(zrozumienie(s)).toBe(1);
    expect(gazetaKlubu(s)).toBe('Głos Gminy');
    expect(zastosujAkcje(s, { typ: 'ustawLekcje', tak: true }).blad).not.toBeNull();
  });
  it('pusty portfel przerywa lekcje', () => {
    const s = zaGranica('pusty', 'norwegia');
    s.portfel.gotowka = kosztLekcji(s);
    zastosujAkcje(s, { typ: 'ustawLekcje', tak: true });
    s.portfel.gotowka = 0;
    s.portfel.mnoznik = 0;
    rozegrajTydzien(s);
    expect(s.lekcje).toBe(false);
  });
  it('każdy kraj ma własne wydarzenia i nagłówki, a wszystkie skutki dają się opisać', () => {
    const s = zaGranica('opisy', 'szkocja');
    expect(new Set(ZDARZENIA_ZAGRANICZNE.map((x) => x.id)).size).toBe(ZDARZENIA_ZAGRANICZNE.length);
    for (const k of KRAJE_ID) {
      expect(ZDARZENIA_ZAGRANICZNE.filter((x) => x.warunek?.kraj === k).length, k).toBe(10);
      expect(new Set([...KRAJE[k].naglowki, ...NOWE_NAGLOWKI[k]]).size, k).toBe(10);
    }
    for (const id of TYLKO_W_KRAJU) expect(definicja(id), id).toBeDefined();
    // Z pustego portfela nic nie ubywa, więc opis byłby pusty.
    s.portfel.gotowka = 100_000;
    s.zdarzenie = { id: 'szkocja-potwor', zawodnik: mojKlub(s).kadra[0]! };
    for (const x of ZDARZENIA_ZAGRANICZNE) for (const w of x.wybory) for (const q of w.skutki) expect(opisSkutku(s, q), x.id).toBeTruthy();
  });
  it('wydarzenia innych krajów i czysto polskie nie zdarzają się za granicą, a miejscowe w Polsce', () => {
    const widziane = (s: StanGry): Set<string> => {
      const r = nowyRng(2);
      const ids = new Set<string>();
      for (let i = 0; i < 52; i++) { if (s.zdarzenie) ids.add(s.zdarzenie.id); rozsadny(s, r); rozegrajTydzien(s); s.ekrany = s.ekrany.filter((e) => e.typ === 'zwolnienie'); if (s.ekrany.length) break; }
      return ids;
    };
    const obce = widziane(zaGranica('szkot', 'szkocja'));
    const miejscowe = new Set(ZDARZENIA_ZAGRANICZNE.map((x) => x.id));
    expect([...obce].filter((id) => miejscowe.has(id)).length).toBeGreaterThan(0);
    for (const id of obce) { expect(TYLKO_W_KRAJU.has(id), id).toBe(false); expect(definicja(id)!.warunek?.kraj ?? 'szkocja').toBe('szkocja'); }
    for (const id of widziane(testowaGra('polak'))) expect(miejscowe.has(id), id).toBe(false);
  });
  it('na południu nie pada śnieg, a w Norwegii pada', () => {
    const snieg = (kraj: Kraj) => {
      const s = zaGranica(`klimat-${kraj}`, kraj);
      let n = 0;
      for (let rok = 1998; rok < 2028; rok++) for (let t = 1; t <= 40; t++) if (pogodaMeczu({ ...s, sezon: { ...s.sezon, rok } }, t, 84) === 'snieg') n++;
      return n;
    };
    expect(snieg('hiszpania')).toBe(0);
    expect(snieg('turcja')).toBe(0);
    expect(snieg('norwegia')).toBeGreaterThan(20);
  });
  it('trener rywala i prezes są stamtąd', () => {
    const s = zaGranica('ludzie', 'wlochy');
    expect(KRAJE.wlochy.nazwiska.some((n) => trenerRywala(s, 90).nazwa.endsWith(n))).toBe(true);
    expect(KRAJE.wlochy.nazwiska.some((n) => s.prezes.nazwa.endsWith(n))).toBe(true);
    expect(LIGI[mojKlub(s).poziom]).toBeDefined();
  });
});

describe('nawiązania dla każdego kraju', () => {
  it('sponsorzy, prośby i wieści są miejscowe', () => {
    for (const k of KRAJE_ID) {
      const s = zaGranica(`smaczki-${k}`, k);
      nowiSponsorzy(s);
      expect(new Set(SMACZKI[k].firmy).size, k).toBe(10);
      for (const o of s.ofertySponsorow) expect(SMACZKI[k].firmy, k).toContain(o.firma);
      expect(trescProsby(s, 'swiniobicie').tytul).toBe(SMACZKI[k].zamiastSwiniobicia.tytul);
      expect(WIESCI_KRAJOW.filter((w) => w.kraj === k).length, k).toBeGreaterThanOrEqual(7);
      for (const w of WIESCI_KRAJOW.filter((x) => x.kraj === k)) {
        expect(w.tydzien).toBeLessThan(TYGODNI);
        s.sezon.rok = w.rok; s.sezon.tydzien = w.tydzien; s.wiadomosci = [];
        losujZdarzenie(s);
        expect(s.wiadomosci.map((x) => x.tekst)).toContain(`${KRAJE[k].gazeta}: ${w.tekst}`);
      }
    }
    expect(trescProsby(testowaGra('w kraju'), 'swiniobicie').tytul).toBe('Świniobicie u teścia');
  });
  it('wydarzenie nie wyprzedza tego, o czym mówi', () => {
    const s = zaGranica('przed-czasem', 'hiszpania');
    s.sezon.rok = 2014;
    expect(pasuje(s, definicja('hiszpania-faks')!)).toBe(false);
    s.sezon.rok = 2015;
    expect(pasuje(s, definicja('hiszpania-faks')!)).toBe(true);
  });
  it('każdy wybór działa, a tekst nie ma pustych miejsc', () => {
    for (const x of ZDARZENIA_ZAGRANICZNE.filter((y) => y.warunek?.kraj)) x.wybory.forEach((w, i) => {
      const s = zaGranica(`wybor-${x.id}`, x.warunek!.kraj!);
      s.portfel.gotowka = 100_000;
      s.zdarzenie = { id: x.id, zawodnik: mojKlub(s).kadra[3]! };
      for (const t of [x.opis, w.tekst, w.epilog]) expect(wypelnij(s, t), x.id).not.toMatch(/[{}]|undefined/);
      expect(rozstrzygnij(s, i), x.id).toBeNull();
    });
  });
});

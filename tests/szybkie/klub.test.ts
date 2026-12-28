import { describe, expect, it } from 'vitest';
import { FINANSE, ROZBUDOWY, TRANSFERY } from '../../src/config/klub.ts';
import { LIGI } from '../../src/config/ligi.ts';
import { frekwencja, naWynajetym, progBankructwa, przewagaGospodarza, stadionMeczowy, zakresCeny } from '../../src/sim/club/finanse.ts';
import { cenaKlubu, noweOferty, oczekiwania, odpowiedzNaOferte, przedzial, wartosc, zlozOferte } from '../../src/sim/club/transfery.ts';
import { przeszkodaBudowy, tydzienBudowy, zacznijBudowe } from '../../src/sim/club/stadion.ts';
import { rozwinZawodnika } from '../../src/sim/club/trening.ts';
import { nowyZawodnik, silaZawodnika } from '../../src/sim/model/zawodnik.ts';
import { CECHY, POZIOMY, type Poziom, type StanGry } from '../../src/sim/model/typy.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { ksieguj, mojKlub, mojaKadra, zmienMorale } from '../../src/sim/stan.ts';
import { definicja, pasuje, rozstrzygnij } from '../../src/sim/events/zdarzenia.ts';
import { ZDARZENIA } from '../../src/content/zdarzenia.ts';
import { losowy, rozsadny } from '../../scripts/automat.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import { gra } from '../pomoc/gra.ts';

const suma = (s: StanGry) => s.transakcje.reduce((a, t) => a + t.kwota, 0);

describe('finanse', () => {
  it('suma transakcji zawsze równa się saldu', () => {
    for (const g of [rozsadny, losowy]) {
      const s = gra('kasa');
      const r = nowyRng(3);
      for (let i = 0; i < 25; i++) {
        g(s, r);
        zastosujAkcje(s, { typ: 'rozegrajKolejke' });
        expect(suma(s)).toBe(mojKlub(s).saldo);
        expect(Number.isInteger(mojKlub(s).saldo)).toBe(true);
      }
    }
  });
  it('w B-klasie bilet kosztuje 3-10 zł, a za drogi odstrasza', () => {
    expect(zakresCeny(8)).toEqual([3, 10]);
    const k = mojKlub(gra('bilet'));
    const widzow = (cena: number) => frekwencja({ ...k, cenaBiletu: cena }, { miejsce: 5, miejsceRywala: 5, pogoda: 'chmury' });
    expect(widzow(3)).toBeGreaterThan(widzow(5));
    expect(widzow(10)).toBeLessThan(widzow(5) / 3);
    // Najlepsza cena leży wewnątrz zakresu, a nie na jego brzegu.
    const przychod = [3, 4, 5, 6, 7, 8, 9, 10].map((c) => widzow(c) * (c + 1));
    expect(przychod.indexOf(Math.max(...przychod))).toBeGreaterThan(0);
    expect(przychod.indexOf(Math.max(...przychod))).toBeLessThan(6);
  });
  it('stawki lig składają się na założony przychód', () => {
    for (const p of POZIOMY) {
      const l = LIGI[p];
      const przychod = l.widzow * 9 * (l.bilet + l.kielbaski) + l.sponsor + l.dotacja + l.telewizja;
      expect(Math.abs(przychod / l.przychod - 1)).toBeLessThan(0.05);
    }
  });
  it('próg bankructwa skaluje się z ligą', () => {
    expect(progBankructwa(8)).toBe(FINANSE.prog);
    for (let p = 1; p < 8; p++) expect(progBankructwa(p as Poziom)).toBeLessThan(progBankructwa((p + 1) as Poziom));
  });
});

describe('stadion', () => {
  it('siedem rozbudów w stałej kolejności, każda zmienia liczby', () => {
    const s = gra('stadion');
    const k = mojKlub(s);
    expect(ROZBUDOWY.map((r) => r.koszt)).toEqual([1500, 8000, 15000, 40000, 150000, 600000, 2500000]);
    ksieguj(s, k, 5_000_000, 'zdarzenie', 'test');
    const widzow = () => frekwencja(k, { miejsce: 5, miejsceRywala: 5, pogoda: 'deszcz' });
    for (let i = 0; i < 7; i++) {
      const przed = widzow();
      expect(zacznijBudowe(s, k)).toBeNull();
      expect(przeszkodaBudowy(k)).toContain('Trwa budowa');
      for (let t = 0; t < ROZBUDOWY[i]!.tygodnie; t++) { expect(k.stadion).toBe(i); tydzienBudowy(s, k); }
      expect(k.stadion).toBe(i + 1);
      expect(widzow()).toBeGreaterThan(przed);
    }
    expect(przeszkodaBudowy(k)).toContain('wszystkie');
    expect(przewagaGospodarza(k)).toBe(4);
  });
  it('bez wymaganej rozbudowy klub gra na wynajętym i traci przewagę', () => {
    const k = mojKlub(gra('wynajem'));
    expect(naWynajetym(k)).toBe(false);
    expect(przewagaGospodarza(k)).toBe(2);
    k.poziom = 5;
    expect(naWynajetym(k)).toBe(true);
    expect(przewagaGospodarza(k)).toBe(0);
    expect(stadionMeczowy(k)).toBe(3);
  });
});

describe('trening', () => {
  it('po 6 tygodniach jednego treningu trend jest widoczny', () => {
    const z = nowyZawodnik(nowyRng(1), 1, { pozycja: 'NA', sila: 38, potencjal: 48, wiek: 20, poziom: 8, rok: 1998 });
    const przed = { ...z.cechy };
    const sila = silaZawodnika(z);
    for (let i = 0; i < 6; i++) rozwinZawodnika(z, 'atak', 90, true);
    expect(z.cechy.strzal - przed.strzal).toBeGreaterThan(1.5);
    expect(z.cechy.strzal - przed.strzal).toBeGreaterThan((z.cechy.szybkosc - przed.szybkosc) * 3);
    expect(silaZawodnika(z)).toBeGreaterThan(sila + 1);
  });
  it('po trzydziestce spada szybkość, a potencjał jest granicą', () => {
    const z = nowyZawodnik(nowyRng(2), 1, { pozycja: 'OB', sila: 50, wiek: 34, poziom: 8, rok: 1998 });
    const przed = { ...z.cechy };
    for (let i = 0; i < 26; i++) rozwinZawodnika(z, 'obrona', 90, true);
    expect(przed.szybkosc - z.cechy.szybkosc).toBeGreaterThan(przed.technika - z.cechy.technika);
    for (const c of CECHY) expect(z.cechy[c]).toBeLessThanOrEqual(przed[c] + 0.5);
  });
});

describe('transfery', () => {
  const kandydat = (s: StanGry) => s.lista.map((id) => s.zawodnicy[id]!).filter((z) => z.klubId !== null)
    .find((z) => odpowiedzNaOferte(s, { zawodnik: z.id, kwota: cenaKlubu(s, z), zaplata: oczekiwania(s, z, false), sezony: 1, obietnica: false }).zgoda)!;
  it('lista ma 15-25 zawodników, a typowe kwoty w B-klasie to 200-3000 zł', () => {
    const kwoty: number[] = [];
    for (let i = 0; i < 12; i++) {
      const s = gra(`lista${i}`);
      expect(s.lista.length).toBeGreaterThanOrEqual(15);
      expect(s.lista.length).toBeLessThanOrEqual(25);
      kwoty.push(...s.lista.map((id) => s.zawodnicy[id]!).filter((z) => z.klubId !== null).map((z) => cenaKlubu(s, z)));
    }
    expect(kwoty.filter((k) => k >= 200 && k <= 3000).length / kwoty.length).toBeGreaterThan(0.8);
  });
  it('klub i zawodnik odmawiają osobno, każdy z powodem', () => {
    const s = gra('odmowa');
    ksieguj(s, mojKlub(s), 50_000, 'zdarzenie', 'test');
    const z = kandydat(s);
    const o = { zawodnik: z.id, kwota: cenaKlubu(s, z), zaplata: oczekiwania(s, z, false), sezony: 1 as const, obietnica: false };
    const slaba = odpowiedzNaOferte(s, { ...o, kwota: 10 });
    expect([slaba.zgoda, slaba.klub.includes('Za mało')]).toEqual([false, true]);
    const skapa = odpowiedzNaOferte(s, { ...o, zaplata: 0 });
    expect([skapa.zgoda, skapa.zawodnik.includes('Oczekuję')]).toEqual([false, true]);
    const stary = s.kluby[z.klubId! - 1]!;
    const [saldo, saldoStarego] = [mojKlub(s).saldo, stary.saldo];
    expect(zlozOferte(s, o)).toMatchObject({ zgoda: true });
    expect(mojKlub(s).kadra).toContain(z.id);
    expect(stary.kadra).not.toContain(z.id);
    expect(mojKlub(s).saldo).toBe(saldo - o.kwota - o.zaplata);
    expect(stary.saldo).toBe(saldoStarego + o.kwota);
  });
  it('poza oknem można brać tylko wolnych', () => {
    const s = gra('okno');
    ksieguj(s, mojKlub(s), 50_000, 'zdarzenie', 'test');
    const z = kandydat(s);
    s.sezon.tydzien = 5;
    expect(zlozOferte(s, { zawodnik: z.id, kwota: 9000, zaplata: 9000, sezony: 1, obietnica: false })).toHaveProperty('blad');
    const wolny = s.lista.map((id) => s.zawodnicy[id]!).find((x) => x.klubId === null && silaZawodnika(x) < 44)!;
    expect(zlozOferte(s, { zawodnik: wolny.id, kwota: 0, zaplata: 9000, sezony: 1, obietnica: false })).toMatchObject({ zgoda: true });
  });
  it('przedział cech zawiera prawdę i zwęża się z wiedzą', () => {
    const s = gra('wiedza');
    const z = s.zawodnicy[s.lista.at(-1)!]!;
    const szer: number[] = [];
    for (const w of [0, 1, 2]) {
      s.wiedza[z.id] = w;
      const [a, b] = przedzial(s, z, z.cechy.podania, 'podania');
      expect(a).toBeLessThanOrEqual(Math.ceil(z.cechy.podania));
      expect(b).toBeGreaterThanOrEqual(Math.floor(z.cechy.podania));
      szer.push(b - a);
    }
    expect(szer[0]).toBeGreaterThan(szer[1]!);
    expect(szer[1]).toBeGreaterThan(szer[2]!);
  });
  it('wartość rośnie z siłą, a maleje z wiekiem i krótszą umową', () => {
    const z = nowyZawodnik(nowyRng(1), 1, { pozycja: 'PO', sila: 70, potencjal: 70, wiek: 26, poziom: 3, rok: 1998 });
    z.kontrakt.doSezonu = 2000;
    const w = wartosc(z, 3, 1998);
    expect(wartosc({ ...z, wiek: 34 }, 3, 1998)).toBeLessThan(w / 2);
    expect(wartosc({ ...z, kontrakt: { pensja: 0, doSezonu: 1998 } }, 3, 1998)).toBeLessThan(w);
    const lepszy = nowyZawodnik(nowyRng(1), 1, { pozycja: 'PO', sila: 76, potencjal: 76, wiek: 26, poziom: 3, rok: 1998 });
    lepszy.kontrakt.doSezonu = 2000;
    expect(wartosc(lepszy, 3, 1998)).toBeGreaterThan(w * 1.5);
  });
  it('oferta za zawodnika nic nie zmienia bez zgody gracza i blokuje tydzień', () => {
    const s = gra('oferta');
    for (const z of mojaKadra(s)) z.naSprzedaz = true;
    for (let i = 0; i < 50 && !s.oferty.length; i++) noweOferty(s);
    const o = s.oferty[0]!;
    s.zdarzenie = null;
    expect(mojKlub(s).kadra).toContain(o.zawodnik);
    expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toContain('oferty');
    const saldo = mojKlub(s).saldo;
    expect(zastosujAkcje(s, { typ: 'odpowiedzNaOferte', oferta: o.id, zgoda: true }).blad).toBeNull();
    expect(mojKlub(s).kadra).not.toContain(o.zawodnik);
    expect(mojKlub(s).saldo).toBe(saldo + o.kwota);
  });
  it('złamana obietnica psuje morale, dotrzymana je poprawia', () => {
    const wynik = (gra1: boolean) => {
      const s = gra('obietnica');
      const k = mojKlub(s);
      const z = s.zawodnicy[gra1 ? k.taktyka.sklad[2]! : k.taktyka.lawka[3]!]!;
      z.obietnica = { typ: 'sklad', mecze: TRANSFERY.obietnicaMeczow - 1, wystepy: gra1 ? 6 : 0 };
      zmienMorale(z, 60 - z.morale);
      s.zdarzenie = null;
      s.oferty = [];
      s.sezon.tydzien = 3;
      k.trening = 'obrona';
      expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toBeNull();
      return z;
    };
    expect(wynik(false).chceOdejsc).toBe(true);
    expect(wynik(true).chceOdejsc).toBe(false);
  });
});

describe('zdarzenia', () => {
  it('jest 15 zdarzeń niskich lig i co najmniej 10 dla poziomów 5-1, każde z 2-3 wyborami', () => {
    expect(ZDARZENIA.filter((z) => z.poziomy[0] === 8 && z.poziomy[1] > 1)).toHaveLength(15);
    // Zdarzenia z szatni zależą od charakterów i relacji, więc działają we wszystkich ligach.
    expect(ZDARZENIA.filter((z) => z.poziomy[0] === 8 && z.poziomy[1] === 1)).toHaveLength(4);
    expect(ZDARZENIA.filter((z) => z.poziomy[0] === 5 && z.poziomy[1] === 1).length).toBeGreaterThanOrEqual(10);
    expect(new Set(ZDARZENIA.map((z) => z.id)).size).toBe(ZDARZENIA.length);
    for (const z of ZDARZENIA) expect([2, 3]).toContain(z.wybory.length);
  });
  it('każdy wybór każdego zdarzenia da się rozstrzygnąć', () => {
    for (const z of ZDARZENIA) z.wybory.forEach((_, i) => {
      const s = gra(`zd-${z.id}`);
      const k = mojKlub(s);
      k.poziom = z.poziomy[0];
      const [a, b] = [k.kadra[4]!, k.kadra[5]!];
      s.zdarzenie = { id: z.id, zawodnik: a, zawodnik2: b };
      expect(rozstrzygnij(s, i)).toBeNull();
      expect(s.zdarzenie).toBeNull();
      expect(suma(s)).toBe(k.saldo);
    });
  });
  it('to samo zdarzenie nie wraca przez 10 tygodni, a tydzień ma najwyżej jedno', () => {
    const s = gra('powrot');
    const kiedy = new Map<string, number>();
    let ile = 0;
    for (let i = 0; i < 100; i++) {
      if (s.zdarzenie) {
        ile++;
        const teraz = s.sezon.rok * 26 + s.sezon.tydzien;
        const ostatnio = kiedy.get(s.zdarzenie.id);
        if (ostatnio !== undefined) expect(teraz - ostatnio).toBeGreaterThanOrEqual(10);
        kiedy.set(s.zdarzenie.id, teraz);
      }
      rozsadny(s, nowyRng(i));
      zastosujAkcje(s, { typ: 'rozegrajKolejke' });
      while (s.ekrany.length) zastosujAkcje(s, { typ: 'zamknijEkran' });
    }
    expect(ile).toBeGreaterThan(30);
    expect(ile).toBeLessThan(65);
    expect(pasuje(s, definicja('telewizja'))).toBe(false);
  });
});

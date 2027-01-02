import { describe, expect, it } from 'vitest';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { kariera, rozsadny, testowaGra, zamknijEkrany } from '../../scripts/automat.ts';
import { LIGI } from '../../src/config/ligi.ts';
import { POZIOM_KRAJU } from '../../src/config/zagranica.ts';
import { PYTANIA_KONFERENCJI } from '../../src/content/konferencja.ts';
import { REALIA } from '../../src/content/miejscowe.ts';
import { ZDARZENIA } from '../../src/content/zdarzenia.ts';
import { poMiejscowemu, tutejsze } from '../../src/sim/club/miejscowe.ts';
import { KRAJE } from '../../src/content/zagranica.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { ofertyPoSezonie } from '../../src/sim/club/praca.ts';
import { silaKlubu } from '../../src/sim/club/transfery.ts';
import { KRAJE_ID, POZIOMY, type Kraj, type OfertaPoSezonie, type StanGry } from '../../src/sim/model/typy.ts';
import { klubyWTle, ligiKraju, mistrzKraju, poziomWTle, silaZagraniczna, tabelaKraju, tabelaWTle } from '../../src/sim/season/zagranica.ts';
import { miejsceKlubu, tabelaKlubu, tabelaLigi } from '../../src/sim/season/tabela.ts';
import { rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import { klub, ksieguj, mojKlub, wiadomosc } from '../../src/sim/stan.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';

const oferta = (s: StanGry, kraj: Kraj | undefined, id: number): OfertaPoSezonie => ({ klub: id, ...(kraj && { kraj }), nazwa: 'X', poziom: kraj ? poziomWTle(s, kraj, id, s.sezon.rok) : klub(s, id).poziom, sila: 1, miejsce: 1, mnoznik: 1.4 });
function przejdz(s: StanGry, kraj: Kraj | undefined, id: number): void {
  s.ekrany = [{ typ: 'propozycje', rok: s.sezon.rok, klub: '', poziom: 8, oferty: [oferta(s, kraj, id)] }];
  expect(zastosujAkcje(s, { typ: 'przyjmijPropozycje', nr: 0 }).blad).toBeNull();
}
function sezon(s: StanGry): void {
  const r = nowyRng(5);
  const { rok } = s.sezon;
  while (s.sezon.rok === rok) { rozsadny(s, r); expect(rozegrajTydzien(s)).toBeNull(); }
}
const zdrowy = (s: StanGry) => odczytaj(zapiszTekst(s));

describe('ligi w tle', () => {
  it('mają komplet zmyślonych klubów bez powtórek', () => {
    for (const k of KRAJE_ID) expect(new Set(KRAJE[k].kluby).size, k).toBe(20);
    expect(new Set(KRAJE_ID.flatMap((k) => KRAJE[k].kluby)).size).toBe(160);
  });
  it('tabela jest powtarzalna, rośnie z tygodniami i nie zmienia stanu gry', () => {
    const s = testowaGra('tlo');
    const przed = JSON.stringify(s);
    for (const k of KRAJE_ID) {
      expect(tabelaKraju(s, k).every((w) => w.mecze === 0)).toBe(true);
      const t = tabelaWTle(s, k, 2003);
      expect(t).toEqual(tabelaWTle(s, k, 2003));
      expect(t.every((w) => w.mecze === 18)).toBe(true);
      expect(t.reduce((a, w) => a + w.goleZa - w.golePrzeciw, 0)).toBe(0);
      expect(tabelaWTle(s, k, 2003, POZIOM_KRAJU[k], 7).every((w) => w.mecze === 4)).toBe(true);
    }
    expect(JSON.stringify(s)).toBe(przed);
  });
  it('gole są jak w piłce, a silniejszy zwykle jest wyżej', () => {
    let [gole, mecze, dobrze] = [0, 0, 0];
    const s = testowaGra('gole');
    for (let rok = 1998; rok < 2038; rok++) {
      const t = tabelaWTle(s, 'wlochy', rok);
      gole += t.reduce((a, w) => a + w.goleZa, 0); mecze += 90;
      const sila = (i: number) => silaZagraniczna(s, 'wlochy', t[i]!.klub, rok);
      if (sila(0) + sila(1) + sila(2) > sila(7) + sila(8) + sila(9)) dobrze++;
    }
    expect(gole / mecze).toBeGreaterThan(2.2);
    expect(gole / mecze).toBeLessThan(3.2);
    expect(dobrze).toBeGreaterThan(32);
    expect(new Set(Array.from({ length: 20 }, (_, i) => mistrzKraju(testowaGra('gole'), 'wlochy', 1998 + i))).size).toBeGreaterThan(2);
  });
});

describe('praca za granicą', () => {
  it('klub, sezon, mistrz, przeprowadzka do innego kraju i powrót', () => {
    const s = testowaGra('emigrant');
    s.renoma = 60;
    sezon(s);
    przejdz(s, 'czechy', 83);
    expect(s.kluby).toHaveLength(100);
    expect(s.sezon.mecze).toHaveLength(900);
    expect(new Set(s.sezon.mecze.map((m) => m.id)).size).toBe(900);
    expect(mojKlub(s)).toMatchObject({ id: 83, zagranica: 'czechy', poziom: 6 });
    expect(Math.abs(silaKlubu(s, mojKlub(s)) - silaZagraniczna(s, 'czechy', 83, s.sezon.rok))).toBeLessThan(0.5);
    expect(s.puchar!.mecze.length).toBe(8);
    expect(s.puchar!.mecze.every((m) => m.dom > 80 && m.gosc > 80)).toBe(true);
    expect(klub(s, s.derby.rywal).zagranica).toBe('czechy');
    expect(klub(s, s.nemezis!.klub).zagranica).toBe('czechy');
    expect(s.cel.opis).not.toMatch(/Awans|Utrzymanie/);
    expect(KRAJE.czechy.nazwiska).toContain(s.zawodnicy[mojKlub(s).kadra[0]!]!.nazwisko);
    zdrowy(s);
    const { rok } = s.sezon;
    sezon(s);
    zdrowy(s);
    expect(s.kariera.at(-1)).toMatchObject({ rok, kraj: 'czechy', poziom: 6 });
    expect(s.mistrzowieZagranicy).toHaveLength(1);
    expect(mistrzKraju(s, 'czechy', rok)).toBe(s.mistrzowieZagranicy[0]!.klub);
    for (const p of POZIOMY) expect(tabelaLigi(s, p)).toHaveLength(10);
    expect([6, 7].flatMap((p) => tabelaLigi(s, p as 6, 'czechy').map((w) => w.klub)).sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => 81 + i));
    expect(tabelaKlubu(s, s.klubGracza)).toHaveLength(10);

    const zostaje = s.ekrany.at(-1)?.typ === 'zwolnienie';
    if (zostaje) return;
    przejdz(s, 'hiszpania', 90);
    expect(s.kluby.slice(80).every((k) => k.zagranica === 'hiszpania' && k.poziom <= 2)).toBe(true);
    zdrowy(s);
    przejdz(s, undefined, 75);
    expect(s.kluby).toHaveLength(80);
    expect(s.sezon.mecze).toHaveLength(720);
    expect(s.dawneKluby.every((id) => id <= 80)).toBe(true);
    zdrowy(s);
    sezon(s);
    zdrowy(s);
  }, 60_000);
  it('mistrzostwo za granicą ma swój ekran i nie udaje mistrzostwa Polski', () => {
    const s = testowaGra('tytul');
    przejdz(s, 'slowacja', 81);
    for (const m of s.sezon.mecze) if (m.dom === 81 || m.gosc === 81) m.wynik = m.dom === 81 ? [3, 0] : [0, 3]; else m.wynik = [0, 0];
    s.sezon.tydzien = 25;
    const k = mojKlub(s);
    s.sezon.mecze.find((m) => m.kolejka === 18 && (m.dom === 81 || m.gosc === 81))!.wynik = null;
    expect(miejsceKlubu(s, 81)).toBe(1);
    expect(rozegrajTydzien(s)).toBeNull();
    expect(s.ekrany.find((e) => e.typ === 'mistrzostwo')).toMatchObject({ kraj: 'slowacja' });
    expect(s.ekrany.some((e) => e.typ === 'awans')).toBe(false);
    expect(k.poziom).toBe(7);
    expect(s.osiagniecia.map((o) => o.id)).toContain('obcyMistrz');
    expect(s.osiagniecia.map((o) => o.id)).not.toContain('mistrz');
  }, 20_000);
});

/** Nasz klub wygrywa albo przegrywa wszystko, a resztę sezonu kończy ostatnia kolejka. */
function dograj(s: StanGry, wygrywa: boolean): void {
  const id = s.klubGracza;
  for (const m of s.sezon.mecze) m.wynik = m.dom !== id && m.gosc !== id ? [0, 0] : (m.dom === id) === wygrywa ? [3, 0] : [0, 3];
  s.sezon.tydzien = 25;
  s.zdarzenie = null; s.oferty = [];
  expect(zastosujAkcje(s, { typ: 'automatycznySklad' }).blad).toBeNull();
  s.sezon.mecze.find((m) => m.kolejka === 18 && (m.dom === id || m.gosc === id))!.wynik = null;
  expect(rozegrajTydzien(s)).toBeNull();
}

describe('druga liga', () => {
  it('w tle dwa kluby co roku awansują, a dwa spadają', () => {
    const s = testowaGra('dwie');
    for (const k of KRAJE_ID) for (let rok = 1998; rok < 2008; rok++) {
      const [g, d] = ligiKraju(k);
      const [gora, dol] = [klubyWTle(s, k, rok, g), klubyWTle(s, k, rok, d)];
      expect([gora.length, dol.length, new Set([...gora, ...dol]).size]).toEqual([10, 10, 20]);
      const nowi = klubyWTle(s, k, rok + 1, g).filter((id) => !gora.includes(id));
      expect(nowi.sort()).toEqual(tabelaWTle(s, k, rok, d).slice(0, 2).map((w) => w.klub).sort());
    }
  });
  it('awans daje ekran, pieczątkę i wyższą ligę, a po wyjeździe liga pamięta nasz skład', () => {
    const s = testowaGra('awans-druga');
    przejdz(s, 'czechy', 95);
    expect(mojKlub(s).poziom).toBe(7);
    expect(s.cel.opis).not.toMatch(/mistrz/);
    expect(s.puchar!.mecze.some((m) => m.dom === 95 || m.gosc === 95)).toBe(true);
    dograj(s, true);
    expect(mojKlub(s).poziom).toBe(6);
    expect(s.ekrany.find((e) => e.typ === 'awans')).toMatchObject({ kraj: 'czechy', poziom: 6 });
    expect(s.pieczatki.map((p) => p.za)).toEqual(['wjazd', 'sezon', 'awans']);
    expect(s.osiagniecia.map((o) => o.id)).toContain('obcyAwans');
    zdrowy(s);
    const gora = tabelaLigi(s, 6, 'czechy').map((w) => w.klub).sort();
    przejdz(s, undefined, 70);
    expect(klubyWTle(s, 'czechy', s.sezon.rok).sort()).toEqual(gora);
    expect(klubyWTle(s, 'czechy', s.sezon.rok + 5)).toHaveLength(10);
    zdrowy(s);
  }, 20_000);
  it('z najwyższej ligi można spaść, a z drugiej już nie', () => {
    const s = testowaGra('spadek-druga');
    przejdz(s, 'slowacja', 84);
    dograj(s, false);
    expect(mojKlub(s).poziom).toBe(8);
    expect(s.ekrany.find((e) => e.typ === 'spadek')).toMatchObject({ kraj: 'slowacja' });
    if (s.ekrany.some((e) => e.typ === 'zwolnienie')) return;
    for (let i = 0; i < 2; i++) { s.ekrany = []; s.niespelnione = 0; s.zaufanie = 100; if (!mojKlub(s).zagranica) break; dograj(s, false); }
    expect(s.koniecGry).toBeNull();
    expect(s.kluby.slice(80).every((k) => k.poziom === 7 || k.poziom === 8)).toBe(true);
    zdrowy(s);
  }, 20_000);
});

describe('propozycje po sezonie', () => {
  it('zależą od oceny i renomy, pochodzą z właściwych lig i są powtarzalne', () => {
    let [slawny, nieznany, zagranica] = [0, 0, 0];
    const s = testowaGra('oferty');
    const k = mojKlub(s);
    s.klubGracza = 65;
    const p = mojKlub(s).poziom;
    for (let i = 0; i < 60; i++) {
      s.sezon.rok = 2000 + i;
      s.renoma = 80;
      const o = ofertyPoSezonie(s, 'spelniony');
      expect(o).toEqual(ofertyPoSezonie(s, 'spelniony'));
      expect(o.length).toBeLessThanOrEqual(3);
      expect(new Set(o.map((x) => x.nazwa)).size).toBe(o.length);
      for (const x of o) {
        expect(x.poziom).toBeLessThanOrEqual(p);
        expect(x.poziom).toBeGreaterThanOrEqual(p - 1);
        expect(x.mnoznik).toBeGreaterThan(1);
        if (x.kraj) { zagranica++; expect(x.poziom - POZIOM_KRAJU[x.kraj]).toBeGreaterThanOrEqual(0); expect(x.poziom - POZIOM_KRAJU[x.kraj]).toBeLessThanOrEqual(1); expect(Math.abs(x.sila - LIGI[x.poziom].sila)).toBeLessThan(5); }
      }
      slawny += o.length;
      expect(ofertyPoSezonie(s, 'wyraznieNiespelniony')).toEqual([]);
      s.renoma = 10;
      const n = ofertyPoSezonie(s, 'spelniony');
      expect(n.every((x) => !x.kraj)).toBe(true);
      nieznany += n.length;
    }
    expect(k.id).not.toBe(65);
    expect(zagranica).toBeGreaterThan(20);
    expect(slawny).toBeGreaterThan(nieznany * 1.4);
  });
  it('najmocniejszy klub za granicą nadal dostaje telefony z kraju', () => {
    const s = testowaGra('powrot');
    przejdz(s, 'hiszpania', 85);
    for (const z of s.kluby[84]!.kadra) for (const c of Object.keys(s.zawodnicy[z]!.cechy)) s.zawodnicy[z]!.cechy[c as 'strzal'] = 97;
    for (const k of s.kluby) k.historia = [{ rok: 1998, poziom: k.poziom, miejsce: ((k.id - 1) % 10) + 1, punkty: 1 }];
    s.renoma = 80;
    let zKraju = 0;
    for (let i = 0; i < 20; i++) { s.sezon.rok = 2000 + i; zKraju += ofertyPoSezonie(s, 'spelniony').filter((o) => !o.kraj).length; }
    expect(zKraju).toBeGreaterThan(5);
  });
  it('odmowa niczego nie zmienia poza zamknięciem ekranu, a zły numer jest odrzucany', () => {
    const s = testowaGra('odmowa');
    s.ekrany = [{ typ: 'propozycje', rok: 1998, klub: '', poziom: 8, oferty: [oferta(s, undefined, 70)] }];
    zdrowy(s);
    expect(zastosujAkcje(s, { typ: 'przyjmijPropozycje', nr: 3 }).blad).toMatch(/Nie ma/);
    const przed = { ...structuredClone(s), ekrany: [] };
    zamknijEkrany(s, nowyRng(1));
    expect(s).toEqual(przed);
  });
});

it('skrót tygodnia zgadza się z kasą, tabelą i cechami', () => {
  let [cech, form] = [0, 0];
  let przed: StanGry | null = null;
  kariera({ seed: 'skrot', sezony: 1, gracz: (s, r) => { rozsadny(s, r); przed = structuredClone(s); }, poTygodniu: (s) => {
    const p = przed!;
    if (s.sezon.rok !== p.sezon.rok) return expect(s.skrot).toBeNull();
    const k = s.skrot!;
    expect(k.tydzien).toBe(p.sezon.tydzien);
    expect(k.kasa).toBe(s.transakcje.filter((t) => t.rok === k.rok && t.tydzien === k.tydzien).reduce((a, t) => a + t.kwota, 0));
    expect(k.miejsce).toEqual([miejsceKlubu(p, p.klubGracza), miejsceKlubu(s, s.klubGracza)]);
    for (const c of k.cechy) expect(mojKlub(s).kadra.some((id) => Math.round(s.zawodnicy[id]!.cechy[c.cecha]) === c.na && Math.round(p.zawodnicy[id]?.cechy[c.cecha] ?? 0) === c.z)).toBe(true);
    cech += k.cechy.length; form += k.forma.length;
  } });
  expect(cech).toBeGreaterThan(10);
  expect(form).toBeGreaterThan(10);
}, 30_000);

describe('miejscowe realia', () => {
  it('zamienia słowa z zachowaniem przypadka i wielkości liter', () => {
    expect(poMiejscowemu('czechy', 'Protest pod remizą. Sołtys nie przyszedł.')).toBe('Protest pod gospodą. Starosta nie przyszedł.');
    expect(poMiejscowemu('hiszpania', '„Gmina żyje meczem”, mówi pies sołtysa.')).toBe('„Prowincja żyje meczem”, mówi pies alkada.');
    expect(poMiejscowemu('norwegia', 'JAN NA SOŁTYSA')).toBe('JAN NA LATARNIKA');
    expect(poMiejscowemu('slowacja', 'Puchar gminny to przygoda czy cel?')).toBe('Puchar Bacy to przygoda czy cel?');
  });

  it('zostawia nazwy własne i wszystko, co dzieje się w Polsce', () => {
    for (const t of ['Remiza Dolna wygrywa 2:0.', 'Jan Sołtys podpisał umowę.', 'Nowy sponsor: Pierogarnia Gminna.']) expect(poMiejscowemu('niemcy', t)).toBe(t);
    expect(poMiejscowemu(undefined, 'Dotacja gminy')).toBe('Dotacja gminy');
  });

  it('żadne pytanie ani wydarzenie nie mówi za granicą o remizie, sołtysie i gminie', () => {
    for (const kraj of Object.keys(REALIA) as (keyof typeof REALIA)[]) {
      expect(JSON.stringify(tutejsze(kraj, [PYTANIA_KONFERENCJI, ZDARZENIA]))).not.toMatch(/(?<!\p{L})(remiz|sołtys|gmin(a|y|ie|ę|ą)(?!\p{L})|wójt|powiat)/u);
    }
  });

  it('wiadomości i operacje w kasie są miejscowe', () => {
    const s = testowaGra('realia');
    wiadomosc(s, 'Gmina świętuje.');
    expect(s.wiadomosci[0]!.tekst).toBe('Gmina świętuje.');
    mojKlub(s).zagranica = 'turcja';
    wiadomosc(s, 'Gmina świętuje.');
    ksieguj(s, mojKlub(s), 100, 'dotacja', 'Dotacja gminy');
    expect(s.wiadomosci[0]!.tekst).toBe('Dzielnica świętuje.');
    expect(s.transakcje.at(-1)!.opis).toBe('Dotacja dzielnicy');
  });
});

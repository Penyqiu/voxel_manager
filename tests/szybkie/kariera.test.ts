import { describe, expect, it } from 'vitest';
import { kariera, losowy, rozsadny } from '../../scripts/automat.ts';
import { EUROPA, KARA, MOMENTY, ODWET, REPREZENTACJA, SCENARIUSZE } from '../../src/config/kariera.ts';
import { KLUBY_EUROPY } from '../../src/content/kariera.ts';
import { TEKSTY_MOMENTOW } from '../../src/content/momenty.ts';
import { niespojnosc, schematStanu } from '../../src/save/schemat.ts';
import { odwetPoMeczu, podbieranie, rozzlosc, silaOdwetu } from '../../src/sim/club/odwet.ts';
import { telefonPrezesa } from '../../src/sim/club/praca.ts';
import { powolania } from '../../src/sim/club/reprezentacja.ts';
import { kwotaZKlauzula, mozeSprzedac, odpowiedzNaOferteZa, wartosc } from '../../src/sim/club/transfery.ts';
import { klubNaOgranie, naszychNaWypozyczeniu, powodBezWypozyczenia, rozliczKlauzule, wypozyczeniDoNas, zwrocWypozyczonych } from '../../src/sim/club/wypozyczenia.ts';
import { klatkiFazy, nowaOs, numer } from '../../src/sim/match/os.ts';
import { moznaZmienic, WYBOROW, ZE_ZMIANA } from '../../src/sim/match/momenty.ts';
import { krokMeczu, nowyMecz, wynikMeczu } from '../../src/sim/match/silnik.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { silaZawodnika } from '../../src/sim/model/zawodnik.ts';
import { SCENARIUSZE_ID, TYPY_MOMENTOW, type DecyzjaMeczu, type StanGry, type StanMeczu, type TypMomentu } from '../../src/sim/model/typy.ts';
import { FINAL, ID_ZAGRANICY, meczEuropy, zacznijEurope } from '../../src/sim/season/europa.ts';
import { tabelaLigi } from '../../src/sim/season/tabela.ts';
import { meczGracza, przygotujMeczGracza, rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import { dodajDoKadry, klub, klubyLigi, ksieguj, mojaKadra, mojKlub, usunZKadry } from '../../src/sim/stan.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import { Transmisja } from '../../src/state/transmisja.ts';
import { gra, zakonczNaMiejscu } from '../pomoc/gra.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';

const zdrowy = (s: StanGry) => expect(niespojnosc(s)).toBeNull();
/** Gra prowadzona w Ekstraklasie z biletem do pucharu. */
function wEuropie(seed: string) {
  const s = gra(seed);
  s.klubGracza = klubyLigi(s, 1).sort((a, b) => b.ambicja - a.ambicja)[0]!.id;
  s.relacje = [];
  s.kapitan = 0;
  s.podOpieka = [];
  s.transakcje = [];
  mojKlub(s).saldo = 0;
  ksieguj(s, mojKlub(s), 1e6, 'saldo', 'Start');
  zacznijEurope(s, 'kontynentu');
  s.zdarzenie = null;
  s.oferty = [];
  return s;
}
function doMeczuEuropy(s: StanGry) {
  s.sezon.tydzien = EUROPA.tygodnie[s.europa!.runda - 1]!;
  s.zdarzenie = null;
  s.oferty = [];
  rozsadny(s, nowyRng(1));
}

describe('puchary zagraniczne', () => {
  it('dają je tylko trzy pierwsze miejsca w Ekstraklasie', () => {
    for (const [miejsce, typ] of [[1, 'mistrzow'], [2, 'kontynentu'], [3, 'kontynentu'], [4, undefined]] as const) {
      const s = gra('przepustka');
      s.klubGracza = klubyLigi(s, 1)[3]!.id;
      zakonczNaMiejscu(s, miejsce);
      expect(s.europa?.typ).toBe(typ);
    }
    const dol = gra('dol');
    zakonczNaMiejscu(dol, 1);
    expect(dol.europa).toBeNull();
  });
  it('mecz odbywa się w środku tygodnia, a liga czeka', () => {
    const s = wEuropie('srodek');
    doMeczuEuropy(s);
    const m = meczGracza(s)!;
    expect(m.europa).toBe(true);
    const tydzien = s.sezon.tydzien;
    const p = przygotujMeczGracza(s)!;
    while (!p.stan.koniec) krokMeczu(p.stan);
    expect(rozegrajTydzien(s)).toBeNull();
    expect(m.wynik).toEqual(wynikMeczu(p.stan));
    expect(s.sezon.tydzien).toBe(tydzien);
    expect(s.raport?.europa).toBe(true);
    expect(s.raport!.finanse.length).toBeGreaterThan(0);
    expect(meczGracza(s)?.europa).toBeUndefined();
    expect(rozegrajTydzien(s)).toBeNull();
    expect(s.sezon.tydzien).toBe(tydzien + 1);
    zdrowy(s);
  });
  it('faza grupowa nie zna karnych, a dalej ktoś zawsze odpada', () => {
    for (let i = 0; i < 6; i++) {
      const s = wEuropie(`runda${i}`);
      while (s.europa!.stan === 'trwa') {
        doMeczuEuropy(s);
        const m = meczEuropy(s)!;
        if (s.europa!.runda === EUROPA.grupa) s.europa!.punkty = 9;
        // Wygrana na papierze prowadzi przez kolejne rundy aż do finału.
        for (const z of mojaKadra(s)) for (const c of Object.keys(z.cechy) as (keyof typeof z.cechy)[]) z.cechy[c] = 99;
        rozegrajTydzien(s);
        if (m.kolejka <= EUROPA.grupa) expect(m.karne).toBeUndefined();
        else if (m.wynik![0] === m.wynik![1]) expect(m.karne).toBeDefined();
        zdrowy(s);
        expect(schematStanu.safeParse(s).success).toBe(true);
      }
      const e = s.europa!;
      if (e.stan === 'wygrany') {
        expect(e.mecze).toHaveLength(FINAL);
        expect(s.pucharyEuropy).toHaveLength(1);
        expect(s.ekrany.some((x) => x.typ === 'europa')).toBe(true);
      }
    }
  });
  it('po sezonie zagraniczne kluby i ich ludzie znikają', () => {
    const s = wEuropie('porzadek');
    const obcy = s.europa!.kluby.flatMap((k) => k.kadra);
    expect(obcy.length).toBeGreaterThan(60);
    zakonczNaMiejscu(s, 5);
    expect(s.europa).toBeNull();
    expect(obcy.some((id) => s.zawodnicy[id])).toBe(false);
    zdrowy(s);
  });
  it('wszystkie kluby mają nazwę, miejscowość i kraj, bez powtórek', () => {
    const c = KLUBY_EUROPY.map((x) => x.split('|'));
    expect(c.every((x) => x.length === 3 && x.every(Boolean))).toBe(true);
    expect(new Set(c.map((x) => x[0])).size).toBe(c.length);
  });
});

describe('reprezentacja', () => {
  it('powołany wraca szczęśliwszy, droższy i bardziej zmęczony', () => {
    let ile = 0;
    for (let i = 0; i < 12; i++) {
      const s = gra(`kadra${i}`);
      s.sezon.tydzien = REPREZENTACJA.tygodnie[0]!;
      const z = mojaKadra(s).find((x) => x.pozycja === 'NA')!;
      for (const c of Object.keys(z.cechy) as (keyof typeof z.cechy)[]) z.cechy[c] = 90;
      const [kondycja, morale, cena] = [z.kondycja, z.morale, wartosc(z, 1, s.sezon.rok)];
      powolania(s);
      if (!z.powolania) continue;
      ile++;
      expect(z.kondycja).toBeLessThan(kondycja);
      expect(z.morale).toBeGreaterThan(morale);
      expect(wartosc(z, 1, s.sezon.rok)).toBeGreaterThan(cena);
      expect(s.osiagniecia.some((o) => o.id === 'kadrowicz')).toBe(true);
    }
    expect(ile).toBeGreaterThan(2);
  });
  it('poza terminami zgrupowań nikt nie wyjeżdża', () => {
    const s = gra('spokoj');
    const przed = JSON.stringify(s);
    s.sezon.tydzien = 4;
    powolania(s);
    s.sezon.tydzien = 0;
    expect(JSON.stringify(s)).toBe(przed);
  });
});

/** Rozgrywa mecz i na każdą chwilę odpowiada wskazanym wyborem. */
function zMomentami(seed: number, wybor: (typ: TypMomentu, st: StanMeczu) => number, sila = 40) {
  const st = nowyMecz(seed, 8, { ...strona(klubTestowy(seed, sila), true), momenty: true }, strona(klubTestowy(seed + 900, 40, 8, {}, 2)));
  const decyzje: DecyzjaMeczu[] = [];
  const byly: TypMomentu[] = [];
  while (!st.koniec) {
    if (st.moment) { byly.push(st.moment.typ); decyzje.push({ faza: st.faza, moment: wybor(st.moment.typ, st) }); }
    krokMeczu(st, decyzje);
  }
  return { st, decyzje, byly };
}

describe('kluczowe chwile', () => {
  it('w meczu są najwyżej cztery, zwykle dwie albo trzy, każda innego rodzaju', () => {
    let suma = 0;
    for (let i = 0; i < 200; i++) {
      const { byly } = zMomentami(i, () => 0);
      suma += byly.length;
      expect(new Set(byly).size).toBe(byly.length);
      expect(byly.length).toBeLessThanOrEqual(MOMENTY.najwyzej + 2);
    }
    expect(suma / 200).toBeGreaterThan(1.9);
    expect(suma / 200).toBeLessThan(3.1);
  });
  it('brak odpowiedzi znaczy tyle samo co ostrożny wybór, a zła odpowiedź niczego nie psuje', () => {
    for (let i = 0; i < 30; i++) {
      const a = zMomentami(i, () => 0).st;
      const b = nowyMecz(i, 8, { ...strona(klubTestowy(i, 40), true), momenty: true }, strona(klubTestowy(i + 900, 40, 8, {}, 2)));
      while (!b.koniec) krokMeczu(b);
      expect(b).toEqual(a);
      expect(zMomentami(i, () => 99).st).toEqual(a);
    }
  });
  it('każda chwila się zdarza, a wszystkie wybory działają i mają komentarz', () => {
    const widziane = new Set<string>();
    for (let i = 0; i < 1500; i++) {
      const { st } = zMomentami(i, (typ, s) => (i + s.faza) % WYBOROW[typ]);
      for (const z of st.zdarzenia) if (z.moment) {
        widziane.add(`${z.moment.typ}${z.moment.wybor}`);
        expect(TEKSTY_MOMENTOW[z.moment.typ].wybory[z.moment.wybor]!.relacja[0]).toBeTruthy();
      }
      expect(st.druzyny[0].zmiany).toBeGreaterThanOrEqual(0);
    }
    for (const t of TYPY_MOMENTOW) for (let w = 0; w < WYBOROW[t]; w++) expect([...widziane]).toContain(`${t}${w}`);
    for (const t of TYPY_MOMENTOW) expect(TEKSTY_MOMENTOW[t].wybory).toHaveLength(WYBOROW[t]);
  });
  it('zmiana zdejmuje właśnie tego zawodnika', () => {
    let ile = 0;
    for (let i = 0; i < 60; i++) {
      const st = nowyMecz(i, 8, { ...strona(klubTestowy(i, 40), true), momenty: true }, strona(klubTestowy(i + 900, 40, 8, {}, 2)));
      while (!st.koniec) {
        const m = st.moment;
        const da = m && ZE_ZMIANA.has(m.typ) && moznaZmienic(st.druzyny[0]);
        krokMeczu(st, da ? [{ faza: st.faza, moment: 2 }] : []);
        if (da) { ile++; expect(st.druzyny[0].zawodnicy.find((z) => z.id === m.zawodnik)!.zszedl).toBeGreaterThanOrEqual(0); }
      }
    }
    expect(ile).toBeGreaterThan(20);
  });
  it('bramkarz naprawdę biegnie w pole karne, a po stracie bramka jest pusta', () => {
    let szturmy = 0;
    let puste = 0;
    for (let i = 0; i < 1500 && (szturmy < 8 || puste < 5); i++) {
      const st = nowyMecz(i, 8, { ...strona(klubTestowy(i, 40), true), momenty: true }, strona(klubTestowy(i + 900, 40, 8, {}, 2)));
      const os = nowaOs(i);
      while (!st.koniec) {
        const szturm = st.moment?.typ === 'bramkarz';
        const od = st.zdarzenia.length;
        const opis = krokMeczu(st, szturm ? [{ faza: st.faza, moment: 1 }] : []);
        if (!opis) break;
        // Szturm bywa tylko w końcówce, więc wcześniejszych minut nie ma po co animować.
        if (st.sekunda < 80 * 60) { expect(opis.bramkarzWPolu || opis.pustaBramka).toBeFalsy(); continue; }
        const o = klatkiFazy(os, st, opis, st.zdarzenia.slice(od));
        if (opis.bramkarzWPolu) {
          szturmy++;
          const nr = numer(0, st.druzyny[0].boisko[0]!);
          const najdalej = Math.max(...o.klatki.map((k) => Math.abs(k.ludzie[nr * 2]! - o.klatki[0]!.ludzie[nr * 2]!)));
          expect(najdalej).toBeGreaterThan(25);
        }
        if (opis.pustaBramka) {
          puste++;
          expect(opis.druzyna).toBe(1);
          expect(opis.wynik).not.toBe('obrona');
        }
      }
    }
    expect(szturmy).toBeGreaterThanOrEqual(8);
    expect(puste).toBeGreaterThanOrEqual(5);
  }, 20_000);
  it('oglądany mecz staje, czeka na decyzję i kończy się tak samo jak w symulacji', () => {
    let pytan = 0;
    for (let i = 0; i < 12; i++) {
      const s = gra(`chwila${i}`);
      s.sezon.tydzien = 3;
      s.zdarzenie = null;
      s.oferty = [];
      const p = przygotujMeczGracza(s)!;
      const t = new Transmisja(p.stan, p.strona, 1, true);
      t.zMomentami = true;
      for (let n = 0; n < 60_000 && !t.koniec; n++) {
        t.tik(0.5);
        if (t.moment) {
          const faza = t.stan.faza;
          for (let j = 0; j < 5; j++) t.tik(0.5);
          expect(t.stan.faza).toBe(faza);
          t.wybierzWMomencie(1);
          pytan++;
        }
      }
      expect(t.koniec).toBe(true);
      expect(rozegrajTydzien(s, t.decyzje)).toBeNull();
      expect(s.raport!.wynik).toEqual([...t.wynik]);
    }
    expect(pytan).toBeGreaterThan(15);
  }, 20_000);
});

describe('rynek trenerów i odwet', () => {
  function telefon(seed: string) {
    for (let i = 0; i < 80; i++) {
      const s = gra(`${seed}${i}`);
      s.renoma = 100;
      s.sezon.tydzien = 12;
      telefonPrezesa(s);
      if (s.ofertaPracy) return s;
    }
    throw new Error('nikt nie dzwoni');
  }
  it('dzwonią kluby silniejsze z tej samej ligi albo z wyższej', () => {
    const s = telefon('tel');
    const k = klub(s, s.ofertaPracy!.klub);
    expect(k.id).not.toBe(s.klubGracza);
    expect(k.poziom).toBeLessThanOrEqual(8);
    expect(k.poziom).toBeGreaterThanOrEqual(6);
    const cichy = gra('cichy');
    cichy.renoma = 0;
    cichy.sezon.tydzien = 12;
    telefonPrezesa(cichy);
    expect(cichy.ofertaPracy).toBeNull();
  });
  it('odejście zabiera portfel i renomę, zostawia klub i jego żal', () => {
    const s = telefon('odejscie');
    const [stary, nowy] = [s.klubGracza, s.ofertaPracy!.klub];
    s.portfel.gotowka = 123;
    expect(zastosujAkcje(s, { typ: 'przyjmijPrace' }).blad).toBeNull();
    expect(s.klubGracza).toBe(nowy);
    expect(s.portfel.gotowka).toBe(123);
    expect(s.dawneKluby).toEqual([stary]);
    expect(silaOdwetu(s, stary)).toBeGreaterThan(0);
    expect(s.ofertaPracy).toBeNull();
    zdrowy(s);
    expect(rozegrajTydzien(s)).toBeNull();
  });
  it('odmowa cieszy zarząd i kibiców', () => {
    const s = telefon('zostaje');
    const przed = [s.zaufanie, s.kibice.nastroj] as const;
    zastosujAkcje(s, { typ: 'odrzucPrace' });
    expect(s.zaufanie).toBeGreaterThan(przed[0]);
    expect(s.kibice.nastroj).toBeGreaterThan(przed[1]);
  });
  it('kara punktowa zostaje przy dawnym klubie', () => {
    const s = telefon('kara');
    const stary = s.klubGracza;
    s.sezon.kara = 9;
    zastosujAkcje(s, { typ: 'przyjmijPrace' });
    expect(tabelaLigi(s, 8).find((w) => w.klub === stary)!.punkty).toBe(-9);
    for (const w of tabelaLigi(s, mojKlub(s).poziom)) if (w.klub !== stary) expect(w.punkty).toBe(0);
  });
  it('pogrom budzi złość, wygrana rywala ją kończy, a lato i czas ją studzą', () => {
    const s = gra('zlosc');
    const id = klubyLigi(s, 8).find((k) => k.id !== s.klubGracza)!.id;
    odwetPoMeczu(s, id, 1);
    expect(silaOdwetu(s, id)).toBe(0);
    odwetPoMeczu(s, id, ODWET.pogromOd);
    const zly = silaOdwetu(s, id);
    expect(zly).toBeGreaterThan(0);
    odwetPoMeczu(s, id, 1);
    expect(silaOdwetu(s, id)).toBeLessThan(zly);
    odwetPoMeczu(s, id, -1);
    expect(s.odwet[id]).toBeUndefined();
    for (let i = 0; i < 9; i++) rozzlosc(s, id, 3, 'gazeta');
    expect(silaOdwetu(s, id)).toBe(ODWET.najwyzej);
  });
  it('obrażony klub podbiera ludzi, a odmowa psuje nastrój', () => {
    for (let i = 0; i < 80; i++) {
      const s = gra(`podbiera${i}`);
      const k = klubyLigi(s, 7)[0]!;
      k.saldo = 1e6;
      rozzlosc(s, k.id, 5, 'transfer');
      s.oferty = [];
      podbieranie(s);
      const o = s.oferty[0];
      if (!o) continue;
      expect(o.odwet).toBe(true);
      expect(o.klub).toBe(k.id);
      const morale = s.zawodnicy[o.zawodnik]!.morale;
      expect(odpowiedzNaOferteZa(s, o.id, false)).toBeNull();
      expect(s.zawodnicy[o.zawodnik]!.morale).toBeLessThan(morale);
      return;
    }
    throw new Error('nikt nie podbiera');
  });
});

describe('wypożyczenia i klauzule', () => {
  it('junior na ograniu gra gdzie indziej i wraca do juniorów mocniejszy', () => {
    const s = gra('ogranie');
    const z = s.akademia.sort((a, b) => b.potencjal - a.potencjal)[0]!;
    const sila = silaZawodnika(z);
    const gdzie = klubNaOgranie(s, z)!;
    expect(zastosujAkcje(s, { typ: 'oddajNaOgranie', zawodnik: z.id }).blad).toBeNull();
    expect(z.klubId).toBe(gdzie.id);
    expect(naszychNaWypozyczeniu(s)).toEqual([z]);
    expect(mozeSprzedac(s, gdzie, z)).toBe(false);
    zdrowy(s);
    for (let i = 0; i < 12; i++) { rozsadny(s, nowyRng(i)); s.zdarzenie = null; s.oferty = []; rozegrajTydzien(s); }
    expect(silaZawodnika(z)).toBeGreaterThan(sila);
    zwrocWypozyczonych(s, true);
    expect(s.akademia).toContain(z);
    expect(z.wypozyczenie).toBeUndefined();
    zdrowy(s);
  });
  it('wzięty na pół sezonu wraca do siebie, a u nas nie da się go sprzedać ani zwolnić', () => {
    const s = gra('wziety');
    ksieguj(s, mojKlub(s), 1e5, 'nagroda', 'Skarb');
    const id = s.lista.find((x) => !powodBezWypozyczenia(s, s.zawodnicy[x]!));
    expect(id).toBeDefined();
    const z = s.zawodnicy[id!]!;
    const od = z.klubId!;
    const kasa = klub(s, od).saldo;
    expect(zastosujAkcje(s, { typ: 'wypozycz', zawodnik: z.id }).blad).toBeNull();
    expect(wypozyczeniDoNas(s)).toEqual([z]);
    expect(klub(s, od).saldo).toBeGreaterThanOrEqual(kasa);
    expect(zastosujAkcje(s, { typ: 'zwolnijZawodnika', zawodnik: z.id }).blad).toMatch(/wypożyczony/);
    expect(zastosujAkcje(s, { typ: 'wystawNaSprzedaz', zawodnik: z.id, naSprzedaz: true }).blad).toMatch(/wypożyczony/);
    zwrocWypozyczonych(s);
    expect(z.klubId).toBe(s.klubGracza);
    s.sezon.tydzien = 12;
    zwrocWypozyczonych(s);
    expect(z.klubId).toBe(od);
    zdrowy(s);
  });
  it('procent od następnej sprzedaży kosztuje dziś, a zarabia później', () => {
    const s = gra('klauzula');
    const z = mojaKadra(s).find((x) => x.pozycja === 'PO')!;
    const kupiec = klubyLigi(s, 7)[0]!;
    kupiec.saldo = 1e6;
    s.oferty = [{ id: 1, zawodnik: z.id, klub: kupiec.id, kwota: 1000 }];
    const saldo = mojKlub(s).saldo;
    expect(odpowiedzNaOferteZa(s, 1, true, 20)).toBeNull();
    expect(mojKlub(s).saldo - saldo).toBe(kwotaZKlauzula(1000, 20));
    expect(kwotaZKlauzula(1000, 20)).toBeLessThan(kwotaZKlauzula(1000, 10));
    const przed = mojKlub(s).saldo;
    rozliczKlauzule(s, z, kupiec, 5000);
    expect(mojKlub(s).saldo - przed).toBe(1000);
    expect(z.klauzula).toBeUndefined();
  });
});

describe('scenariusze', () => {
  it('zaczynają się w zapowiedzianym miejscu i mają poprawny zapis', () => {
    for (const id of SCENARIUSZE_ID) {
      const s = gra(`sc-${id}`, 'zwykly', id);
      expect(mojKlub(s).poziom).toBe(SCENARIUSZE[id].poziom);
      expect(s.sezon.tydzien).toBe(SCENARIUSZE[id].tydzien);
      expect(s.cel.miejsce).toBe(SCENARIUSZE[id].miejsce);
      zdrowy(s);
      expect(schematStanu.safeParse(JSON.parse(JSON.stringify(s))).success).toBe(true);
    }
    const bankrut = gra('sc', 'zwykly', 'bankrut');
    expect(mojKlub(bankrut).saldo).toBeLessThan(0);
    expect(zastosujAkcje(bankrut, { typ: 'wezPozyczke' }).blad).not.toBeNull();
    const kara = gra('sc', 'zwykly', 'kara');
    expect(tabelaLigi(kara, 7).at(-1)).toMatchObject({ klub: kara.klubGracza, punkty: -KARA });
    const swoi = gra('sc', 'zwykly', 'wychowankowie');
    expect(mojaKadra(swoi).every((z) => z.wychowanek && z.wiek <= 20)).toBe(true);
    expect(powodBezWypozyczenia(swoi, swoi.zawodnicy[swoi.lista.find((id) => swoi.zawodnicy[id]!.klubId !== null)!]!)).toMatch(/wychowankami/);
  });
  it('wynik ogłasza osobny ekran, a potem gra toczy się dalej', () => {
    for (const [miejsce, udany] of [[1, true], [8, false]] as const) {
      const s = gra('final', 'zwykly', 'wychowankowie');
      zakonczNaMiejscu(s, miejsce);
      expect(s.ekrany.find((e) => e.typ === 'scenariusz')).toMatchObject({ udany });
      expect(s.scenariusz!.stan).toBe(udany ? 'udany' : 'nieudany');
      while (s.ekrany.length) zastosujAkcje(s, { typ: 'zamknijEkran' });
      zdrowy(s);
      s.zdarzenie = null;
      s.oferty = [];
      expect(rozegrajTydzien(s)).toBeNull();
    }
  });
});

it('losowe klikanie nowych przycisków przez trzy sezony nie psuje stanu', () => {
  for (const i of [1, 2, 3]) kariera({ seed: `klik${i}`, gracz: losowy, losowo: true, sezony: 3, poTygodniu: zdrowy });
  const s = wEuropie('zmiana');
  expect(ID_ZAGRANICY).toBeGreaterThan(80);
  const z = mojaKadra(s)[5]!;
  usunZKadry(s, z);
  dodajDoKadry(s, z, mojKlub(s));
  zdrowy(s);
}, 60_000);

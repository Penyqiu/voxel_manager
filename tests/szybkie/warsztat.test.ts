import { describe, expect, it } from 'vitest';
import { kariera, losowy, rozsadny } from '../../scripts/automat.ts';
import { INDYWIDUALNY, KAPITAN, NAUKA, SPONSOR, WYPRAWY } from '../../src/config/warsztat.ts';
import { FIRMY, OPIS_ODPRAWY, OPIS_WARUNKU } from '../../src/content/warsztat.ts';
import { WATKI } from '../../src/content/watki.ts';
import { niespojnosc, schematStanu } from '../../src/save/schemat.ts';
import { autorytet, hierarchia, kapitan, spokojKapitana, tydzienKapitana } from '../../src/sim/club/kapitan.ts';
import { moznaNauczyc, tydzienNauki, tygodniNauki } from '../../src/sim/club/nauka.ts';
import { pozegnanie } from '../../src/sim/club/otoczenie.ts';
import { barwyKlubu, premiaZaWygrana, rocznaRata, tydzienSponsora } from '../../src/sim/club/sponsorzy.ts';
import { tydzienWyprawy } from '../../src/sim/club/wyprawy.ts';
import { definicja, losujZdarzenie } from '../../src/sim/events/zdarzenia.ts';
import { dopasowanie } from '../../src/sim/match/zadania.ts';
import { REGIONY, TYPY_ODPRAW, TYPY_UMOW, WARUNKI_FIRM, type StanGry } from '../../src/sim/model/typy.ts';
import { czyTrafiona, rozpracowany, tropy, zadaniaRywala, zapamietajMecz } from '../../src/sim/season/odprawa.ts';
import { kluczUstawienia, pilnosc, rozpoznaj, trenerRywala, znane } from '../../src/sim/season/trenerzy.ts';
import { meczGracza, przygotujMeczGracza } from '../../src/sim/season/tydzien.ts';
import { klub, mojaKadra, mojKlub, tydzienBezwzgledny, usunZKadry } from '../../src/sim/stan.ts';
import { zastosujAkcje, type Akcja } from '../../src/state/akcje.ts';
import { klubTestowy, meczTestowy, strona } from '../pomoc/druzyny.ts';
import { gra } from '../pomoc/gra.ts';

const zrob = (s: StanGry, a: Akcja) => expect(zastosujAkcje(s, a).blad).toBeNull();
const blad = (s: StanGry, a: Akcja) => zastosujAkcje(structuredClone(s), a).blad;
function doMeczu(seed: string): StanGry {
  const s = gra(seed);
  while (!meczGracza(s)) {
    s.zdarzenie = null;
    s.oferty = [];
    zrob(s, { typ: 'rozegrajKolejke' });
  }
  s.zdarzenie = null;
  s.oferty = [];
  rozsadny(s, { stan: 1 });
  return s;
}
const rywal = (s: StanGry) => { const m = meczGracza(s)!; return m.dom === s.klubGracza ? m.gosc : m.dom; };

describe('rywale, którzy się uczą', () => {
  it('kara rośnie dopiero od trzeciego powtórzenia, a wyższe ligi uczą się pilniej', () => {
    const k = '4-4-2|0,0,0';
    expect([0, 1, 2, 3, 4, 5].map((n) => znane(Array<string>(n).fill(k), k))).toEqual([0, 0, 0, 1, 2, 3]);
    expect(znane([k, k, k, k], '4-3-3|0,0,0')).toBe(0);
    expect(pilnosc(1)).toBe(NAUKA.pilnosc.najwyzej);
    expect(pilnosc(8)).toBe(NAUKA.pilnosc.najnizej);
  });
  it('pamięć ma ograniczoną długość i zapisuje się po meczu razem ze zużytym planem', () => {
    const s = doMeczu('pamiec');
    const przed = s.pamiecRywali.length;
    zrob(s, { typ: 'ustawOdprawe', plan: 'mur' });
    zrob(s, { typ: 'rozegrajKolejke' });
    expect(s.pamiecRywali).toHaveLength(przed + 1);
    expect(s.pamiecRywali.at(-1)!.ustawienie).toBe(kluczUstawienia(mojKlub(s).taktyka));
    expect(s.odprawa).toBeNull();
    expect(s.raport!.odprawa?.typ).toBe('mur');
    for (let i = 0; i < 9; i++) zapamietajMecz(s, mojKlub(s).taktyka);
    expect(s.pamiecRywali).toHaveLength(NAUKA.pamiec);
  });
  it('znane ustawienie osłabia, a jego zmiana w meczu zdejmuje karę', () => {
    const graj = (pamiec: string[], zmiana: boolean) => {
      let gole = 0;
      for (let i = 0; i < 700; i++) {
        const st = meczTestowy(i, { ...strona(klubTestowy(i, 60, 3, {}, 1), true), przeciw: { trener: 'rzemieslnik', ostatnia: '', pamiec, pilnosc: 1 } }, strona(klubTestowy(i + 9000, 60, 3, {}, 2)),
          zmiana ? [{ faza: 0, taktyka: { tempo: 1 } }] : []);
        gole += st.druzyny[0].staty.xg;
      }
      return gole;
    };
    const stare = Array<string>(5).fill('4-4-2|0,0,0');
    expect(graj(stare, false)).toBeLessThan(graj([], false) * 0.98);
    expect(graj(stare, true)).toBe(graj([], true));
  });
  it('trener rywala każe kryć zawodnika, który ciągle ma to samo ważne zadanie', () => {
    const s = doMeczu('plaster');
    const k = mojKlub(s);
    const id = k.taktyka.sklad[5]!;
    k.taktyka.zadania = { rozgrywajacy: id };
    s.pamiecRywali = [];
    for (let i = 0; i < NAUKA.odPowtorzen - 1; i++) zapamietajMecz(s, k.taktyka);
    expect(rozpracowany(s)).toBeNull();
    zapamietajMecz(s, k.taktyka);
    expect(rozpracowany(s)).toEqual({ id, zadanie: 'rozgrywajacy' });
    const { stan, strona: ja } = przygotujMeczGracza(s)!;
    expect(stan.druzyny[ja === 0 ? 1 : 0].cel).toBe(id);
    // Zadania dostają tylko zawodnicy rywala i każdy najwyżej jedno.
    for (const x of s.kluby.slice(0, 20)) {
      if (x.id === s.klubGracza) continue;
      const z = Object.values(zadaniaRywala(s, x, trenerRywala(s, x.id).typ));
      expect(new Set(z).size).toBe(z.length);
      expect(z.every((y) => x.kadra.includes(y))).toBe(true);
    }
  });
});

describe('odprawa', () => {
  it('zawsze trafia dokładnie jeden z planów na linie, a tropy bez rozpoznania są puste', () => {
    const s = gra('odprawa');
    for (const k of s.kluby.filter((x) => x.id !== s.klubGracza).slice(0, 40)) {
      expect(TYPY_ODPRAW.filter((o) => o !== 'kontra' && czyTrafiona(s, k.id, o))).toHaveLength(1);
      s.znaniTrenerzy = [];
      expect(tropy(s, k.id)).toEqual([]);
      rozpoznaj(s, k);
      expect(tropy(s, k.id).some((o) => o !== 'kontra' && czyTrafiona(s, k.id, o))).toBe(true);
      s.sztab = [{ rola: 'skaut', nazwa: 'Test' }];
      expect(tropy(s, k.id).every((o) => czyTrafiona(s, k.id, o))).toBe(true);
      s.sztab = [];
    }
  });
  it('trafiony plan pomaga, chybiony szkodzi', () => {
    const bilans = (typ: (typeof TYPY_ODPRAW)[number], trafiona?: boolean) => {
      let b = 0;
      for (let i = 0; i < 500; i++) {
        const st = meczTestowy(i, { ...strona(klubTestowy(i, 50, 5, {}, 1), true), ...(trafiona !== undefined && { odprawa: { typ, trafiona } }) }, strona(klubTestowy(i + 9000, 50, 5, {}, 2)));
        b += st.druzyny[0].staty.xg - st.druzyny[1].staty.xg;
      }
      return b;
    };
    for (const typ of TYPY_ODPRAW) {
      expect(bilans(typ, true)).toBeGreaterThan(bilans(typ));
      expect(bilans(typ, false)).toBeLessThan(bilans(typ));
      expect(OPIS_ODPRAWY[typ].trop.length).toBeGreaterThan(5);
    }
  });
  it('podgląd meczu liczy to samo co rozegrana kolejka', () => {
    const s = doMeczu('zgodnosc');
    zrob(s, { typ: 'ustawOdprawe', plan: 'srodek' });
    const { stan, strona: ja } = przygotujMeczGracza(s)!;
    expect(stan.druzyny[ja].odprawa).toEqual({ typ: 'srodek', trafiona: czyTrafiona(s, rywal(s), 'srodek') });
  });
});

describe('kapitan i hierarchia', () => {
  it('nowy klub ma kapitana, a najważniejszy jest ten z największym autorytetem', () => {
    const s = gra('kapitan');
    expect(kapitan(s)!.id).toBe(hierarchia(s)[0]!.z.id);
    const z = mojaKadra(s)[3]!;
    const przed = autorytet(s, z);
    z.charakter = 'lider';
    expect(autorytet(s, z)).toBeGreaterThan(przed);
  });
  it('zmiana kapitana boli starego, a wybór kogoś nieważnego całą szatnię', () => {
    const s = gra('zmiana');
    const stary = kapitan(s)!;
    const nowy = hierarchia(s).at(-1)!.z;
    const inny = mojaKadra(s).find((z) => z !== stary && z !== nowy)!;
    const [a, b, c] = [stary.morale, nowy.morale, inny.morale];
    zrob(s, { typ: 'mianujKapitana', zawodnik: nowy.id });
    expect(s.kapitan).toBe(nowy.id);
    expect(stary.morale).toBeCloseTo(a + KAPITAN.zal + KAPITAN.szmer);
    expect(nowy.morale).toBeCloseTo(b + KAPITAN.radosc + KAPITAN.szmer);
    expect(inny.morale).toBeCloseTo(c + KAPITAN.szmer);
    expect(blad(s, { typ: 'mianujKapitana', zawodnik: nowy.id })).toMatch(/Już/);
    expect(blad(s, { typ: 'mianujKapitana', zawodnik: klub(s, s.klubGracza === 1 ? 2 : 1).kadra[0]! })).toMatch(/nie jest/);
  });
  it('sprzedaż kapitana psuje nastrój wszystkich, a opaska znajduje nowego właściciela', () => {
    const s = gra('sprzedaz');
    const z = kapitan(s)!;
    const inni = mojaKadra(s).filter((x) => x !== z).map((x) => [x, x.morale] as const);
    pozegnanie(s, z);
    for (const [x, m] of inni) expect(x.morale).toBeCloseTo(m + KAPITAN.odejscieKapitana);
    usunZKadry(s, z);
    expect(s.kapitan).toBe(0);
    tydzienKapitana(s);
    expect(kapitan(s)).not.toBeNull();
    const zwykly = hierarchia(s).at(-1)!.z;
    const przed = mojaKadra(s).map((x) => x.morale);
    pozegnanie(s, zwykly);
    expect(mojaKadra(s).map((x) => x.morale)).toEqual(przed);
  });
  it('lider łagodzi kłótnie, awanturnik je podsyca', () => {
    const s = gra('klotnie');
    kapitan(s)!.charakter = 'lider';
    const lider = spokojKapitana(s);
    kapitan(s)!.charakter = 'awanturnik';
    expect(lider).toBeLessThan(1);
    expect(spokojKapitana(s)).toBeGreaterThan(1);
  });
});

describe('historie zawodników', () => {
  it('każdy rozdział, do którego prowadzi wybór, istnieje i ma dokąd prowadzić', () => {
    const cele = WATKI.flatMap((w) => w.wybory.flatMap((x) => x.skutki.flatMap((q) => (q.typ === 'dalej' ? [q.id] : []))));
    for (const id of cele) expect(WATKI.find((w) => w.id === id)?.waga).toBe(0);
    for (const w of WATKI) if (!w.waga) expect(cele).toContain(w.id);
    expect(WATKI.filter((w) => w.waga).length).toBeGreaterThanOrEqual(5);
  });
  it('dalszy ciąg przychodzi w swoim tygodniu z tym samym bohaterem, a po jego odejściu przepada', () => {
    const s = gra('watek');
    const z = mojaKadra(s).find((x) => x.pozycja === 'NA')!;
    s.zdarzenie = { id: 'kryzys', zawodnik: z.id };
    zrob(s, { typ: 'rozstrzygnijZdarzenie', wybor: 0 });
    expect(s.watek).toMatchObject({ id: 'kryzys-zaufanie', zawodnik: z.id, kiedy: tydzienBezwzgledny(s) + 3 });
    const bez = structuredClone(s);
    s.sezon.tydzien += 2;
    losujZdarzenie(s);
    expect(s.zdarzenie?.id).not.toBe('kryzys-zaufanie');
    s.sezon.tydzien++;
    losujZdarzenie(s);
    expect(s.zdarzenie).toEqual({ id: 'kryzys-zaufanie', zawodnik: z.id });
    expect(s.watek).toBeNull();
    usunZKadry(bez, bez.zawodnicy[z.id]!);
    bez.sezon.tydzien += 3;
    losujZdarzenie(bez);
    expect(bez.zdarzenie?.id).not.toBe('kryzys-zaufanie');
    expect(bez.watek).toBeNull();
  });
  it('spór o opaskę dotyczy kapitana i może ją przenieść', () => {
    const s = gra('opaska');
    const [a, b] = hierarchia(s);
    s.zdarzenie = { id: 'opaska', zawodnik: a!.z.id, zawodnik2: b!.z.id };
    expect(definicja('opaska').wybory[1].skutki[0]!.typ).toBe('opaska');
    zrob(s, { typ: 'rozstrzygnijZdarzenie', wybor: 1 });
    expect(s.kapitan).toBe(b!.z.id);
  });
});

describe('nauka indywidualna', () => {
  it('po zapowiedzianym czasie daje pozycję albo zadanie, a po drodze kosztuje siły', () => {
    const s = gra('nauka');
    const z = mojaKadra(s).find((x) => x.pozycja === 'PO' && !x.poboczne.includes('NA'))!;
    zrob(s, { typ: 'zacznijNauke', zawodnik: z.id, cel: { pozycja: 'NA' } });
    expect(blad(s, { typ: 'zacznijNauke', zawodnik: z.id, cel: { pozycja: 'OB' } })).toMatch(/Już/);
    const n = tygodniNauki(z, { pozycja: 'NA' });
    z.kondycja = 100;
    for (let i = 0; i < n - 1; i++) tydzienNauki(s);
    expect(z.poboczne).not.toContain('NA');
    expect(z.kondycja).toBeLessThan(100);
    tydzienNauki(s);
    expect(z.poboczne).toContain('NA');
    expect(z.nauka).toBeUndefined();
    const c = { ...z.cechy };
    zrob(s, { typ: 'zacznijNauke', zawodnik: z.id, cel: { zadanie: 'rozgrywajacy' } });
    for (let i = 0; i < tygodniNauki(z, { zadanie: 'rozgrywajacy' }); i++) tydzienNauki(s);
    expect(z.wyuczone).toEqual(['rozgrywajacy']);
    expect(z.cechy.podania).toBeCloseTo(Math.min(99, c.podania + INDYWIDUALNY.cecha));
    expect(dopasowanie(z.cechy, 40, 'rozgrywajacy', z.wyuczone)).toBeCloseTo(dopasowanie(z.cechy, 40, 'rozgrywajacy') + INDYWIDUALNY.dopasowanie);
    expect(moznaNauczyc(z).zadania).not.toContain('rozgrywajacy');
  });
  it('kontuzja wstrzymuje naukę, a miejsc jest tylko kilka', () => {
    const s = gra('miejsca');
    const pole = mojaKadra(s).filter((z) => z.pozycja === 'OB');
    for (const z of pole.slice(0, INDYWIDUALNY.miejsc)) zrob(s, { typ: 'zacznijNauke', zawodnik: z.id, cel: { zadanie: 'plaster' } });
    expect(blad(s, { typ: 'zacznijNauke', zawodnik: pole[INDYWIDUALNY.miejsc]!.id, cel: { zadanie: 'plaster' } })).toMatch(/Naraz/);
    pole[0]!.kontuzja = 3;
    tydzienNauki(s);
    expect(pole[0]!.nauka!.postep).toBe(0);
    zrob(s, { typ: 'przerwijNauke', zawodnik: pole[0]!.id });
    expect(blad(s, { typ: 'zacznijNauke', zawodnik: mojaKadra(s).find((z) => z.pozycja === 'BR')!.id, cel: { pozycja: 'OB' } })).toMatch(/Bramkarz/);
  });
});

describe('wyprawy skautów', () => {
  it('każdy wynik zostawia zdrowy stan, a perełka trafia do juniorów', () => {
    const wyniki = { perelka: 0, kadra: 0, nic: 0 };
    for (let i = 0; i < 60; i++) {
      const s = gra(`wyprawa${i % 6}`);
      s.seed = `wyprawa-${i}`;
      mojKlub(s).saldo += 5000;
      s.transakcje.push({ rok: s.sezon.rok, tydzien: 0, kwota: 5000, kategoria: 'zdarzenie', opis: 'Test' });
      const region = REGIONY[i % 3]!;
      const [j, k] = [new Set(s.akademia.map((z) => z.id)), mojKlub(s).kadra.length];
      zrob(s, { typ: 'wyslijSkauta', region });
      expect(blad(s, { typ: 'wyslijSkauta', region })).toMatch(/w drodze/);
      for (let t = 0; t < WYPRAWY[region].tygodnie; t++) { expect(s.wyprawa).not.toBeNull(); tydzienWyprawy(s); }
      expect(s.wyprawa).toBeNull();
      const nowy = s.akademia.find((z) => !j.has(z.id));
      if (nowy) { wyniki.perelka++; expect(nowy.potencjal).toBeGreaterThan(40); } else if (mojKlub(s).kadra.length > k) wyniki.kadra++; else wyniki.nic++;
      expect(niespojnosc(s)).toBeNull();
    }
    expect(Math.min(...Object.values(wyniki))).toBeGreaterThan(5);
  });
  it('bez pieniędzy i w wyzwaniu z wychowankami nikt nie jedzie', () => {
    const s = gra('biedni');
    mojKlub(s).saldo = 10;
    expect(blad(s, { typ: 'wyslijSkauta', region: 'zagranica' })).toMatch(/nie stać/);
    expect(blad(gra('swoi', 'zwykly', 'wychowankowie'), { typ: 'wyslijSkauta', region: 'wsie' })).toMatch(/wychowankami/);
  });
});

describe('sponsorzy', () => {
  it('co sezon są trzy różne oferty, a niewybrana umowa staje się zwykłą', () => {
    const s = gra('sponsor');
    expect(s.ofertySponsorow.map((o) => o.typ)).toEqual([...TYPY_UMOW]);
    expect(new Set(s.ofertySponsorow.map((o) => o.firma)).size).toBe(3);
    const przed = rocznaRata(s);
    tydzienSponsora(s);
    expect(s.umowaSponsora).toBeNull();
    s.sezon.tydzien = 2;
    tydzienSponsora(s);
    expect(s.umowaSponsora?.typ).toBe('stala');
    expect(rocznaRata(s)).toBe(przed);
  });
  it('premia za wyniki zwraca się od środka tabeli', () => {
    const prog = (SPONSOR.stala.rata - SPONSOR.wyniki.rata) / SPONSOR.wyniki.wygrana;
    expect(prog).toBeGreaterThan(6);
    expect(prog).toBeLessThan(8.5);
    const s = gra('premia');
    zrob(s, { typ: 'podpiszSponsora', oferta: 1 });
    expect(premiaZaWygrana(s)).toBeGreaterThan(100);
    expect(blad(s, { typ: 'podpiszSponsora', oferta: 0 })).toMatch(/już nie ma/);
  });
  it('różowe koszulki zmieniają stroje, a nie barwy klubu', () => {
    const s = gra('roz');
    s.ofertySponsorow[2]!.warunek = 'rozowe';
    const barwy = mojKlub(s).barwy;
    const nastroj = s.kibice.nastroj;
    zrob(s, { typ: 'podpiszSponsora', oferta: 2 });
    expect(barwyKlubu(s, mojKlub(s)).koszulka).not.toBe(barwy.koszulka);
    expect(mojKlub(s).barwy).toEqual(barwy);
    expect(s.kibice.nastroj).toBeLessThan(nastroj);
    for (const w of WARUNKI_FIRM) expect(OPIS_WARUNKU[w].length).toBeGreaterThan(20);
    expect(new Set(FIRMY).size).toBe(FIRMY.length);
  });
});

it('nowości przeżywają zapis i losowe klikanie', () => {
  const widziane = new Set<string>();
  kariera({
    seed: 'nowosci', gracz: losowy, losowo: true, sezony: 3, poTygodniu: (s) => {
      expect(niespojnosc(s)).toBeNull();
      if (s.sezon.tydzien % 5 === 0) schematStanu.parse(JSON.parse(JSON.stringify(s)));
      if (s.wyprawa) widziane.add('wyprawa');
      if (s.watek) widziane.add('watek');
      if (mojaKadra(s).some((z) => z.nauka)) widziane.add('nauka');
      if (s.umowaSponsora) widziane.add('sponsor');
      if (s.raport?.odprawa) widziane.add('odprawa');
    },
  });
  expect([...widziane].sort()).toEqual(['nauka', 'odprawa', 'sponsor', 'watek', 'wyprawa']);
}, 30_000);

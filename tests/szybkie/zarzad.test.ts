import { describe, expect, it } from 'vitest';
import { ANALIZA, LAWKA, ORGANIZACJA, PREZES, REZERWY, STOL } from '../../src/config/zarzad.ts';
import { PO_CZYM_POZNAC, ZDARZENIA_PREZESA } from '../../src/content/zarzad.ts';
import { niespojnosc } from '../../src/save/schemat.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { diagnozy, przegrany, silaAnalizy } from '../../src/sim/club/analiza.ts';
import { silaOrkiestry, szansaBurdy, tydzienOrganizacji } from '../../src/sim/club/organizacja.ts';
import { oglosWybory, tydzienPrezesa, wyborySezon, zastanyPrezes } from '../../src/sim/club/prezes.ts';
import { kadraRezerw, latoRezerw, meczRezerw, paryRezerw, rundaRezerw } from '../../src/sim/club/rezerwy.ts';
import { powodBezStolu, rozmowca, stolZ, szansaRuchu } from '../../src/sim/club/stol.ts';
import { cenaKlubu } from '../../src/sim/club/transfery.ts';
import { losujZdarzenie } from '../../src/sim/events/zdarzenia.ts';
import { krokMeczu, nowyMecz, rozegrajMecz, sprawdzRozmowe } from '../../src/sim/match/silnik.ts';
import { RUCHY, TYPY_PREZESOW, type DecyzjaMeczu, type RaportMeczu, type StanGry } from '../../src/sim/model/typy.ts';
import { meczGracza, przygotujMeczGracza } from '../../src/sim/season/tydzien.ts';
import { mojaKadra, mojKlub } from '../../src/sim/stan.ts';
import { zastosujAkcje, type Akcja } from '../../src/state/akcje.ts';
import { Transmisja } from '../../src/state/transmisja.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';
import { gra, zakonczNaMiejscu } from '../pomoc/gra.ts';

const zrob = (s: StanGry, a: Akcja) => { const w = zastosujAkcje(s, a); expect(w.blad).toBeFalsy(); };
const blad = (s: StanGry, a: Akcja) => expect(zastosujAkcje(s, a).blad).toBeTruthy();

describe('prezes', () => {
  it('zastany prezes wynika ze świata, a wybory przychodzą co trzy sezony', () => {
    const s = gra('prezes');
    expect(s.prezes).toEqual(zastanyPrezes('prezes', s.klubGracza, s.sezon.rok));
    expect(wyborySezon(s.prezes) - s.sezon.rok).toBeGreaterThan(0);
    oglosWybory(s);
    expect(s.wybory).toBeNull();
    s.sezon.rok = wyborySezon(s.prezes);
    oglosWybory(s);
    expect(new Set(s.wybory!.kandydaci.map((k) => k.typ)).size).toBe(3);
    expect(s.wybory!.kandydaci[0]!.nazwa).toBe(s.prezes.nazwa);
  });
  it('poparcie zwycięzcy buduje zaufanie, poparcie przegranego je burzy, a milczenie nic nie zmienia', () => {
    const wynik = (nr: number | null) => {
      const s = gra('glosy');
      s.prezes.typ = 'skapy';
      s.sezon.rok = wyborySezon(s.prezes);
      oglosWybory(s);
      const w = structuredClone(s.wybory!);
      zrob(s, { typ: 'poprzyjKandydata', kandydat: nr });
      const przed = s.zaufanie;
      s.sezon.tydzien = PREZES.glosowanie;
      tydzienPrezesa(s, null);
      expect(s.wybory).toBeNull();
      expect(s.prezes.od).toBe(s.sezon.rok);
      return { wygral: w.kandydaci.findIndex((k) => k.nazwa === s.prezes.nazwa), zmiana: s.zaufanie - przed };
    };
    expect(wynik(null).zmiana).toBeCloseTo(0);
    for (const nr of [0, 1, 2]) {
      const w = wynik(nr);
      expect(w.zmiana).toBeCloseTo(w.wygral === nr ? PREZES.trafione : PREZES.chybione);
    }
  });
  it('blokuje poparcie poza wyborami', () => blad(gra('prezes'), { typ: 'poprzyjKandydata', kandydat: 1 }));
  it('pomysły ma tylko właściwy prezes, a każdy typ ma co najmniej dwa', () => {
    for (const typ of TYPY_PREZESOW) expect(ZDARZENIA_PREZESA.filter((z) => z.warunek!.prezes === typ).length).toBeGreaterThanOrEqual(2);
    const s = gra('pomysly');
    s.prezes.typ = 'skapy';
    const byly = new Set<string>();
    for (let rok = 0; rok < 30; rok++) for (let t = 0; t < 26; t++) {
      Object.assign(s.sezon, { rok: 2100 + rok, tydzien: t });
      losujZdarzenie(s);
      if (s.zdarzenie?.id.startsWith('p-')) byly.add(s.zdarzenie.id);
    }
    expect([...byly].sort()).toEqual(['p-skapy-pilki', 'p-skapy-woda']);
  });
});

describe('stół negocjacji', () => {
  const zKlubu = (s: StanGry) => s.lista.map((id) => s.zawodnicy[id]!).filter((z) => z.klubId !== null);
  it('ustalenia zmieniają cenę klubu i zostają w granicach', () => {
    for (let i = 0; i < 12; i++) {
      const s = gra(`stol-${i}`);
      const z = zKlubu(s)[0]!;
      const przed = cenaKlubu(s, z);
      for (let n = 0; !powodBezStolu(s, z); n++) zrob(s, { typ: 'ruchPrzyStole', zawodnik: z.id, ruch: RUCHY[n % 3]! });
      const t = stolZ(s, z.id);
      expect(t.log.length).toBeLessThanOrEqual(STOL.rund);
      expect(t.mnoznik).toBeGreaterThanOrEqual(STOL.najnizej);
      expect(t.mnoznik).toBeLessThanOrEqual(STOL.zerwane);
      expect(Math.sign(cenaKlubu(s, z) - przed) * Math.sign(t.mnoznik - 1)).toBeGreaterThanOrEqual(0);
      blad(s, { typ: 'ruchPrzyStole', zawodnik: z.id, ruch: 'konkret' });
      expect(niespojnosc(s)).toBeNull();
    }
  });
  it('ten sam ruch powtórzony działa słabiej, a wynik nie zależy od ponownego wczytania', () => {
    const s = gra('stol');
    const z = zKlubu(s)[0]!;
    const pierwsza = szansaRuchu(s, z, 'konkret');
    const kopia = structuredClone(s);
    zrob(s, { typ: 'ruchPrzyStole', zawodnik: z.id, ruch: 'konkret' });
    zrob(kopia, { typ: 'ruchPrzyStole', zawodnik: z.id, ruch: 'konkret' });
    expect(kopia.stoly).toEqual(s.stoly);
    expect(szansaRuchu(s, z, 'konkret')).toBeLessThan(pierwsza);
  });
  it('zachowanie zdradza rozmówcę, a wolnych i własnych nie ma z kim negocjować', () => {
    const s = gra('stol');
    for (const z of zKlubu(s)) { const r = rozmowca(s, z); expect(PO_CZYM_POZNAC[r.typ]).toContain(r.poznac); }
    const wolny = s.lista.map((id) => s.zawodnicy[id]!).find((z) => z.klubId === null);
    if (wolny) blad(s, { typ: 'ruchPrzyStole', zawodnik: wolny.id, ruch: 'konkret' });
    blad(s, { typ: 'ruchPrzyStole', zawodnik: mojKlub(s).kadra[0]!, ruch: 'konkret' });
    s.sezon.tydzien = 6;
    blad(s, { typ: 'ruchPrzyStole', zawodnik: zKlubu(s)[0]!.id, ruch: 'konkret' });
  });
});

describe('rezerwy', () => {
  it('w lidze rezerw każdy gra z każdym dwa razy: raz u siebie i raz na wyjeździe', () => {
    const pary = Array.from({ length: 14 }, (_, i) => paryRezerw(i + 1)).flatMap((p) => { expect(new Set(p.flat()).size).toBe(8); return p.map((x) => x.join('-')); });
    expect(new Set(pary).size).toBe(56);
    expect(Array.from({ length: 18 }, (_, i) => rundaRezerw(i + 1)).filter(Boolean)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
  });
  it('daje minuty tym, którzy nie zagrali, i kosztuje; wyłączone nic nie robią', () => {
    const s = gra('rezerwy');
    s.sezon.tydzien = 3;
    const pierwsi = mojaKadra(s).slice(0, 13).map((z) => z.id);
    const minuty = new Map(pierwsi.map((id) => [id, 90]));
    meczRezerw(s, minuty);
    expect(minuty.size).toBe(13);
    zrob(s, { typ: 'ustawRezerwy', aktywne: true, kto: 'mlodzi' });
    const wybrani = kadraRezerw(s, minuty);
    const przed = mojKlub(s).saldo;
    meczRezerw(s, minuty);
    expect(wybrani.length).toBeGreaterThan(0);
    expect(wybrani.length).toBeLessThanOrEqual(REZERWY.zKadry);
    for (const z of wybrani) { expect(pierwsi).not.toContain(z.id); expect(minuty.get(z.id)).toBe(REZERWY.minuty); }
    expect(mojKlub(s).saldo).toBeLessThan(przed);
    expect(s.rezerwy.tabela.every((w) => w[0] === 1)).toBe(true);
    expect(s.rezerwy.ostatni!.strzelcy).toHaveLength(s.rezerwy.ostatni!.wynik[0]);
    expect(niespojnosc(s)).toBeNull();
  });
  it('wracający po urazie zyskują ostatni tydzień, ale świeżo kontuzjowani nie', () => {
    const s = gra('rezerwy');
    s.sezon.tydzien = 4;
    zrob(s, { typ: 'ustawRezerwy', aktywne: true, kto: 'wracajacy' });
    const [a, b] = mojaKadra(s) as [ReturnType<typeof mojaKadra>[0], ReturnType<typeof mojaKadra>[0]];
    a.kontuzja = 2; b.kontuzja = 2;
    meczRezerw(s, new Map([[b.id, 40]]));
    expect([a.kontuzja, b.kontuzja]).toEqual([1, 2]);
  });
  it('włączone w połowie sezonu nadrabiają rozegrane kolejki, a ponowne włączenie nie liczy ich drugi raz', () => {
    const s = gra('rezerwy');
    s.sezon.tydzien = 19;
    zrob(s, { typ: 'ustawRezerwy', aktywne: true, kto: 'mlodzi' });
    expect(s.rezerwy.tabela.map((w) => w[0])).toEqual(Array(8).fill(9));
    zrob(s, { typ: 'ustawRezerwy', aktywne: false, kto: 'mlodzi' });
    zrob(s, { typ: 'ustawRezerwy', aktywne: true, kto: 'mlodzi' });
    expect(s.rezerwy.tabela[0]![0]).toBe(9);
  });
  it('objawienie z rezerw przechodzi do kadry, a latem tabela jest czysta', () => {
    const s = gra('rezerwy');
    zrob(s, { typ: 'ustawRezerwy', aktywne: true, kto: 'rezerwowi' });
    for (let i = 0; i < 200 && !s.rezerwy.objawienie; i++) { s.sezon.rok = 2100 + i; s.sezon.tydzien = 3; meczRezerw(s, new Map()); }
    const z = s.rezerwy.objawienie!;
    expect(z).toBeTruthy();
    expect(odczytaj(zapiszTekst(s)).rezerwy.objawienie!.id).toBe(z.id);
    zrob(s, { typ: 'objawienieDoKadry', biore: true });
    expect(mojKlub(s).kadra).toContain(z.id);
    expect(niespojnosc(s)).toBeNull();
    latoRezerw(s);
    expect(s.rezerwy.tabela.flat().every((x) => x === 0)).toBe(true);
    blad(s, { typ: 'objawienieDoKadry', biore: true });
  });
});

describe('organizacja meczu', () => {
  const domowy = (s: StanGry) => { const m = s.sezon.mecze.find((x) => x.dom === s.klubGracza && x.gosc !== s.derby.rywal)!; m.widzow = 200; m.wynik = [1, 0]; return m; };
  it('zwykłe ustawienie poza derbami nic nie zmienia', () => {
    const s = gra('organizacja');
    const przed = [mojKlub(s).saldo, s.kibice.nastroj];
    tydzienOrganizacji(s, domowy(s));
    expect([mojKlub(s).saldo, s.kibice.nastroj]).toEqual(przed);
  });
  it('bez ochrony grozi burda, z firmą nigdy, a derby są groźniejsze', () => {
    const s = gra('organizacja');
    const zwykly = domowy(s);
    const derby = s.sezon.mecze.find((x) => x.dom === s.klubGracza && x.gosc === s.derby.rywal)!;
    s.organizacja.ochrona = 0;
    expect(szansaBurdy(s, derby)).toBeGreaterThan(szansaBurdy(s, zwykly));
    s.organizacja.ochrona = 2;
    expect(szansaBurdy(s, derby)).toBe(0);
  });
  it('atrakcja działa raz, kosztuje, a powtórzona słabnie', () => {
    const s = gra('organizacja');
    zrob(s, { typ: 'ustawOrganizacje', zmiana: { atrakcja: 'orkiestra' } });
    expect(silaOrkiestry(s)).toBe(ORGANIZACJA.atrakcja.orkiestra.sila);
    const przed = mojKlub(s).saldo;
    tydzienOrganizacji(s, domowy(s));
    expect(mojKlub(s).saldo).toBe(przed - ORGANIZACJA.atrakcja.orkiestra.koszt);
    expect(silaOrkiestry(s)).toBe(0);
    zrob(s, { typ: 'ustawOrganizacje', zmiana: { atrakcja: 'orkiestra' } });
    expect(silaOrkiestry(s)).toBeLessThan(ORGANIZACJA.atrakcja.orkiestra.sila!);
    expect(niespojnosc(s)).toBeNull();
  });
});

describe('rozmowy przy ławce', () => {
  const [a, b] = [klubTestowy(1, 45), klubTestowy(2, 45, 8, {}, 2)];
  const nowy = (seed: number) => nowyMecz(seed, 8, { ...strona(a, true), momenty: true }, strona(b), false, { sedzia: 'rowniak', murawa: 'sucha' });
  it('nieużyte nie zmieniają przebiegu meczu', () => {
    const zwykly = rozegrajMecz(nowy(7), []);
    const st = nowy(7);
    st.lawka!.zostalo = 0;
    expect(rozegrajMecz(st, [{ faza: 5, lawka: 'protest' }]).zdarzenia).toEqual(zwykly.zdarzenia);
  });
  it('siła wraca do normy po 15 minutach', () => {
    const st = nowy(3);
    const bonus = st.druzyny[0].bonus;
    krokMeczu(st, [{ faza: 0, lawka: 'spokoj' }], 0);
    expect(st.druzyny[0].bonus).toBeCloseTo(bonus + LAWKA.spokoj.sila);
    expect(sprawdzRozmowe(st)).toBe('zaWczesnie');
    while (st.sekunda < LAWKA.trwa + 120) krokMeczu(st, [], 0);
    expect(st.druzyny[0].bonus).toBeCloseTo(bonus);
    expect(st.druzyny[0].gwizdki).toBeUndefined();
  });
  it('druga uwaga odsyła trenera na trybuny: koniec okrzyków, rozmów i pogadanki w przerwie', () => {
    let wyrzucony: ReturnType<typeof nowy> | undefined;
    for (let seed = 0; seed < 80 && !wyrzucony; seed++) {
      const decyzje: DecyzjaMeczu[] = Array.from({ length: 200 }, (_, faza) => ({ faza, lawka: 'protest', rozmowa: 'ostra' }));
      const st = rozegrajMecz(nowy(seed), decyzje);
      if (st.zdarzenia.some((z) => z.lawka?.kartka === 'czerwona' && z.sekunda < 2600)) wyrzucony = st;
    }
    expect(wyrzucony!.druzyny[0].okrzykow).toBe(0);
    expect(wyrzucony!.zdarzenia.filter((z) => z.lawka)).toHaveLength(LAWKA.uwag);
    expect(wyrzucony!.zdarzenia.some((z) => z.typ === 'rozmowa')).toBe(false);
  });
  it('w transmisji rozmowa trafia do decyzji raz na akcję', () => {
    const s = gra('lawka');
    s.sezon.tydzien = 3;
    zrob(s, { typ: 'automatycznySklad' });
    const p = przygotujMeczGracza(s)!;
    const t = new Transmisja(p.stan, p.strona, 1, true);
    expect(t.zdecyduj({ lawka: 'spokoj' })).toBeNull();
    expect(t.zdecyduj({ lawka: 'spokoj' })).toBeTruthy();
    expect(t.decyzje.filter((d) => d.lawka)).toHaveLength(1);
  });
});

describe('analiza porażki', () => {
  const porazka = (seed: string): StanGry => {
    const s = gra(seed);
    for (let i = 0; i < 30 && !przegrany(s); i++) {
      zrob(s, { typ: 'automatycznySklad' });
      s.zdarzenie = null; s.oferty = [];
      for (const id of mojKlub(s).kadra) s.zawodnicy[id]!.morale = 5;
      zrob(s, { typ: 'rozegrajKolejke' });
    }
    return s;
  };
  it('trafna diagnoza wzmacnia, chybiona osłabia, a po następnym meczu mija', () => {
    const s = porazka('analiza');
    const r = przegrany(s)!;
    const lista = diagnozy(r, r.dom === s.klubGracza ? 0 : 1);
    const dobra = structuredClone(s);
    zrob(dobra, { typ: 'postawDiagnoze', diagnoza: lista[0]!.co });
    expect(silaAnalizy(dobra)).toBe(ANALIZA.sila[2]);
    blad(dobra, { typ: 'postawDiagnoze', diagnoza: lista[1]!.co });
    const zla = structuredClone(s);
    zrob(zla, { typ: 'postawDiagnoze', diagnoza: lista[5]!.co });
    if (lista[0]!.ile - lista[5]!.ile > ANALIZA.blisko) expect(silaAnalizy(zla)).toBe(ANALIZA.sila[0]);
    dobra.zdarzenie = null; dobra.oferty = [];
    while (!meczGracza(dobra)) { dobra.zdarzenie = null; dobra.oferty = []; zrob(dobra, { typ: 'rozegrajKolejke' }); }
    dobra.zdarzenie = null; dobra.oferty = [];
    zrob(dobra, { typ: 'automatycznySklad' });
    zrob(dobra, { typ: 'rozegrajKolejke' });
    expect(dobra.analiza).toBeNull();
  });
  it('czyta to, co widać w raporcie', () => {
    const staty = { gole: 0, strzaly: 10, celne: 4, posiadanie: 50, rozne: 0, faule: 5, zolte: 0, czerwone: 0, xg: 0.8, rozegrania: 50, udaneRozegrania: 30, ataki: 20, odbiory: 0, strzalyPo70: 2 };
    const raport = (my: object, oni: object, gole: number[] = []) => ({ staty: [{ ...staty, ...my }, { ...staty, ...oni }], gole: gole.map((minuta) => ({ minuta, druzyna: 1, nazwa: 'X' })) }) as unknown as RaportMeczu;
    expect(diagnozy(raport({}, { gole: 2 }, [75, 88]), 0)[0]!.co).toBe('koncowka');
    expect(diagnozy(raport({ posiadanie: 25, udaneRozegrania: 15 }, { gole: 1 }, [20]), 0)[0]!.co).toBe('srodek');
    expect(diagnozy(raport({}, { gole: 3, xg: 3.2 }, [5, 20, 40]), 0)[0]!.co).toBe('obrona');
    expect(diagnozy(raport({ czerwone: 1, zolte: 3 }, { gole: 1 }, [50]), 0)[0]!.co).toBe('dyscyplina');
    expect(diagnozy(raport({ xg: 2, gole: 2 }, { gole: 3, xg: 0.7 }, [10, 20, 30]), 0)[0]!.co).toBe('pech');
    expect(diagnozy(raport({ xg: 2.2, gole: 0 }, { gole: 1, xg: 1.9 }, [30]), 0)[0]!.co).toBe('skutecznosc');
  });
});

it('nowy sezon sprząta rozmowy, analizę i tabelę rezerw, a zapis wraca bez zmian', () => {
  const s = gra('sprzatanie');
  s.stoly[s.lista[0]!] = { mnoznik: 0.9, cierpliwosc: 1, stan: 'trwa', log: [{ ruch: 'blef', udany: true }] };
  s.analiza = { wybor: 'pech', trafnosc: 1 };
  zrob(s, { typ: 'ustawRezerwy', aktywne: true, kto: 'mlodzi' });
  expect(odczytaj(zapiszTekst(s))).toEqual(s);
  zakonczNaMiejscu(s, 4);
  expect([s.stoly, s.analiza, s.rezerwy.aktywne]).toEqual([{}, null, true]);
});

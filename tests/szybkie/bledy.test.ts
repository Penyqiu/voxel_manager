import { describe, expect, it } from 'vitest';
import { testowaGra } from '../../scripts/automat.ts';
import { bledyStanu } from '../../scripts/polowanie.ts';
import { JUNIORZY, KADRA } from '../../src/config/zawodnicy.ts';
import { TURNIEJ } from '../../src/config/epoka.ts';
import { ZIMA } from '../../src/config/ligi.ts';
import { HALA } from '../../src/config/okolica.ts';
import { osiagnieciaSezonu, przejrzyjKronike } from '../../src/sim/club/kronika.ts';
import { dodajSiostrzenca } from '../../src/sim/club/otoczenie.ts';
import { rozliczKlauzule, zwrocWypozyczonych } from '../../src/sim/club/wypozyczenia.ts';
import { definicja, zastosuj } from '../../src/sim/events/zdarzenia.ts';
import type { Kraj, Poziom, StanGry } from '../../src/sim/model/typy.ts';
import { meczGracza, rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import { nazwaZawodnika } from '../../src/sim/model/zawodnik.ts';
import { bladPiatki, naParkiet } from '../../src/sim/season/hala.ts';
import { turniejRoku, tydzienTurnieju } from '../../src/sim/season/turniej.ts';
import { najlepszaPiatka } from '../../src/sim/match/hala.ts';
import { strzelcy } from '../../src/sim/season/tabela.ts';
import { dodajDoKadry, kadra, klub, mojaKadra, mojKlub, usunZKadry } from '../../src/sim/stan.ts';
import { tydzienWyprawy } from '../../src/sim/club/wyprawy.ts';
import { zastosujAkcje, type Akcja } from '../../src/state/akcje.ts';

const zrob = (s: StanGry, a: Akcja) => expect(zastosujAkcje(s, a).blad).toBeNull();
function przejdz(s: StanGry, id: number, kraj?: Kraj, poziom: Poziom = 6): void {
  s.ekrany = [{ typ: 'propozycje', rok: s.sezon.rok, klub: '', poziom: 8, oferty: [{ klub: id, ...(kraj && { kraj }), nazwa: 'X', poziom, sila: 1, miejsce: 5, mnoznik: 1 }] }];
  zrob(s, { typ: 'przyjmijPropozycje', nr: 0 });
}
const zPola = (s: StanGry) => mojaKadra(s).find((z) => z.pozycja === 'OB' && z.id !== s.kapitan)!;

describe('odejście zawodnika', () => {
  it('nie zostawia po nim prośby, rożnych ani miejsca w sercach kibiców', () => {
    const s = testowaGra('odejscie');
    const z = zPola(s);
    s.kibice.ulubieniec = z.id;
    s.prosba = { zawodnik: z.id, powod: 'wesele' as never };
    Object.assign(mojKlub(s).taktyka, { karny: z.id, rozny: z.id, wolny: z.id });
    usunZKadry(s, z);
    expect(s.prosba).toBeNull();
    expect(bledyStanu(s)).toEqual([]);
  });

  it('zwolniony siostrzeniec od razu kończy umowę z prezesem', () => {
    const s = testowaGra('siostrzeniec');
    dodajSiostrzenca(s, 4);
    const zaufanie = s.zaufanie;
    zrob(s, { typ: 'zwolnijZawodnika', zawodnik: s.umowa!.zawodnik! });
    expect(s.umowa).toBeNull();
    expect(s.zaufanie).toBeLessThan(zaufanie);
  });

  it('zdarzenie nie sięga po kogoś, kto gra już gdzie indziej, ani po przypadkowego kolegę', () => {
    const s = testowaGra('zdarzenie');
    const z = zPola(s);
    usunZKadry(s, z);
    dodajDoKadry(s, z, klub(s, 1));
    const bohater = { id: 'spoznialski', zawodnik: z.id };
    for (const x of [{ typ: 'odchodzi' }, { typ: 'kontuzja', tygodnie: 3 }, { typ: 'dalej', id: 'x', za: 2 }] as const) zastosuj(s, x, bohater, '');
    expect(z.klubId).toBe(1);
    expect(mojaKadra(s).every((x) => !x.kontuzja)).toBe(true);
    expect(s.watek).toBeNull();
  });
});

describe('procent od sprzedaży', () => {
  it('przepada razem z zagranicznym klubem i nie trafia do jego następcy', () => {
    const s = testowaGra('procent');
    przejdz(s, 84, 'czechy');
    const z = zPola(s);
    usunZKadry(s, z);
    dodajDoKadry(s, z, klub(s, 5));
    z.klauzula = { klub: 84, procent: 20 };
    przejdz(s, 40, undefined, klub(s, 40).poziom);
    expect(z.klauzula).toBeUndefined();
    expect(() => rozliczKlauzule(s, z, klub(s, 5), 1000)).not.toThrow();
  });
});

describe('wypożyczenia i obietnice', () => {
  it('junior wraca do akademii zdrowy i z zamkniętym sezonem', () => {
    const s = testowaGra('junior');
    const z = s.akademia[0]!;
    zrob(s, { typ: 'oddajNaOgranie', zawodnik: z.id });
    Object.assign(z, { kontuzja: 9, zawieszenie: 1, zolte: 3 });
    Object.assign(z.stat, { mecze: 12, gole: 2 });
    zwrocWypozyczonych(s, true);
    expect(s.akademia).toContain(z);
    expect(z).toMatchObject({ kontuzja: 0, zawieszenie: 0, zolte: 0, meczeKariera: 12, goleKariera: 2, stat: { mecze: 0, gole: 0 } });
    expect(s.wiadomosci[0]!.tekst).toMatch(/12\smeczów i 2\sgole/);
  });

  it('z kończącą się umową nie idzie się na wypożyczenie', () => {
    const s = testowaGra('umowa');
    przejdz(s, klub(s, 25).id, undefined, klub(s, 25).poziom);
    const z = zPola(s);
    expect(mojKlub(s).poziom).toBeLessThanOrEqual(5);
    z.kontrakt.doSezonu = s.sezon.rok;
    expect(zastosujAkcje(s, { typ: 'oddajNaOgranie', zawodnik: z.id }).blad).toMatch(/przedłuż/);
    zrob(s, { typ: 'przedluzKontrakt', zawodnik: z.id, sezony: 2 });
    zrob(s, { typ: 'oddajNaOgranie', zawodnik: z.id });
  });

  it('pauza za kartki nie łamie obietnicy gry', () => {
    const s = testowaGra('obietnica');
    const z = zPola(s);
    while (s.sezon.tydzien < 3) { s.zdarzenie = null; s.oferty = []; expect(rozegrajTydzien(s)).toBeNull(); }
    expect(s.sezon.tydzien).toBeLessThan(ZIMA.od);
    s.zdarzenie = null; s.oferty = [];
    z.obietnica = { typ: 'sklad', mecze: 0, wystepy: 0 };
    z.zawieszenie = 1;
    zrob(s, { typ: 'automatycznySklad' });
    expect(rozegrajTydzien(s)).toBeNull();
    expect(z.obietnica).toMatchObject({ mecze: 0, wystepy: 0 });
  });
});

describe('zmiana klubu latem', () => {
  it('mistrz kraju zachowuje przepustkę do Europy, a zwykły klub jej nie dostaje', () => {
    for (const [miejsce, typ] of [[1, 'mistrzow'], [9, undefined]] as const) {
      const s = testowaGra('przepustka');
      const k = s.kluby.find((x) => x.poziom === 1)!;
      k.historia = [{ rok: s.sezon.rok - 1, poziom: 1, miejsce, punkty: 40 }];
      przejdz(s, k.id, undefined, 1);
      expect(s.europa?.typ).toBe(typ);
      expect(bledyStanu(s)).toEqual([]);
    }
  });
});

describe('hala i wielkie turnieje', () => {
  it('kapitan zbierze piątkę także wtedy, gdy zdrowi są prawie sami bramkarze', () => {
    const s = testowaGra('sami-bramkarze');
    s.akademia = [];
    const nasi = mojaKadra(s);
    nasi.forEach((z, i) => { z.kontuzja = i < 6 ? 0 : 5; z.pozycja = i < 3 ? 'BR' : 'OB'; });
    expect(naParkiet(s)).toHaveLength(6);
    expect(bladPiatki(s, najlepszaPiatka(naParkiet(s)))).toBeNull();
  });

  it('uraz z turnieju dogranego przez kapitana trwa tyle, ile zapowiedziano', () => {
    let urazow = 0;
    for (let i = 0; i < 60 && !urazow; i++) {
      const s = testowaGra(`uraz-w-hali${i}`);
      s.sezon.tydzien = HALA.tydzien;
      s.zdarzenie = null;
      s.oferty = [];
      zrob(s, { typ: 'zapiszNaHale' });
      expect(rozegrajTydzien(s)).toBeNull();
      for (const w of s.wiadomosci) {
        const x = /^(.+) zderzył się w hali z bandą\. Przerwa: (\d) tyg/.exec(w.tekst);
        if (!x) continue;
        urazow++;
        expect(mojaKadra(s).filter((z) => nazwaZawodnika(z) === x[1]).map((z) => z.kontuzja)).toContain(+x[2]!);
      }
    }
    expect(urazow).toBeGreaterThan(0);
  });

  it('za granicą w hali grają kluby z tej ligi, a nikt nie jedzie na turniej z Polską', () => {
    const s = testowaGra('hala-za-granica');
    przejdz(s, 84, 'czechy');
    s.sezon.tydzien = HALA.tydzien;
    zrob(s, { typ: 'zapiszNaHale' });
    expect(s.hala!.grupy.flat().every((id) => klub(s, id).zagranica === 'czechy')).toBe(true);
    expect(new Set(s.hala!.grupy.flat()).size).toBe(8);
    for (const z of mojaKadra(s)) for (const c of Object.keys(z.cechy) as (keyof typeof z.cechy)[]) z.cechy[c] = 95;
    s.sezon.tydzien = TURNIEJ.lato.od;
    let bylo = 0;
    for (let rok = 1999; rok < 2060; rok++) {
      if (!turniejRoku(s.seed, rok + 1)?.polska) continue;
      s.sezon.rok = rok;
      s.turniej = null;
      tydzienTurnieju(s);
      if (!s.turniej) continue;
      bylo++;
      expect((s.turniej as { kadrowicz: number }).kadrowicz).toBe(0);
    }
    expect(bylo).toBeGreaterThan(5);
  });
});

describe('statystyki', () => {
  const wszystko = (s: StanGry, ile: number) => { for (let i = 0; i < ile; i++) { s.zdarzenie = null; s.oferty = []; zrob(s, { typ: 'automatycznySklad' }); expect(rozegrajTydzien(s)).toBeNull(); } };

  it('kronika nie dolicza goli dla innych klubów i pamięta tych, którzy odeszli w trakcie sezonu', () => {
    const s = testowaGra('kronika-klubu');
    wszystko(s, 10);
    const moj = mojKlub(s).id;
    const gole = new Map<number, number>();
    for (const m of s.sezon.mecze) for (const g of m.gole) if ((g.druzyna ? m.gosc : m.dom) === moj) gole.set(g.zawodnik, (gole.get(g.zawodnik) ?? 0) + 1);
    const odszedl = s.zawodnicy[[...gole.keys()][0]!]!;
    usunZKadry(s, odszedl);
    const nowy = kadra(s, klub(s, 1)).find((z) => z.pozycja === 'NA')!;
    usunZKadry(s, nowy);
    dodajDoKadry(s, nowy, mojKlub(s));
    Object.assign(nowy, { kontuzja: 40, kontrakt: { pensja: 0, doSezonu: s.sezon.rok + 1 } });
    nowy.stat.gole = 30;
    nowy.stat.mecze = 10;
    wszystko(s, 5);
    przejrzyjKronike(s);
    expect(s.kronika.ludzie[odszedl.id]!.gole).toBe(gole.get(odszedl.id));
    expect(s.kronika.ludzie[nowy.id]).toBeUndefined();
  });

  it('za sezon bez porażki chwali się tylko tego, kto prowadził klub od początku', () => {
    for (const [tydzien, ma] of [[0, true], [15, false]] as const) {
      const s = testowaGra('niepokonani');
      const id = s.klubGracza;
      for (const m of s.sezon.mecze) if (m.dom === id || m.gosc === id) m.wynik = [1, 1];
      s.transakcje[0]!.tydzien = tydzien;
      osiagnieciaSezonu(s, false);
      expect(s.osiagniecia.some((o) => o.id === 'niepokonani')).toBe(ma);
    }
  });

  it('korona strzelców nie należy się za gole z innej ligi', () => {
    const s = testowaGra('korona');
    wszystko(s, 10);
    const z = kadra(s, klub(s, 1)).find((x) => x.pozycja === 'NA')!;
    z.stat.gole = 99;
    for (const p of [1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const [krol] = strzelcy(s, p, 1);
      expect(krol!.gole).toBeLessThan(40);
      expect(klub(s, krol!.klub).poziom).toBe(p);
    }
  });
});

describe('wyprawa skauta', () => {
  /** Szuka tygodnia, w którym skaut wraca z danym odkryciem. */
  const wyprawa = (przygotuj: (s: StanGry) => void, wynik: RegExp): StanGry => {
    for (let i = 0; i < 400; i++) {
      const s = testowaGra(`skaut${i}`);
      przygotuj(s);
      s.wyprawa = { region: 'wsie', zostalo: 1 };
      tydzienWyprawy(s);
      if (wynik.test(s.wiadomosci.map((w) => w.tekst).join())) return s;
    }
    throw new Error('Skaut niczego nie znalazł.');
  };

  it('odkryty junior zostaje w akademii, nawet gdy inni są zdolniejsi, a gracz wie, kto zwolnił miejsce', () => {
    const s = wyprawa((g) => {
      while (g.akademia.length < JUNIORZY.miejsc) g.akademia.push({ ...structuredClone(g.akademia[0]!), id: g.nastepnyId++ });
      for (const z of g.akademia) z.potencjal = 99;
    }, /wśród juniorów/);
    expect(s.akademia).toHaveLength(JUNIORZY.miejsc);
    expect(s.akademia.at(-1)!.potencjal).toBeLessThan(99);
    expect(s.wiadomosci.map((w) => w.tekst).join()).toContain('Miejsce zwalnia: ');
  });

  it('przy pełnej kadrze skaut mówi, że kogoś znalazł', () => {
    wyprawa((g) => {
      const k = mojKlub(g);
      for (const z of g.kluby.filter((x) => x.id !== k.id).flatMap((x) => kadra(g, x))) if (k.kadra.length < KADRA.maksimum) { usunZKadry(g, z); dodajDoKadry(g, z, k); }
    }, /kogoś znalazł, ale kadra jest pełna/);
  });
});

describe('umowy i pełna kadra', () => {
  it('nowa umowa nie skraca starej, a klikanie w tę samą nie podnosi morale', () => {
    const s = testowaGra('umowy');
    mojKlub(s).poziom = 4;
    const z = zPola(s);
    const rok = s.sezon.rok;
    z.kontrakt = { pensja: 1000, doSezonu: rok + 3 };
    expect(zastosujAkcje(s, { typ: 'przedluzKontrakt', zawodnik: z.id, sezony: 1 }).blad).toContain('trwa dłużej');
    expect(z.kontrakt).toEqual({ pensja: 1000, doSezonu: rok + 3 });
    z.kontrakt.doSezonu = rok + 1;
    const morale = (z.morale = 50);
    zrob(s, { typ: 'przedluzKontrakt', zawodnik: z.id, sezony: 2 });
    const po = z.morale;
    expect(po).toBeGreaterThan(morale);
    for (let i = 0; i < 5; i++) zrob(s, { typ: 'przedluzKontrakt', zawodnik: z.id, sezony: 2 });
    expect(z.morale).toBe(po);
  });

  it('nowy zawodnik ze zdarzenia nie przepada po cichu, gdy kadra jest pełna', () => {
    for (const id of ['siostrzeniec', 'brat', 'kuzyn', 'p-wujek-siostrzeniec']) {
      const s = testowaGra('pelna');
      const k = mojKlub(s);
      for (const z of s.kluby.filter((x) => x.id !== k.id).flatMap((x) => kadra(s, x))) {
        if (k.kadra.length >= KADRA.maksimum) break;
        usunZKadry(s, z);
        dodajDoKadry(s, z, k);
      }
      s.zdarzenie = { id, zawodnik: k.kadra[2]! };
      const przed = [k.saldo, s.zaufanie];
      expect(zastosujAkcje(s, { typ: 'rozstrzygnijZdarzenie', wybor: 0 }).blad, id).toContain('pełna');
      expect([k.saldo, s.zaufanie]).toEqual(przed);
      // Zawsze zostaje inne wyjście, a po zwolnieniu miejsca także to pierwsze.
      zrob(structuredClone(s), { typ: 'rozstrzygnijZdarzenie', wybor: definicja(id).wybory.length - 1 });
      usunZKadry(s, mojaKadra(s).at(-1)!);
      zrob(s, { typ: 'rozstrzygnijZdarzenie', wybor: 0 });
      expect(k.kadra.length, id).toBe(KADRA.maksimum);
    }
  });

  it('za sprzedaż w zdarzeniu nie ma pieniędzy, gdy zawodnik nie może odejść', () => {
    for (const id of ['kupiecPrezesa', 'p-handlowiec-kupiec']) {
      const s = testowaGra('minimum');
      const k = mojKlub(s);
      const z = zPola(s);
      for (const x of mojaKadra(s)) if (x.id !== z.id && x.pozycja !== 'BR' && k.kadra.length > KADRA.minimum) usunZKadry(s, x);
      s.zdarzenie = { id, zawodnik: z.id };
      const saldo = k.saldo;
      const wybor = definicja(id).wybory.findIndex((w) => w.skutki.some((x) => x.typ === 'odchodzi'));
      expect(zastosujAkcje(s, { typ: 'rozstrzygnijZdarzenie', wybor }).blad).toContain('poniżej');
      expect(k.saldo).toBe(saldo);
      // Gdy zawodnik odejdzie inną drogą, jego sprawa znika razem z nim.
      usunZKadry(s, z);
      expect(s.zdarzenie).toBeNull();
    }
  });

  it('premia do siły czeka przez wolny tydzień na najbliższy mecz', () => {
    const s = testowaGra('premia');
    s.sezon.tydzien = 0;
    while (meczGracza(s)) s.sezon.tydzien++;
    s.zdarzenie = null;
    s.efekty.sila = 3;
    expect(rozegrajTydzien(s)).toBeNull();
    expect(s.efekty.sila).toBe(3);
    while (!meczGracza(s)) { s.zdarzenie = null; s.oferty = []; expect(rozegrajTydzien(s)).toBeNull(); }
    zrob(s, { typ: 'automatycznySklad' });
    s.zdarzenie = null;
    s.oferty = [];
    expect(rozegrajTydzien(s)).toBeNull();
    expect(s.efekty.sila).toBe(0);
  });

  it('powrót wypożyczonych nie zostawia klubu bez bramkarza ani z garstką ludzi', () => {
    const s = testowaGra('powroty');
    const k = mojKlub(s);
    for (const z of mojaKadra(s)) if (z.pozycja === 'BR' || k.kadra.length > KADRA.minimum) usunZKadry(s, z);
    while (k.kadra.length > KADRA.minimum - 1) usunZKadry(s, mojaKadra(s).at(-1)!);
    const [obcy] = kadra(s, klub(s, 1)).filter((z) => z.pozycja === 'BR');
    usunZKadry(s, obcy!);
    dodajDoKadry(s, obcy!, k);
    obcy!.wypozyczenie = { klub: 1, powrot: s.sezon.rok * 26 + s.sezon.tydzien + 1 };
    expect(rozegrajTydzien(s)).toBeNull();
    expect(obcy!.klubId).toBe(1);
    expect(k.kadra.length).toBeGreaterThanOrEqual(KADRA.minimum);
    expect(mojaKadra(s).some((z) => z.pozycja === 'BR')).toBe(true);
  });
});

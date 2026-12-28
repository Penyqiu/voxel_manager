import { describe, expect, it } from 'vitest';
import { kariera, losowy } from '../../scripts/automat.ts';
import { rownolegle } from '../../scripts/rownolegle.ts';
import { PUCHAR } from '../../src/config/klub.ts';
import { OKRZYK } from '../../src/config/mecz.ts';
import { JUNIORZY } from '../../src/config/zawodnicy.ts';
import { niespojnosc, schematStanu } from '../../src/save/schemat.ts';
import { pogodz, relacjeZawodnika, szansaZgody } from '../../src/sim/club/relacje.ts';
import { cenaJuniora } from '../../src/sim/club/juniorzy.ts';
import { rozegrajMecz, koniecSerii, krokMeczu, nowyMecz } from '../../src/sim/match/silnik.ts';
import { reakcja } from '../../src/sim/match/rozmowa.ts';
import { charakterZId } from '../../src/sim/model/zawodnik.ts';
import { CHARAKTERY, OKRZYKI, TONY, type DecyzjaMeczu, type Mecz, type Okrzyk, type StanMeczu, type Ton } from '../../src/sim/model/typy.ts';
import { poDerbach, zadra } from '../../src/sim/season/derby.ts';
import { meczeRundy, zwyciezca } from '../../src/sim/season/puchar.ts';
import { meczGracza, przygotujMeczGracza, rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import { klub, mojaKadra, mojKlub, usunZKadry } from '../../src/sim/stan.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import { Transmisja } from '../../src/state/transmisja.ts';
import { gra, zakonczNaMiejscu } from '../pomoc/gra.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';
import type { WynikSerii, ZadanieSerii } from '../pomoc/seria.ts';

const mecz = (seed: number, decyzje: DecyzjaMeczu[] = [], puchar = false): StanMeczu =>
  rozegrajMecz(nowyMecz(seed, 8, strona(klubTestowy(seed, 40), true), strona(klubTestowy(seed + 900, 40, 8, {}, 2)), puchar), decyzje);
const wszedzie = (d: Omit<DecyzjaMeczu, 'faza'>): DecyzjaMeczu[] => Array.from({ length: 200 }, (_, faza) => ({ faza, ...d }));

/** Gra doprowadzona do tygodnia pierwszej rundy pucharu, bez kolejek ligowych po drodze. */
function przedPucharem(seed: string) {
  const s = gra(seed);
  s.sezon.tydzien = PUCHAR.tygodnie[0];
  s.zdarzenie = null;
  s.oferty = [];
  return s;
}

describe('rozmowa w przerwie', () => {
  it('działa raz, tylko w przerwie, i zmienia dopiero drugą połowę', () => {
    const bez = mecz(5);
    const z = mecz(5, wszedzie({ rozmowa: 'ostra' }));
    expect(z.zdarzenia.filter((x) => x.typ === 'rozmowa')).toHaveLength(1);
    const pierwsza = (m: StanMeczu) => m.zdarzenia.slice(0, m.zdarzenia.findIndex((x) => x.typ === 'przerwa'));
    expect(pierwsza(z)).toEqual(pierwsza(bez));
    expect(z.druzyny[0].rozmowa!.wGore + z.druzyny[0].rozmowa!.wDol).toBeGreaterThan(0);
    expect(z.druzyny[1].rozmowa).toBeNull();
  });
  it('każdy ton bywa najlepszy i każdy bywa szkodliwy', () => {
    const najlepsze = new Set<Ton>();
    const szkodliwe = new Set<Ton>();
    for (const bilans of [2, 1, 0, -1, -2]) for (const c of CHARAKTERY) for (const morale of [30, 50, 70]) {
      const w = TONY.map((t) => reakcja(t, bilans, c, morale));
      najlepsze.add(TONY[w.indexOf(Math.max(...w))]!);
      TONY.forEach((t, i) => { if (w[i]! < 0) szkodliwe.add(t); });
    }
    expect([najlepsze.size, szkodliwe.size]).toEqual([3, 3]);
  });
  it('gra zatrzymuje się w przerwie, a powtórka z tych samych decyzji daje ten sam wynik', () => {
    const t = new Transmisja(nowyMecz(9, 8, strona(klubTestowy(9, 40), true), strona(klubTestowy(8, 40, 8, {}, 2))), 0, 1, true);
    t.zSzatnia = true;
    for (let i = 0; i < 9000 && !t.szatnia; i++) t.tik(1);
    expect(t.szatnia).toBe(true);
    t.tik(1000);
    expect(t.koniec).toBe(false);
    t.wyjdzZSzatni('zart');
    expect(t.zdecyduj({ okrzyk: 'naprzod' })).toBeNull();
    expect(t.zdecyduj({ okrzyk: 'czas' })).not.toBeNull();
    t.doKonca();
    const jeszczeRaz = rozegrajMecz(nowyMecz(9, 8, strona(klubTestowy(9, 40), true), strona(klubTestowy(8, 40, 8, {}, 2))), t.decyzje);
    expect(jeszczeRaz.zdarzenia).toEqual(t.zdarzenia.toSorted((a, b) => t.stan.zdarzenia.indexOf(a) - t.stan.zdarzenia.indexOf(b)));
  });
});

describe('okrzyki', () => {
  it('są trzy na mecz, z przerwą, i kończą się same', () => {
    const m = mecz(3, wszedzie({ okrzyk: 'faulowac' }));
    const o = m.zdarzenia.filter((z) => z.typ === 'okrzyk');
    expect(o).toHaveLength(OKRZYK.naMecz);
    for (let i = 1; i < o.length; i++) expect(o[i]!.sekunda - o[i - 1]!.sekunda).toBeGreaterThanOrEqual(OKRZYK.przerwa);
    expect(m.druzyny[0].okrzyk).toBeNull();
  });
  it('żaden nie jest darmową przewagą, a w końcówce każdy ma swoją chwilę', async () => {
    const n = 5000;
    const baza = { n, a: 40, b: 40 };
    const pkt = (w: WynikSerii) => (100 * (w.wygrane + w.remisy / 2)) / n;
    const zadania: ZadanieSerii[] = [baza, ...OKRZYKI.map((okrzyk) => ({ ...baza, okrzyk })),
      ...[-1, 1].flatMap((koncowka) => [undefined, ...OKRZYKI].map((okrzyk) => ({ ...baza, koncowka, ...(okrzyk && { okrzyk }) })))];
    const w = (await rownolegle<ZadanieSerii, WynikSerii>(new URL('../pomoc/seria.ts', import.meta.url), zadania)).map(pkt);
    for (const x of w.slice(1, 4)) expect(Math.abs(x - w[0]!)).toBeLessThan(2.5);
    const [bez, naprzod, , czas] = w.slice(4, 8) as [number, number, number, number];
    expect(naprzod).toBeGreaterThan(bez);
    expect(naprzod).toBeGreaterThan(czas);
    const [bez1, naprzod1, , czas1] = w.slice(8) as [number, number, number, number];
    expect(czas1).toBeGreaterThan(bez1);
    expect(czas1).toBeGreaterThan(naprzod1);
  });
  it('„Faulować!” kosztuje kartki, a gra na czas reputację', () => {
    const ile = (okrzyk?: Okrzyk) => Array.from({ length: 150 }, (_, i) => mecz(i, okrzyk ? wszedzie({ okrzyk }) : []).druzyny[0].staty.zolte).reduce((a, b) => a + b, 0);
    expect(ile('faulowac')).toBeGreaterThan(ile() * 1.2);
    const rep = (decyzje: DecyzjaMeczu[]) => { const s = gra('czas'); s.sezon.tydzien = 3; s.zdarzenie = null; s.derby.rywal = 0; expect(rozegrajTydzien(s, decyzje)).toBeNull(); return mojKlub(s).reputacja; };
    expect(rep(wszedzie({ okrzyk: 'czas' }))).toBeLessThan(rep([]));
  });
});

describe('charaktery i relacje', () => {
  it('charakter zależy tylko od numeru, a każdy rodzaj występuje', () => {
    expect(new Set(Array.from({ length: 500 }, (_, i) => charakterZId(i + 1))).size).toBe(CHARAKTERY.length);
    const s = gra('charaktery');
    for (const z of mojaKadra(s)) expect(z.charakter).toBe(charakterZId(z.id));
  });
  it('na starcie są skłóceni bracia o wspólnym nazwisku, a kłótnia osłabia ich razem na boisku', () => {
    const s = gra('bracia');
    const b = s.relacje.find((r) => r.bracia)!;
    expect(s.zawodnicy[b.a]!.nazwisko).toBe(s.zawodnicy[b.b]!.nazwisko);
    const k = klubTestowy(4, 40);
    const [x, y] = k.klub.taktyka.sklad.slice(5, 7) as [number, number];
    const sila = (typ?: 'klotnia' | 'przyjazn') => {
      const m = nowyMecz(1, 8, { ...strona(k, true), relacje: typ ? [{ a: x, b: y, typ }] : [] }, strona(klubTestowy(5, 40, 8, {}, 2)));
      krokMeczu(m);
      return (m.druzyny[0] as unknown as { sily: { roz: [number, number] } }).sily.roz[0];
    };
    expect(sila('klotnia')).toBeLessThan(sila());
    expect(sila('przyjazn')).toBeGreaterThan(sila());
  });
  it('jedna rozmowa na tydzień; zgoda usuwa kłótnię, a mediator podnosi szansę', () => {
    const s = gra('zgoda');
    const { a, b } = s.relacje.find((r) => r.typ === 'klotnia')!;
    const przed = szansaZgody(s);
    const w = pogodz(s, a, b);
    expect('zgoda' in w).toBe(true);
    expect(relacjeZawodnika(s, a).some((r) => r.drugi === b)).toBe(!('zgoda' in w && w.zgoda));
    expect(zastosujAkcje(s, { typ: 'porozmawiaj', zawodnik: a }).blad).toContain('W tym tygodniu');
    s.trener.umiejetnosci.push('mediator');
    expect(szansaZgody(s)).toBeGreaterThan(przed);
  });
  it('odejście przyjaciela boli, a więzi znikają razem z zawodnikiem', () => {
    const s = gra('przyjaciele');
    const [a, b] = mojaKadra(s) as [ReturnType<typeof mojaKadra>[number], ReturnType<typeof mojaKadra>[number]];
    s.relacje = [{ a: a.id, b: b.id, typ: 'przyjazn' }];
    const morale = b.morale;
    usunZKadry(s, a);
    expect(b.morale).toBeLessThan(morale);
    expect(s.relacje).toHaveLength(0);
  });
});

describe('derby', () => {
  const derbowy = (s: ReturnType<typeof gra>, wynik: [number, number]): Mecz => ({ ...s.sezon.mecze[0]!, dom: s.klubGracza, gosc: s.derby.rywal, wynik });
  it('rywal gra w naszej lidze, a bilans i zadra liczą się od porażek', () => {
    const s = gra('derby');
    expect(klub(s, s.derby.rywal).poziom).toBe(mojKlub(s).poziom);
    const m = derbowy(s, [0, 1]);
    const [rep, morale] = [mojKlub(s).reputacja, mojaKadra(s)[0]!.morale];
    poDerbach(s, m, -1);
    poDerbach(s, m, -1);
    expect(s.derby.bilanse[s.derby.rywal]).toEqual([0, 0, 2]);
    expect(mojKlub(s).reputacja).toBeLessThan(rep);
    expect(mojaKadra(s)[0]!.morale).toBeLessThan(morale);
    expect(zadra(s, s.klubGracza, m)).toBe(1);
    expect(zadra(s, s.derby.rywal, m)).toBe(0);
    poDerbach(s, m, 1);
    expect(zadra(s, s.klubGracza, m)).toBe(0);
    expect(zadra(s, s.derby.rywal, m)).toBe(0.5);
  });
});

describe('puchar gminny', () => {
  it('16 różnych klubów, gracz w środku, gospodarzem zawsze niższa liga', () => {
    for (const poziom of [8, 5, 1] as const) {
      const s = gra(`puchar${poziom}`);
      if (poziom !== 8) zakonczNaMiejscu(s, 1);
      const p = s.puchar!;
      expect(new Set(p.mecze.flatMap((m) => [m.dom, m.gosc])).size).toBe(16);
      expect(p.mecze.some((m) => m.dom === s.klubGracza || m.gosc === s.klubGracza)).toBe(true);
      for (const m of p.mecze) expect(klub(s, m.dom).poziom - klub(s, m.gosc).poziom).toBe(1);
    }
  });
  it('po czterech rundach jest zwycięzca, a tabela, statystyki ligowe i żółte kartki się nie ruszają', () => {
    const s = przedPucharem('runda');
    const saldo = s.kluby.reduce((a, k) => a + k.saldo, 0);
    while (s.sezon.tydzien <= PUCHAR.tygodnie[3]) {
      s.zdarzenie = null; s.oferty = []; s.ekrany = [];
      expect(zastosujAkcje(s, { typ: 'automatycznySklad' }).blad).toBeNull();
      expect(rozegrajTydzien(s)).toBeNull();
    }
    expect([1, 2, 3, 4].map((r) => meczeRundy(s.puchar, r).length)).toEqual([8, 4, 2, 1]);
    expect(s.puchar!.zwyciezca).toBe(zwyciezca(s.puchar!.mecze.at(-1)!));
    for (const m of s.puchar!.mecze) expect(m.karne !== undefined).toBe(m.wynik![0] === m.wynik![1]);
    expect(s.sezon.mecze.every((m) => m.wynik === null)).toBe(true);
    expect(Object.values(s.zawodnicy).every((z) => z.stat.mecze === 0 && z.stat.gole === 0)).toBe(true);
    expect(s.kluby.reduce((a, k) => a + k.saldo, 0)).not.toBe(saldo);
    expect(niespojnosc(s)).toBeNull();
  });
  it('mecz oglądany kończy się tak samo jak liczony w tle, razem z karnymi', () => {
    let zKarnymi = 0;
    for (let i = 0; i < 40 && zKarnymi < 2; i++) {
      const s = przedPucharem(`karne${i}`);
      const p = przygotujMeczGracza(s)!;
      expect(p.mecz.puchar).toBe(true);
      const t = new Transmisja(p.stan, p.strona, 1);
      t.doKonca();
      expect(rozegrajTydzien(s, t.decyzje)).toBeNull();
      expect(s.raport!.wynik).toEqual(t.wynik);
      expect(s.raport!.karne ?? null).toEqual(t.karne);
      if (s.raport!.karne) zKarnymi++;
    }
    expect(zKarnymi).toBe(2);
  });
  it('seria kończy się, gdy wynik jest przesądzony', () => {
    expect(koniecSerii([3, 3], [3, 0])).toBe(true);
    expect(koniecSerii([3, 3], [2, 0])).toBe(false);
    expect(koniecSerii([5, 4], [3, 2])).toBe(false);
    expect(koniecSerii([5, 5], [3, 3])).toBe(false);
    expect(koniecSerii([6, 5], [4, 3])).toBe(false);
    expect(koniecSerii([6, 6], [4, 3])).toBe(true);
    for (let i = 0; i < 300; i++) {
      const m = mecz(i, [], true);
      if (!m.seria) { expect(m.druzyny[0].staty.gole).not.toBe(m.druzyny[1].staty.gole); continue; }
      expect(m.seria.gole[0]).not.toBe(m.seria.gole[1]);
      expect(Math.abs(m.seria.strzaly[0] - m.seria.strzaly[1])).toBeLessThanOrEqual(1);
      expect(krokMeczu(m)).toBeNull();
    }
  });
});

describe('juniorzy i trener', () => {
  it('akademia rośnie latem, junior przechodzi do kadry albo daje pieniądze', () => {
    const s = gra('akademia');
    expect(s.akademia).toHaveLength(JUNIORZY.naStart);
    const [a, b] = s.akademia as [typeof s.akademia[number], typeof s.akademia[number]];
    expect(zastosujAkcje(s, { typ: 'juniorDoKadry', junior: a.id }).blad).toBeNull();
    expect(s.zawodnicy[a.id]).toMatchObject({ klubId: s.klubGracza, wychowanek: true });
    const [saldo, cena] = [mojKlub(s).saldo, cenaJuniora(s, b)];
    expect(zastosujAkcje(s, { typ: 'sprzedajJuniora', junior: b.id }).blad).toBeNull();
    expect(mojKlub(s).saldo).toBe(saldo + cena);
    expect(niespojnosc(s)).toBeNull();
    zakonczNaMiejscu(s, 4);
    expect(s.akademia.length).toBeGreaterThanOrEqual(1 + JUNIORZY.min);
    expect(s.akademia.length).toBeLessThanOrEqual(JUNIORZY.miejsc);
    expect(s.akademia.every((z) => z.wiek < JUNIORZY.odchodziOd)).toBe(true);
  });
  it('opieka przyspiesza rozwój i ma limit', () => {
    const s = gra('opieka');
    const [a, b, c] = s.akademia.map((z) => z.id) as [number, number, number];
    const opieka = (junior: number, wlacz: boolean) => zastosujAkcje(s, { typ: 'opiekaNadJuniorem', junior, wlacz }).blad;
    expect([opieka(a, true), opieka(b, true)]).toEqual([null, null]);
    expect(opieka(c, true)).toContain('najwyżej');
    expect(opieka(a, false)).toBeNull();
    expect(opieka(c, true)).toBeNull();
    const wzrost = (pod: boolean) => {
      const x = gra('wzrost');
      x.podOpieka = pod ? x.akademia.slice(0, 2).map((z) => z.id) : [];
      const suma = () => x.akademia.slice(0, 2).reduce((q, z) => q + Object.values(z.cechy).reduce((m, n) => m + n, 0), 0);
      const przed = suma();
      for (let i = 0; i < 2; i++) { x.zdarzenie = null; x.oferty = []; rozegrajTydzien(x); }
      return suma() - przed;
    };
    expect(wzrost(true)).toBeGreaterThan(wzrost(false));
  });
  it('punkt nauki przychodzi po sezonie i kupuje jedną umiejętność', () => {
    const s = gra('nauka');
    expect(zastosujAkcje(s, { typ: 'nauczTrenera', umiejetnosc: 'oko' }).blad).toContain('Punkt');
    zakonczNaMiejscu(s, 5);
    expect(s.trener.punkty).toBe(1);
    expect(zastosujAkcje(s, { typ: 'nauczTrenera', umiejetnosc: 'krzykacz' }).blad).toBeNull();
    expect(s.trener).toEqual({ punkty: 0, umiejetnosci: ['krzykacz'] });
    s.sezon.tydzien = 3;
    s.zdarzenie = null;
    expect(meczGracza(s)).toBeDefined();
    const p = przygotujMeczGracza(s)!;
    expect(p.stan.druzyny[p.strona].okrzykow).toBe(OKRZYK.naMecz + 1);
  });
  it('losowe klikanie po nowościach nie psuje stanu gry', () => {
    const s = kariera({ seed: 'klikacz', gracz: losowy, losowo: true, sezony: 2, poTygodniu: (x) => expect(niespojnosc(x)).toBeNull() });
    expect(schematStanu.safeParse(JSON.parse(JSON.stringify(s))).error).toBeUndefined();
  });
});

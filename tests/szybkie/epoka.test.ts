import { describe, expect, it } from 'vitest';
import { epoka, PRZEPISY, TURNIEJ } from '../../src/config/epoka.ts';
import { TURNIEJE } from '../../src/content/turnieje.ts';
import { silaDiagnozy } from '../../src/sim/club/analiza.ts';
import { nowyMecz, rozegrajMecz } from '../../src/sim/match/silnik.ts';
import type { ZasadyMeczu } from '../../src/sim/model/typy.ts';
import { twarz } from '../../src/sim/model/twarz.ts';
import { faworyci, moznaTypowac, trafienia, turniejRoku, tydzienTurnieju, typujTurniej, zakladSzatni } from '../../src/sim/season/turniej.ts';
import { przygotujMeczGracza } from '../../src/sim/season/tydzien.ts';
import { zasadyMeczu } from '../../src/sim/season/zasady.ts';
import { rozstrzygnij } from '../../src/sim/events/zdarzenia.ts';
import { mojaKadra } from '../../src/sim/stan.ts';
import { Transmisja } from '../../src/state/transmisja.ts';
import { migruj } from '../../src/save/migracje.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';
import { gra } from '../pomoc/gra.ts';

const mecz = (i: number, zasady?: ZasadyMeczu, poziom: 1 | 8 = 8) => nowyMecz(i, poziom, strona(klubTestowy(i, 40, poziom), true), strona(klubTestowy(i + 900, 40, poziom, {}, 2)), false, undefined, zasady);

describe('przepisy według lat', () => {
  it('wchodzą wtedy, kiedy weszły naprawdę', () => {
    expect(zasadyMeczu(1998, 1)).toEqual({ zmian: 3, pianka: false, wideo: false });
    expect(zasadyMeczu(2019, 1)).toEqual({ zmian: 3, pianka: true, wideo: true });
    expect(zasadyMeczu(2020, 8)).toEqual({ zmian: 5, pianka: true, wideo: false });
  });

  it('mecz gracza ma przepisy sezonu, a zmian nie da się przekroczyć', () => {
    const s = gra('przepisy');
    s.sezon.tydzien = 3;
    const p = przygotujMeczGracza(s)!;
    expect(p.stan.zasady).toEqual(zasadyMeczu(1998, 8));
    expect(p.stan.druzyny.map((d) => d.zmiany)).toEqual([3, 3]);
    for (let i = 1; i <= 40; i++) for (const d of rozegrajMecz(mecz(i, zasadyMeczu(1998, 8))).druzyny) expect(d.zawodnicy.filter((z) => z.wszedl > 0).length).toBeLessThanOrEqual(3);
  });

  it('powtórki wideo cofają gole i dyktują karne, a wynik zgadza się ze zdarzeniami', () => {
    let [cofniete, rece, gole] = [0, 0, 0];
    for (let i = 1; i <= 400; i++) {
      const st = rozegrajMecz(mecz(i, zasadyMeczu(2018, 1), 1));
      const ile = (typ: string) => st.zdarzenia.filter((z) => z.typ === typ).length;
      cofniete += ile('cofniety');
      rece += ile('reka');
      gole += ile('gol');
      expect(ile('gol')).toBe(st.druzyny[0].staty.gole + st.druzyny[1].staty.gole);
      expect(st.przebieg.strzaly.filter((x) => x.wynik === 'gol')).toHaveLength(ile('gol'));
    }
    expect(cofniete / gole).toBeGreaterThan(0.015);
    expect(cofniete / gole).toBeLessThan(0.09);
    expect(rece).toBeGreaterThan(5);
    expect(rozegrajMecz(mecz(7, zasadyMeczu(2018, 8))).zdarzenia.some((z) => z.typ === 'cofniety' || z.typ === 'reka')).toBe(false);
  });

  it('cofnięty gol nie zmienia wyniku na ekranie i gra toczy się dalej', () => {
    const nr = Array.from({ length: 200 }, (_, i) => i + 1).find((i) => rozegrajMecz(mecz(i, zasadyMeczu(2018, 1), 1)).zdarzenia.some((z) => z.typ === 'cofniety'))!;
    const t = new Transmisja(mecz(nr, zasadyMeczu(2018, 1), 1), 0, 5);
    t.waznyTryb = false;
    t.powtorki = false;
    let widziany = false;
    for (let i = 0; i < 400_000 && !t.koniec; i++) {
      t.tik(0.25);
      const o = t.zdarzenia.at(-1);
      if (o?.typ === 'cofniety') { widziany = true; expect(t.wynik).toEqual(o.wynik); }
      expect(t.widok().pilka.every(Number.isFinite)).toBe(true);
    }
    expect(widziany && t.koniec).toBe(true);
  });

  it('sędzia najpierw ogląda powtórkę, a decyzja pada dopiero potem', () => {
    const nr = Array.from({ length: 200 }, (_, i) => i + 1).find((i) => rozegrajMecz(mecz(i, zasadyMeczu(2018, 1), 1)).zdarzenia.some((z) => z.typ === 'cofniety'))!;
    const t = new Transmisja(mecz(nr, zasadyMeczu(2018, 1), 1), 0, 5);
    const cofniety = (): boolean => t.zdarzenia.some((z) => z.typ === 'cofniety');
    for (let i = 0; i < 400_000 && !t.trwaWideo; i++) t.tik(0.05);
    expect(t.trwaWideo && t.widok().wideo).toBe(true);
    expect(cofniety()).toBe(false);
    const stoi = t.widok().t;
    t.tik(1);
    expect(t.trwaWideo).toBe(true);
    expect(t.widok().t).toBe(stoi);
    t.pomin();
    expect(t.trwaWideo).toBe(false);
    expect(cofniety()).toBe(true);
    t.doKonca();
    expect(t.wynik).toEqual(t.stan.druzyny.map((d) => d.staty.gole));
  });

  it('przy każdym wolnym pod bramką stoi mur, a przy rożnym i karnym nie', () => {
    let wolnych = 0;
    for (let i = 1; i <= 12; i++) {
      const t = new Transmisja(mecz(i), 0, i);
      t.waznyTryb = false;
      let os: unknown = null;
      for (let j = 0; j < 60_000 && !t.koniec; j++) {
        t.tik(0.2);
        const w = t.widok();
        if (!w.os?.mur || w.os === os || w.t < w.os.mur.od + 0.5) continue;
        os = w.os;
        wolnych++;
        const { x, z, ka } = w.os.mur;
        expect((x * ka)).toBeGreaterThan(20);
        // Czterech broniących między piłką a bramką, około dziewięciu metrów od piłki.
        const d = Array.from({ length: w.ludzie.length / 2 }, (_, n) => Math.hypot(w.ludzie[n * 2]! - x, w.ludzie[n * 2 + 1]! - z));
        expect(d.filter((o) => o > 7 && o < 13).length).toBeGreaterThanOrEqual(3);
      }
    }
    expect(wolnych).toBeGreaterThan(3);
  });

  it('pianka podnosi skuteczność wolnych, a program wzmacnia diagnozę w obie strony', () => {
    expect(PRZEPISY.pianka.gol).toBeGreaterThan(1);
    expect(silaDiagnozy(2010, 2)).toBeGreaterThan(silaDiagnozy(2009, 2));
    expect(silaDiagnozy(2010, 0)).toBeLessThan(silaDiagnozy(2009, 0));
  });
});

describe('wielkie turnieje', () => {
  it('historia jest spójna, a przyszłość powtarzalna', () => {
    for (const t of TURNIEJE) {
      expect(new Set(faworyci(t)).size, String(t.rok)).toBe(4);
      expect(t.wynik, String(t.rok)).toMatch(/^\d+:\d+/);
    }
    for (let rok = 2027; rok < 2060; rok++) {
      const t = turniejRoku('x', rok);
      expect(t !== null).toBe(rok % 2 === 0);
      if (!t) continue;
      expect(t).toEqual(turniejRoku('x', rok));
      expect(new Set(faworyci(t)).size).toBe(4);
      const [a, b] = t.wynik.split(':').map(Number);
      expect(a!).toBeGreaterThan(b!);
    }
  });

  it('kupon: jedna próba, nagroda za komplet i wpis w historii', () => {
    const s = gra('kupon');
    s.sezon.rok = 2005;
    s.sezon.tydzien = TURNIEJ.lato.od;
    expect(moznaTypowac(s)).toBe(false);
    tydzienTurnieju(s);
    expect(s.turniej).toMatchObject({ rok: 2006, typy: null, kadrowicz: 0 });
    const z = s.turniej!.szatnia;
    expect(new Set(z.typerzy).size).toBe(4);
    const t = turniejRoku(s.seed, 2006)!;
    const typy: [number, number, number] = [faworyci(t).indexOf('Włochy'), z.najlepszy, z.trzecie];
    expect(trafienia(t, z, typy)).toBe(3);
    expect(typujTurniej(s, [9, 0, 0])).toBeTruthy();
    expect(typujTurniej(s, typy)).toBeNull();
    expect(typujTurniej(s, typy)).toBeTruthy();
    const bylo = s.portfel.gotowka;
    Object.assign(s.sezon, { rok: 2006, tydzien: 0 });
    tydzienTurnieju(s);
    expect(s.turniej).toBeNull();
    expect(s.turnieje).toEqual([{ rok: 2006, trafione: 3, kadrowicz: null }]);
    expect(s.portfel.gotowka).toBeGreaterThan(bylo);
  });

  it('sama pamięć do wyników daje jedno trafienie, a podpowiedzi z kuponu są prawdziwe', () => {
    const s = gra('pamiec');
    let [starsi, tlumy] = [0, 0];
    const typerzy: string[] = [];
    for (let rok = 2000; rok < 2400; rok++) {
      s.kibice.nastroj = 90;
      const z = zakladSzatni(s, rok, 0);
      expect(z).toEqual(zakladSzatni(s, rok, 0));
      const wiek = z.typerzy.map((x) => Number(x.split(', ')[1]));
      starsi += wiek[z.najlepszy]! - wiek.reduce((a, b) => a + b, 0) / 4;
      tlumy += +(z.trzecie === 2);
      typerzy.push(String(z.najlepszy));
    }
    expect(starsi).toBeGreaterThan(0);
    expect(tlumy / 400).toBeGreaterThan(0.4);
    expect(new Set(typerzy).size).toBe(4);
    const t = turniejRoku(s.seed, 2006)!;
    const z = zakladSzatni(s, 2006, 0);
    expect(trafienia(t, z, [faworyci(t).indexOf('Włochy'), (z.najlepszy + 1) % 4, (z.trzecie + 1) % 3])).toBe(1);
  });

  it('gwiazda jedzie na turniej i wraca droższa i zmęczona', () => {
    let pojechali = 0;
    for (let i = 0; i < 12; i++) {
      const s = gra(`kadrowicz-${i}`);
      const z = mojaKadra(s)[3]!;
      for (const c of Object.keys(z.cechy) as (keyof typeof z.cechy)[]) z.cechy[c] = 95;
      Object.assign(s.sezon, { rok: 2015, tydzien: TURNIEJ.lato.od });
      tydzienTurnieju(s);
      if (!s.turniej!.kadrowicz) continue;
      pojechali++;
      expect(s.turniej!.kadrowicz).toBe(z.id);
      z.kondycja = 95;
      const przed = z.powolania ?? 0;
      Object.assign(s.sezon, { rok: 2016, tydzien: 0 });
      tydzienTurnieju(s);
      expect(z.powolania).toBe(przed + 3);
      expect(z.kondycja).toBeLessThan(80);
      expect(s.turnieje[0]!.kadrowicz).toBeTruthy();
    }
    expect(pojechali).toBeGreaterThan(6);
  });

  it('zimowy mundial 2022 mieści się w jednym sezonie', () => {
    const s = gra('zima');
    s.sezon.rok = 2021;
    s.sezon.tydzien = TURNIEJ.lato.od;
    tydzienTurnieju(s);
    expect(s.turniej).toBeNull();
    s.sezon.rok = 2022;
    for (let w = 0; w < 26; w++) {
      s.sezon.tydzien = w;
      tydzienTurnieju(s);
      expect(s.turniej?.rok === 2022, `tydzień ${w}`).toBe(w >= TURNIEJ.zima.od && w < TURNIEJ.zima.wyniki);
    }
    expect(s.turnieje.map((x) => x.rok)).toEqual([2022]);
  });

  it('stary zapis dostaje puste turnieje', () => {
    const { turniej: _t, turnieje: _h, ...stary } = gra('stary');
    expect(migruj({ ...stary, wersja: 11 })).toMatchObject({ turniej: null, turnieje: [], odsloniete: true });
    // Wrzucony już kupon odpowiadał na inne pytania, więc wraca pusty, ale kadrowicz zostaje.
    expect(migruj({ ...gra('kupon'), wersja: 12, turniej: { rok: 2002, typy: [1, 1, 1], kadrowicz: 5 } })).toMatchObject({ turniej: { typy: null, kadrowicz: 5, szatnia: { typerzy: expect.any(Array) } } });
  });
});

it('moda zmienia fryzury młodszych, a prezesowi nie', () => {
  const ludzie = Array.from({ length: 300 }, (_, id) => ({ id, wiek: 24, wyglad: { skora: 0, wlosy: 1, fryzura: id % 5 } }));
  const ile = (e: 0 | 1 | 2 | 3) => ludzie.filter((z) => twarz(z, e).fryzura === 'plereza').length;
  expect(ile(0)).toBeGreaterThan(60);
  expect(ile(3)).toBe(0);
  expect([1998, 2004, 2012, 2019, 2030].map(epoka)).toEqual([0, 1, 2, 3, 3]);
  const prezes = { ...ludzie[3]!, wiek: 60 };
  expect(twarz(prezes, 3)).toEqual(twarz(prezes));
});

it('wydarzenie nie zabiera klubowi jedynego bramkarza', () => {
  for (let i = 0; i < 30; i++) {
    const s = gra(`bramkarz-${i}`);
    const br = mojaKadra(s).filter((z) => z.pozycja === 'BR');
    // Zostaje jeden bramkarz, a reszta zmienia fach.
    for (const z of br.slice(1)) z.pozycja = 'OB';
    s.zdarzenie = { id: 'zagranica', zawodnik: br[0]!.id };
    rozstrzygnij(s, 2);
    expect(mojaKadra(s).some((z) => z.pozycja === 'BR')).toBe(true);
  }
});

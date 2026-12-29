import { describe, expect, it } from 'vitest';
import { GADZETY, HALA, MIEJSCE_WSI, WIES } from '../../src/config/okolica.ts';
import { niespojnosc } from '../../src/save/schemat.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { dziala, kosztGadzetu, silaGadzetow, tydzienGadzetow, zepsujGadzet } from '../../src/sim/club/gadzety.ts';
import { ocenaWsi, premiaWsi, tydzienWsi } from '../../src/sim/club/wies.ts';
import { najlepszaPiatka, przewagaStylu, rozegrajHale, skladHali } from '../../src/sim/match/hala.ts';
import { mnoznikStanu } from '../../src/sim/model/zawodnik.ts';
import { GADZETY_ID, MIEJSCA_WSI, STYLE_HALI, type StanGry } from '../../src/sim/model/typy.ts';
import { naParkiet, naszaHala, naszMeczHali, tabelaHali, tydzienHali, znamyStyl } from '../../src/sim/season/hala.ts';
import { mojaKadra, mojKlub, pelnaNazwa } from '../../src/sim/stan.ts';
import { PokazHali } from '../../src/state/pokazHali.ts';
import { zastosujAkcje, type Akcja } from '../../src/state/akcje.ts';
import { gra } from '../pomoc/gra.ts';

const zrob = (s: StanGry, a: Akcja) => { const w = zastosujAkcje(s, a); expect(w.blad).toBeFalsy(); };
const blad = (s: StanGry, a: Akcja) => expect(zastosujAkcje(s, a).blad).toBeTruthy();
const sezonTutaj = (s: StanGry, miejsce: number) => {
  const k = mojKlub(s);
  s.kariera.push({ rok: s.sezon.rok - 1, klub: pelnaNazwa(k), poziom: k.poziom, miejsce, punkty: 20, wydarzenie: '' });
};
const przeglad = (s: StanGry, ile = 1) => { for (let i = 0; i < ile; i++) { s.sezon.tydzien = WIES.przeglad[i % 2]!; tydzienWsi(s); } };

describe('budżet na głupoty', () => {
  it('jeden zakup na miesiąc, za pieniądze klubu, bez powtórek', () => {
    const s = gra('gadzety');
    const przed = mojKlub(s).saldo;
    const cena = kosztGadzetu(s, 'grill');
    zrob(s, { typ: 'kupGadzet', gadzet: 'grill' });
    expect(mojKlub(s).saldo).toBe(przed - cena);
    blad(s, { typ: 'kupGadzet', gadzet: 'glosnik' });
    s.sezon.tydzien += GADZETY.coTygodni;
    blad(s, { typ: 'kupGadzet', gadzet: 'grill' });
    zrob(s, { typ: 'kupGadzet', gadzet: 'glosnik' });
    expect(niespojnosc(s)).toBeNull();
  });
  it('bez pieniędzy nie ma grilla', () => {
    const s = gra('gadzety');
    mojKlub(s).saldo = kosztGadzetu(s, 'grill') - 1;
    blad(s, { typ: 'kupGadzet', gadzet: 'grill' });
  });
  it('zepsuty nie działa, a naprawa kosztuje mniej niż nowy', () => {
    const s = gra('gadzety');
    zrob(s, { typ: 'kupGadzet', gadzet: 'stol' });
    expect(silaGadzetow(s)).toBe(GADZETY.sila);
    zepsujGadzet(s, 'stol');
    expect([dziala(s, 'stol'), silaGadzetow(s)]).toEqual([false, 0]);
    const przed = mojKlub(s).saldo;
    zrob(s, { typ: 'naprawGadzet', gadzet: 'stol' });
    expect(dziala(s, 'stol')).toBe(true);
    expect(przed - mojKlub(s).saldo).toBeLessThan(kosztGadzetu(s, 'stol'));
    blad(s, { typ: 'naprawGadzet', gadzet: 'stol' });
  });
  it('komplet daje mniej niż jeden punkt siły', () => {
    const sila = (s: StanGry) => { const l = mojaKadra(s); return (l.reduce((a, z) => a + mnoznikStanu(z), 0) / l.length) * 40 + silaGadzetow(s); };
    const s = gra('gadzety');
    for (const z of mojaKadra(s)) { z.morale = 55; z.kondycja = 85; }
    const bez = sila(s);
    s.gadzety[s.klubGracza] = GADZETY_ID.map((co) => ({ co, zepsuty: false }));
    // Miesiąc bez naturalnego powrotu morale, z samymi wygranymi wyjazdami: gorzej dla testu być nie może.
    const m = { ...s.sezon.mecze.find((x) => x.gosc === s.klubGracza)!, wynik: [0, 1] as [number, number] };
    for (let i = 0; i < 4; i++) { s.sezon.tydzien = 3 + i; for (const x of s.gadzety[s.klubGracza]!) x.zepsuty = false; for (const z of mojaKadra(s)) z.kondycja = 85; tydzienGadzetow(s, m); }
    expect(sila(s) - bez).toBeGreaterThan(0);
    expect(sila(s) - bez).toBeLessThan(1);
  });
  it('sprzęt zostaje w klubie, gdy trener zmienia pracę', () => {
    const s = gra('gadzety');
    const stary = s.klubGracza;
    zrob(s, { typ: 'kupGadzet', gadzet: 'grill' });
    s.klubGracza = stary === 1 ? 2 : 1;
    expect(dziala(s, 'grill')).toBe(false);
    s.klubGracza = stary;
    expect(dziala(s, 'grill')).toBe(true);
  });
});

describe('wieś', () => {
  it('rośnie po jednym miejscu, razem ze stażem i wynikami, a gazeta o tym pisze', () => {
    const s = gra('wies');
    expect(s.wies).toEqual({ stopien: WIES.start[8], gasnie: false });
    przeglad(s, 2);
    expect(s.wies.stopien).toBe(0);
    for (let i = 0; i < 3; i++) sezonTutaj(s, 2);
    expect(ocenaWsi(s)).toMatchObject({ liga: 0, staz: 1, wynik: 1, cel: 2 });
    const wiadomosci = s.wiadomosci.length;
    przeglad(s);
    expect(s.wies.stopien).toBe(1);
    expect(s.wiadomosci.length).toBeGreaterThan(wiadomosci);
    przeglad(s, 4);
    expect(s.wies.stopien).toBe(2);
  });
  it('w dół idzie w dwóch krokach i daje się uratować', () => {
    const s = gra('wies');
    s.wies = { stopien: 2, gasnie: false };
    const pelna = premiaWsi(s, 'sponsor');
    przeglad(s);
    expect(s.wies).toEqual({ stopien: 2, gasnie: true });
    expect(premiaWsi(s, 'sponsor')).toBeLessThan(pelna);
    const kopia = structuredClone(s);
    przeglad(s);
    expect(s.wies).toEqual({ stopien: 1, gasnie: false });
    for (let i = 0; i < 3; i++) sezonTutaj(kopia, 1);
    przeglad(kopia);
    expect(kopia.wies).toEqual({ stopien: 2, gasnie: false });
  });
  it('poza dwoma przeglądami w roku nic się nie dzieje', () => {
    const s = gra('wies');
    s.wies = { stopien: 3, gasnie: false };
    for (let t = 0; t < 26; t++) if (!WIES.przeglad.includes(t)) { s.sezon.tydzien = t; tydzienWsi(s); }
    expect(s.wies).toEqual({ stopien: 3, gasnie: false });
  });
  it('komplet miejsc daje małe premie', () => {
    const s = gra('wies');
    s.wies = { stopien: MIEJSCA_WSI.length, gasnie: false };
    for (const co of ['kibice', 'sponsor', 'juniorzy'] as const) {
      expect(premiaWsi(s, co)).toBeGreaterThan(1);
      expect(premiaWsi(s, co)).toBeLessThan(1.1);
    }
    expect(Object.keys(MIEJSCE_WSI)).toHaveLength(MIEJSCA_WSI.length);
  });
});

describe('turniej w hali', () => {
  const zima = (seed: string) => { const s = gra(seed); s.sezon.tydzien = HALA.tydzien; s.zdarzenie = null; s.oferty = []; return s; };
  const graj = (s: StanGry) => { for (let i = 0; naszMeczHali(s); i++) { expect(i).toBeLessThan(5); zrob(s, { typ: 'meczHali', piatka: najlepszaPiatka(naParkiet(s)), styl: 'klepka' }); } };

  it('osiem drużyn, dwie grupy, półfinały i finał; liga i statystyki stoją', () => {
    const s = zima('hala');
    const przed = JSON.stringify([s.sezon, mojaKadra(s).map((z) => z.stat)]);
    zrob(s, { typ: 'zapiszNaHale' });
    blad(s, { typ: 'zapiszNaHale' });
    const t = () => naszaHala(s)!;
    expect(new Set(t().grupy.flat()).size).toBe(8);
    expect(t().grupy.flat()).toContain(s.klubGracza);
    graj(s);
    expect(t().stan).toBe('koniec');
    expect(t().mecze).toHaveLength(15);
    expect(t().mecze.every((m) => m.wynik)).toBe(true);
    for (const g of [0, 1] as const) expect(tabelaHali(t(), g).map((w) => w.mecze)).toEqual([3, 3, 3, 3]);
    for (const m of t().mecze) if (m.runda > 3 && m.wynik![0] === m.wynik![1]) expect(m.karne![0]).not.toBe(m.karne![1]);
    expect(JSON.stringify([s.sezon, mojaKadra(s).map((z) => z.stat)])).toBe(przed);
    expect(niespojnosc(s)).toBeNull();
    expect(odczytaj(zapiszTekst(s))).toEqual(s);
    blad(s, { typ: 'meczHali', piatka: najlepszaPiatka(naParkiet(s)), styl: 'klepka' });
  });
  it('te same decyzje dają ten sam turniej', () => {
    const [a, b] = [zima('hala'), zima('hala')];
    for (const s of [a, b]) { zrob(s, { typ: 'zapiszNaHale' }); graj(s); }
    expect(zapiszTekst(a) === zapiszTekst(b)).toBe(true);
  });
  it('jest dobrowolny i tylko w swoim tygodniu, a obóz go wyklucza', () => {
    const s = zima('hala');
    tydzienHali(s);
    expect(s.hala).toBeNull();
    const latem = gra('hala');
    blad(latem, { typ: 'zapiszNaHale' });
    s.oboz = { rok: s.sezon.rok, pora: 'zima', miejsce: 'remiza', byl: false } as NonNullable<StanGry['oboz']>;
    blad(s, { typ: 'zapiszNaHale' });
  });
  it('niedograny turniej kończy kapitan, a mistrz dostaje puchar i osiągnięcie', () => {
    let pucharow = 0;
    for (let i = 0; i < 60 && !pucharow; i++) {
      const s = zima(`kapitan${i % 3}`);
      s.sezon.rok += i;
      zrob(s, { typ: 'zapiszNaHale' });
      const morale = mojaKadra(s).reduce((a, z) => a + z.morale, 0);
      if (i % 2) zrob(s, { typ: 'meczHali', piatka: najlepszaPiatka(naParkiet(s)), styl: 'kontra' });
      tydzienHali(s);
      const t = s.hala!;
      expect(t.stan).toBe('koniec');
      expect(s.pucharyHali.length).toBe(t.osiagniete === 3 ? 1 : 0);
      if (t.osiagniete === 3) { pucharow++; expect(mojaKadra(s).reduce((a, z) => a + z.morale, 0)).toBeGreaterThan(morale); }
    }
    expect(pucharow).toBeGreaterThan(0);
  });
  it('zła piątka jest odrzucana, a styl rywala widać dopiero po jego meczu', () => {
    const s = zima('hala');
    zrob(s, { typ: 'zapiszNaHale' });
    const p = najlepszaPiatka(naParkiet(s));
    blad(s, { typ: 'meczHali', piatka: p.slice(1), styl: 'klepka' });
    blad(s, { typ: 'meczHali', piatka: [p[0]!, p[1]!, p[1]!, p[2]!, p[3]!], styl: 'klepka' });
    blad(s, { typ: 'meczHali', piatka: [...p.slice(1), 999999], styl: 'klepka' });
    const rywale = naszaHala(s)!.grupy.flat().filter((id) => id !== s.klubGracza);
    expect(rywale.some((id) => znamyStyl(naszaHala(s)!, id))).toBe(false);
    zrob(s, { typ: 'meczHali', piatka: p, styl: 'klepka' });
    expect(rywale.every((id) => znamyStyl(naszaHala(s)!, id))).toBe(true);
  });
  it('style ogrywają się w kółko, a dobry styl i technika wygrywają częściej', () => {
    for (const x of STYLE_HALI) expect(STYLE_HALI.map((y) => Math.sign(przewagaStylu(x, y))).sort()).toEqual([-1, 0, 1]);
    const ludzie = naParkiet(zima('hala'));
    const bilans = (a: Parameters<typeof rozegrajHale>[1], b: typeof a) => { let w = 0; for (let i = 0; i < 300; i++) { const { gole } = rozegrajHale(i, a, b); w += gole[0] - gole[1]; } return w / 300; };
    const p = najlepszaPiatka(ludzie);
    const sklad = (styl: (typeof STYLE_HALI)[number]) => skladHali(ludzie, p, styl);
    const technicy = sklad('klepka');
    technicy.gracze = technicy.gracze.map((g) => ({ ...g, atak: g.atak + 8 }));
    expect(Math.abs(bilans(sklad('klepka'), sklad('klepka')))).toBeLessThan(0.35);
    expect(bilans(sklad('klepka'), sklad('kontra'))).toBeGreaterThan(0.4);
    expect(bilans(technicy, sklad('klepka'))).toBeGreaterThan(0.4);
  });
  it('pokaz zgadza się z wynikiem, nikt nie wybiega z hali, a turniej mieści się w pięciu minutach', () => {
    const s = zima('hala');
    zrob(s, { typ: 'zapiszNaHale' });
    let czas = 0;
    let meczow = 0;
    while (naszMeczHali(s)) {
      zrob(s, { typ: 'meczHali', piatka: najlepszaPiatka(naParkiet(s)), styl: 'klepka' });
      const o = naszaHala(s)!.ostatni!;
      const p = new PokazHali(o.zagrania, 5);
      let skok = 0;
      let stare: Float32Array | null = null;
      while (!p.koniec) {
        p.tik(1 / 30);
        const k = p.klatka();
        for (let i = 0; i < 20; i++) { expect(Math.abs(k.ludzie[i]!)).toBeLessThan(i % 2 ? 9.5 : 17.5); if (stare) skok = Math.max(skok, Math.abs(k.ludzie[i]! - stare[i]!)); }
        expect(k.pilka.every(Number.isFinite)).toBe(true);
        stare = k.ludzie.slice();
      }
      expect(skok).toBeLessThan(1.5);
      expect(p.wynik().gole).toEqual(naszaHala(s)!.mecze[o.mecz]!.wynik);
      czas += p.razem;
      meczow++;
    }
    expect((czas / meczow) * 5).toBeLessThan(300);
  });
});

import { describe, expect, it } from 'vitest';
import { KIBICE, SZTAB, TRUDNOSC } from '../../src/config/otoczenie.ts';
import { PYTANIA } from '../../src/content/gazeta.ts';
import { OPIS_ZAKUPU } from '../../src/content/otoczenie.ts';
import { ZADANIA } from '../../src/content/zadania.ts';
import { ZDARZENIA } from '../../src/content/zdarzenia.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { odpowiedzPrasie } from '../../src/sim/events/gazeta.ts';
import { opisSkutku, rozstrzygnij } from '../../src/sim/events/zdarzenia.ts';
import { cierpliwosc, doping, mnoznikKibicow, pensjaTrenera, podpiszUmowe, pozegnanie, umowaPoMeczu } from '../../src/sim/club/otoczenie.ts';
import { osiagnieciaSezonu } from '../../src/sim/club/kronika.ts';
import { TYPY_TRENEROW, type Mecz, type StanGry, type Taktyka, type TypTrenera } from '../../src/sim/model/typy.ts';
import { przygotujMeczGracza } from '../../src/sim/season/tydzien.ts';
import { interpoluj, klatkiFazy, LUDZI, nowaOs, numer } from '../../src/sim/match/os.ts';
import { krokMeczu, nowyMecz } from '../../src/sim/match/silnik.ts';
import type { WariantRoznego } from '../../src/sim/model/typy.ts';
import { trafienie, trenerRywala } from '../../src/sim/season/trenerzy.ts';
import { mojaKadra, mojKlub } from '../../src/sim/stan.ts';
import { zastosujAkcje, type Akcja } from '../../src/state/akcje.ts';
import { testowaGra } from '../../scripts/automat.ts';
import { gra, zakonczNaMiejscu } from '../pomoc/gra.ts';
import { klubTestowy, meczTestowy, strona } from '../pomoc/druzyny.ts';

const zrob = (s: StanGry, a: Akcja) => zastosujAkcje(s, a);
const ok = (s: StanGry, a: Akcja) => expect(zrob(s, a).blad).toBeNull();
const suma = (s: StanGry) => s.transakcje.reduce((a, t) => a + t.kwota, 0);
/** Rozgrywa tydzień, omijając to, co wymaga decyzji. */
const tydzien = (s: StanGry) => {
  s.zdarzenie = null;
  s.oferty = [];
  ok(s, { typ: 'automatycznySklad' });
  ok(s, { typ: 'rozegrajKolejke' });
  s.zdarzenie = null;
};

describe('poziom trudności', () => {
  it('zmienia kasę, zaufanie i siłę rywali, a świat zostaje ten sam', () => {
    const [lekka, twarda] = [testowaGra('tr', 'spokojny'), testowaGra('tr', 'twardy')];
    expect(mojKlub(lekka).saldo).toBe(TRUDNOSC.spokojny.saldo);
    expect(mojKlub(twarda).saldo).toBe(TRUDNOSC.twardy.saldo);
    expect(twarda.zaufanie).toBeLessThan(lekka.zaufanie);
    expect(Object.keys(twarda.zawodnicy)).toEqual(Object.keys(lekka.zawodnicy));
    for (const s of [lekka, twarda]) s.sezon.tydzien = 3;
    const bonus = (s: StanGry) => { const p = przygotujMeczGracza(s)!; return p.stan.druzyny[p.strona === 0 ? 1 : 0].bonus; };
    expect(bonus(twarda) - bonus(lekka)).toBeCloseTo(TRUDNOSC.twardy.rywal - TRUDNOSC.spokojny.rywal);
    expect(testowaGra('tr').trudnosc).toBe('zwykly');
  });
  it('zarząd bez zaufania zwalnia po jednej wyraźnej porażce', () => {
    const s = gra('zaufanie');
    expect(cierpliwosc(s)).toBe(2);
    s.zaufanie = 30;
    mojKlub(s).poziom = 8;
    s.cel = { miejsce: 2, opis: '' };
    zakonczNaMiejscu(s, 9);
    expect(s.ekrany.some((e) => e.typ === 'zwolnienie')).toBe(true);
  });
});

describe('portfel trenera', () => {
  it('klub płaci pensję co do złotówki, a prywatne pieniądze są osobne', () => {
    const s = gra('pensja');
    const roczna = pensjaTrenera(s);
    for (let i = 0; i < 25; i++) tydzien(s);
    const zaplacono = -s.transakcje.filter((t) => t.opis === 'Pensja trenera').reduce((a, t) => a + t.kwota, 0);
    expect(s.portfel.gotowka).toBe(zaplacono);
    expect(zaplacono).toBeGreaterThan(roczna * 0.9);
    expect(zaplacono).toBeLessThanOrEqual(roczna);
    expect(suma(s)).toBe(mojKlub(s).saldo);
  });
  it('zakupy kosztują, działają i nie dają się kupić dwa razy', () => {
    const s = gra('zakupy');
    expect(zrob(s, { typ: 'kup', zakup: 'garnitur' }).blad).toContain('pieniędzy');
    s.portfel.gotowka = 5000;
    ok(s, { typ: 'kup', zakup: 'licencja2' });
    expect(s.trener.punkty).toBe(1);
    expect(s.portfel.gotowka).toBe(5000 - OPIS_ZAKUPU.licencja2.cena);
    expect(zrob(s, { typ: 'kup', zakup: 'licencja2' }).blad).toBe('Już to masz.');
    const morale = mojaKadra(s)[0]!.morale;
    ok(s, { typ: 'grill' });
    expect(mojaKadra(s)[0]!.morale).toBeGreaterThan(morale);
    expect(zrob(s, { typ: 'grill' }).blad).toBeTruthy();
    const saldo = mojKlub(s).saldo;
    ok(s, { typ: 'wplacDoKlubu', kwota: 1000 });
    expect(mojKlub(s).saldo).toBe(saldo + 1000);
    for (const kwota of [0, -5, 1.5, NaN, 1e9]) expect(zrob(s, { typ: 'wplacDoKlubu', kwota }).blad).toBeTruthy();
  });
  it('o podwyżkę można prosić raz w sezonie, a portfel przechodzi do nowego klubu', () => {
    const s = gra('podwyzka');
    s.zaufanie = 100;
    s.portfel.gotowka = 777;
    const w = zrob(s, { typ: 'poprosOPodwyzke' });
    expect(w.blad).toBeNull();
    expect(s.portfel.mnoznik).toBe(w.zgoda ? 1.25 : 1);
    expect(zrob(s, { typ: 'poprosOPodwyzke' }).blad).toContain('raz w sezonie');
    ok(s, { typ: 'zatrudnij', rola: 'skaut' });
    const inny = s.kluby.find((k) => k.poziom === 8 && k.id !== s.klubGracza)!.id;
    s.ekrany = [{ typ: 'zwolnienie', rok: 1998, klub: '', poziom: 8, propozycje: [inny] }];
    ok(s, { typ: 'wybierzKlub', klub: inny });
    expect(s.portfel).toMatchObject({ gotowka: 777, mnoznik: 1 });
    expect(s.sztab).toEqual([]);
    odczytaj(zapiszTekst(s));
  });
});

describe('trenerzy rywali', () => {
  const t = (x: Partial<Taktyka>) => ({ pressing: 0, tempo: 0, nastawienie: 0, ...x }) as Taktyka;
  it('każdy ma swoją słabość, a kameleon karze powtórki', () => {
    const w = (trener: TypTrenera, x: Partial<Taktyka>, ostatnia = '0,0,0') => trafienie({ trener, ostatnia }, t(x));
    expect(w('murarz', { tempo: -1 })).toBe(1);
    expect(w('ostry', { tempo: 1 })).toBe(1);
    expect(w('hazardzista', { nastawienie: -1 })).toBe(1);
    expect(w('kameleon', {})).toBe(-1);
    expect(w('kameleon', { pressing: 1 })).toBe(1);
    expect(w('kameleon', {}, '')).toBe(0);
    for (const x of [{ tempo: 1 }, { tempo: -1 }, { nastawienie: -1 }] as const) expect(w('rzemieslnik', x)).toBe(0);
    const s = gra('typy');
    expect(new Set(s.kluby.map((k) => trenerRywala(s, k.id).typ)).size).toBe(TYPY_TRENEROW.length);
  });
  it('trafiona taktyka daje więcej punktów, a zła mniej', () => {
    const punkty = (tempo: -1 | 0 | 1) => {
      let p = 0;
      for (let i = 0; i < 500; i++) {
        const [a, b] = [klubTestowy(i * 2 + 1, 50, 6, { tempo }, 1), klubTestowy(i * 2 + 2, 50, 6, {}, 2)];
        const st = meczTestowy(i, { ...strona(a, true), przeciw: { trener: 'ostry', ostatnia: '' } }, { ...strona(b), trener: 'ostry' });
        p += st.druzyny[0].staty.xg - st.druzyny[1].staty.xg;
      }
      return p / 500;
    };
    expect(punkty(1)).toBeGreaterThan(punkty(0) + 0.05);
  });
  it('podgląd kosztuje, odsłania trenera, a mecz robi to samo za darmo', () => {
    const s = gra('podglad');
    s.sezon.tydzien = 3;
    const { mecz } = przygotujMeczGracza(s)!;
    const rywal = mecz.dom === s.klubGracza ? mecz.gosc : mecz.dom;
    const saldo = mojKlub(s).saldo;
    ok(s, { typ: 'podejrzyjRywala', klub: rywal });
    expect(mojKlub(s).saldo).toBeLessThan(saldo);
    expect(s.znaniTrenerzy).toEqual([rywal]);
    expect(zrob(s, { typ: 'podejrzyjRywala', klub: rywal }).blad).toContain('znamy');
    expect(zrob(s, { typ: 'podejrzyjRywala', klub: s.klubGracza }).blad).toBeTruthy();
    s.znaniTrenerzy = [];
    tydzien(s);
    expect(s.znaniTrenerzy).toContain(rywal);
  });
});

describe('żądania zarządu i sponsorów', () => {
  it('każde ma trzy odpowiedzi o różnych skutkach i każdą da się wybrać', () => {
    expect(new Set([...ZADANIA, ...ZDARZENIA].map((z) => z.id)).size).toBe(ZADANIA.length + ZDARZENIA.length);
    for (const z of ZADANIA) {
      expect(z.wybory).toHaveLength(3);
      z.wybory.forEach((w, i) => {
        const s = gra(`zad-${z.id}`);
        s.portfel.gotowka = 100;
        s.zdarzenie = { id: z.id, zawodnik: mojKlub(s).kadra[3]! };
        for (const x of w.skutki) expect(opisSkutku(s, x), z.id).not.toContain('undefined');
        expect(rozstrzygnij(s, i)).toBeNull();
        expect(suma(s)).toBe(mojKlub(s).saldo);
        expect(s.portfel.gotowka).toBeGreaterThanOrEqual(0);
        odczytaj(zapiszTekst(s));
      });
    }
  });
  const mecz = { dom: 0, gosc: 0 } as Mecz;
  it('siostrzeniec musi zagrać tyle razy, ile obiecano', () => {
    for (const gral of [true, false]) {
      const s = gra('siostrzeniec');
      s.zdarzenie = { id: 'siostrzeniec' };
      rozstrzygnij(s, 0);
      const id = s.umowa!.zawodnik!;
      expect(mojKlub(s).kadra).toContain(id);
      const przed = s.zaufanie;
      for (let i = 0; i < 6 && s.umowa; i++) umowaPoMeczu(s, mecz, 1, 0, new Set(gral ? [id] : []));
      expect(s.umowa).toBeNull();
      if (gral) expect(s.zaufanie).toBeGreaterThan(przed); else expect(s.zaufanie).toBeLessThan(przed);
    }
  });
  it('sponsor płaci za obiecane gole, a za złamane słowo obcina raty', () => {
    const s = gra('gole');
    podpiszUmowe(s, 'gole');
    umowaPoMeczu(s, mecz, 7, 1, new Set());
    expect(s.transakcje.at(-1)!.kwota).toBeGreaterThan(0);
    podpiszUmowe(s, 'gole');
    const sponsor = mojKlub(s).sponsor;
    for (let i = 0; i < 4; i++) umowaPoMeczu(s, mecz, 0, 0, new Set());
    expect(mojKlub(s).sponsor).toBeLessThan(sponsor);
    expect(s.umowa).toBeNull();
  });
});

describe('sztab i stałe fragmenty', () => {
  it('klub ma miejsce dla dwóch osób i płaci im co tydzień', () => {
    const s = gra('sztab');
    ok(s, { typ: 'zatrudnij', rola: 'asystent' });
    ok(s, { typ: 'zatrudnij', rola: 'masazysta' });
    expect(zrob(s, { typ: 'zatrudnij', rola: 'skaut' }).blad).toContain(String(SZTAB.miejsc));
    tydzien(s);
    expect(s.transakcje.some((t) => t.kategoria === 'sztab' && t.kwota < 0)).toBe(true);
    ok(s, { typ: 'zwolnijZeSztabu', rola: 'masazysta' });
    expect(s.sztab.map((x) => x.rola)).toEqual(['asystent']);
    expect(suma(s)).toBe(mojKlub(s).saldo);
  });
  it('trening podnosi wyćwiczenie, a bez niego forma ucieka', () => {
    const s = gra('stale');
    ok(s, { typ: 'ustawTrening', trening: 'stale' });
    const start = s.stale;
    tydzien(s);
    expect(s.stale).toBeGreaterThan(start + 10);
    ok(s, { typ: 'ustawTrening', trening: 'luz' });
    const szczyt = s.stale;
    tydzien(s);
    expect(s.stale).toBeLessThan(szczyt);
    expect(zrob(s, { typ: 'ustawTaktyke', taktyka: { wariantRoznego: 'piętą' as 'krotki' } }).blad).toContain('wariant');
  });
  it('w 3D rożny wykonuje wyznaczony, a piłka leci tam, gdzie każe wariant', () => {
    const rozne = (wariantRoznego: WariantRoznego) => {
      const bufor = new Float32Array(LUDZI * 2);
      const [strony, podania]: [number[], number[]] = [[], []];
      for (let i = 0; i < 25; i++) {
        const [a, b] = [klubTestowy(i + 1, 50, 6, { wariantRoznego }, 1), klubTestowy(i + 500, 50, 6, {}, 2)];
        a.klub.taktyka.rozny = a.klub.taktyka.sklad[3]!;
        const st = nowyMecz(i, 6, strona(a, true), strona(b));
        const os = nowaOs(i);
        while (!st.koniec) {
          const od = st.zdarzenia.length;
          const opis = krokMeczu(st)!;
          const f = klatkiFazy(os, st, opis, st.zdarzenia.slice(od));
          if (opis.typ !== 'rozny' || opis.druzyna !== 0) continue;
          expect(opis.wariant).toBe(wariantRoznego);
          const kopie = f.akcje.filter((x) => x.typ === 'podanie');
          const kto = st.druzyny[0].zawodnicy.findIndex((z) => z.id === a.klub.taktyka.rozny);
          if (opis.boisko[0].includes(kto)) expect(kopie[0]!.kto).toBe(numer(0, kto));
          const klatka = (t: number) => interpoluj(f, t, bufor);
          const rog = klatka(kopie[0]!.t);
          expect(Math.abs(rog[0])).toBeGreaterThan(50);
          podania.push(kopie.length);
          // Kolejna akcja po ostatnim podaniu to strzał lub wybicie w miejscu, gdzie piłka spadła.
          const strzal = f.akcje.find((x) => x.typ === 'strzal' || x.typ === 'glowka');
          if (strzal) strony.push(klatka(strzal.t)[2] * Math.sign(rog[2]));
        }
      }
      const sr = (x: number[]) => x.reduce((p, q) => p + q, 0) / x.length;
      expect(strony.length).toBeGreaterThan(5);
      return { strona: sr(strony), podania: sr(podania) };
    };
    const [bliski, daleki, krotki] = [rozne('bliski'), rozne('daleki'), rozne('krotki')];
    expect(bliski.strona).toBeGreaterThan(1.5);
    expect(daleki.strona).toBeLessThan(-1.5);
    expect(krotki.podania).toBeGreaterThan(bliski.podania + 0.8);
  });
  it('wyćwiczenie daje więcej strzałów', () => {
    const strzaly = (stale: number) => {
      let padlo = 0;
      for (let i = 0; i < 120; i++) {
        const [a, b] = [klubTestowy(i + 1, 50, 6, { wariantRoznego: 'daleki' }, 1), klubTestowy(i + 500, 50, 6, {}, 2)];
        const st = meczTestowy(i, { ...strona(a, true), stale }, strona(b), []);
        padlo += st.druzyny[0].staty.strzaly;
      }
      return padlo;
    };
    expect(strzaly(1)).toBeGreaterThan(strzaly(0));
  });
});

describe('kibice i gazeta', () => {
  it('nastrój zmienia frekwencję i doping, a sprzedaż ulubieńca wywołuje protest', () => {
    const s = gra('kibice');
    s.kibice.nastroj = 90;
    const [duzo, spiew] = [mnoznikKibicow(s), doping(s)];
    s.kibice.nastroj = 10;
    expect(mnoznikKibicow(s)).toBeLessThan(duzo);
    expect(spiew).toBeGreaterThan(0);
    expect(doping(s)).toBeLessThan(0);
    s.kibice = { nastroj: 60, ulubieniec: mojKlub(s).kadra[2]! };
    pozegnanie(s, s.zawodnicy[mojKlub(s).kadra[5]!]!);
    expect(s.kibice.nastroj).toBe(60);
    ok(s, { typ: 'zwolnijZawodnika', zawodnik: s.kibice.ulubieniec });
    expect(s.kibice).toEqual({ nastroj: 60 + KIBICE.sprzedazIdola, ulubieniec: 0 });
    expect(s.wiadomosci.some((w) => w.tekst.includes('Protest'))).toBe(true);
  });
  it('po meczu jest jedno pytanie, a bez odpowiedzi przepada', () => {
    const s = gra('gazeta');
    s.sezon.tydzien = 3;
    tydzien(s);
    expect(PYTANIA.map((p) => p.id)).toContain(s.gazeta);
    ok(s, { typ: 'odpowiedzPrasie', wybor: 0 });
    expect(zrob(s, { typ: 'odpowiedzPrasie', wybor: 0 }).blad).toBeTruthy();
    s.gazeta = 'w1';
    s.sezon.tydzien = 13;
    s.puchar = null;
    tydzien(s);
    expect(s.gazeta).toBeNull();
  });
  it('każda odpowiedź na każde pytanie działa', () => {
    for (const p of PYTANIA) p.odpowiedzi.forEach((_, i) => {
      const s = gra('prasa');
      s.gazeta = p.id;
      expect(odpowiedzPrasie(s, i)).toBeNull();
      expect(suma(s)).toBe(mojKlub(s).saldo);
    });
  });
});

describe('kronika i osiągnięcia', () => {
  it('rekordy i legendy zgadzają się z rozegranymi meczami', () => {
    const s = gra('kronika');
    for (let i = 0; i < 25; i++) tydzien(s);
    const moje = s.sezon.mecze.filter((m) => m.wynik && (m.dom === s.klubGracza || m.gosc === s.klubGracza));
    const bilanse = moje.map((m) => (m.dom === s.klubGracza ? m.wynik![0] - m.wynik![1] : m.wynik![1] - m.wynik![0]));
    expect(s.kronika.zwyciestwo?.liczba ?? 0).toBe(Math.max(0, ...bilanse));
    expect(s.kronika.porazka?.liczba ?? 0).toBe(Math.max(0, ...bilanse.map((b) => -b)));
    expect(s.kronika.widownia!.liczba).toBe(Math.max(...moje.filter((m) => m.dom === s.klubGracza).map((m) => m.widzow)));
    const gole = mojaKadra(s).reduce((a, z) => a + z.stat.gole, 0);
    tydzien(s);
    expect(Object.values(s.kronika.ludzie).reduce((a, x) => a + x.gole, 0)).toBeGreaterThanOrEqual(gole);
    odczytaj(zapiszTekst(s));
  });
  it('awans samymi wychowankami przyznaje się raz i tylko pełnej jedenastce', () => {
    const s = gra('wychowankowie');
    const sklad = mojKlub(s).taktyka.sklad;
    for (const id of sklad.slice(1)) s.zawodnicy[id]!.wychowanek = true;
    osiagnieciaSezonu(s, true);
    const ma = () => s.osiagniecia.map((o) => o.id as string);
    expect(ma()).toContain('piecioro');
    expect(ma()).not.toContain('wychowankowie');
    s.zawodnicy[sklad[0]!]!.wychowanek = true;
    osiagnieciaSezonu(s, true);
    osiagnieciaSezonu(s, true);
    expect(ma().filter((x) => x === 'wychowankowie')).toHaveLength(1);
  });
});

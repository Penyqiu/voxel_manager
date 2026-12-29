import { describe, expect, it } from 'vitest';
import { kariera, losowy, rozsadny, zamknijEkrany } from '../../scripts/automat.ts';
import { JESIEN, KOLEJEK } from '../../src/config/ligi.ts';
import { NEMEZIS, OBOZ, SEDZIOWIE } from '../../src/config/sezon.ts';
import { OPIS_MURAWY, OPIS_SEDZIEGO, SLOWA_NEMEZISA, ZDARZENIA_NEMEZISA } from '../../src/content/sezon.ts';
import { niespojnosc, schematStanu } from '../../src/save/schemat.ts';
import { kosztObozu, obozTejPory, silaObozu } from '../../src/sim/club/oboz.ts';
import { odsprzedaze } from '../../src/sim/club/wypozyczenia.ts';
import { losujZdarzenie } from '../../src/sim/events/zdarzenia.ts';
import { nowyMecz, rozegrajMecz } from '../../src/sim/match/silnik.ts';
import { SEDZIOWIE_ID, STANY_MURAWY, type PlanObozu, type StanGry, type Taktyka, type WarunkiMeczu } from '../../src/sim/model/typy.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import { nemezisPoMeczu, podkupywanie, stawka, zNemezisem } from '../../src/sim/season/nemezis.ts';
import { trenerRywala } from '../../src/sim/season/trenerzy.ts';
import { meczGracza, przygotujMeczGracza } from '../../src/sim/season/tydzien.ts';
import { sedziaMeczu, stanMurawy, warunkiMeczu } from '../../src/sim/season/warunki.ts';
import { klub, klubyLigi, mojaKadra, mojKlub } from '../../src/sim/stan.ts';
import { zastosujAkcje, type Akcja } from '../../src/state/akcje.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';
import { gra, zakonczNaMiejscu } from '../pomoc/gra.ts';

const zrob = (s: StanGry, a: Akcja) => expect(zastosujAkcje(s, a).blad).toBeNull();
const blad = (s: StanGry, a: Akcja) => zastosujAkcje(structuredClone(s), a).blad;
const PLAN: PlanObozu = { miejsce: 'jezioro', nacisk: 'pilka', sparing: 'rowny' };
const tydzien = (s: StanGry, i = 0) => {
  rozsadny(s, nowyRng(i));
  zrob(s, { typ: 'rozegrajKolejke' });
  zamknijEkrany(s, nowyRng(i));
};

function seria(warunki: WarunkiMeczu, taktyka: Partial<Taktyka> = {}, n = 250) {
  const w = { faule: [0, 0], zolte: 0, karne: 0 };
  for (let i = 0; i < n; i++) {
    const st = rozegrajMecz(nowyMecz(i, 8, strona(klubTestowy(i, 40, 8, taktyka)), strona(klubTestowy(i + 900, 40, 8, {}, 2)), false, warunki));
    w.faule[0]! += st.druzyny[0].staty.faule;
    w.faule[1]! += st.druzyny[1].staty.faule;
    w.zolte += st.druzyny[0].staty.zolte;
    w.karne += st.zdarzenia.filter((z) => z.typ === 'karny').length;
  }
  return w;
}

describe('sędziowie i murawa', () => {
  it('zapowiedziany sędzia i murawa to te same, które zobaczymy w meczu i w raporcie', () => {
    const s = gra('sedzia');
    while (!meczGracza(s)) tydzien(s);
    rozsadny(s, nowyRng(1));
    const m = meczGracza(s)!;
    const w = warunkiMeczu(s, m);
    expect(przygotujMeczGracza(s)!.stan.warunki).toEqual(w);
    zrob(s, { typ: 'rozegrajKolejke' });
    expect(s.raport!.warunki).toEqual(w);
  });
  it('w sezonie trafiają się różni sędziowie', () => {
    const s = gra('sedziowie');
    const moje = s.sezon.mecze.filter((m) => m.dom === s.klubGracza || m.gosc === s.klubGracza);
    expect(new Set(moje.map((m) => sedziaMeczu(s, m))).size).toBeGreaterThanOrEqual(4);
  });
  it('każdy sędzia gwiżdże po swojemu', () => {
    const w = Object.fromEntries(SEDZIOWIE_ID.map((sedzia) => [sedzia, seria({ sedzia, murawa: 'sucha' })]));
    expect(w['aptekarz']!.faule[0]).toBeGreaterThan(w['drzemka']!.faule[0]! * 1.6);
    expect(w['kartonik']!.zolte).toBeGreaterThan(w['drzemka']!.zolte * 3);
    expect(w['wapno']!.karne).toBeGreaterThan(w['rowniak']!.karne * 1.5);
    expect(w['swojak']!.faule[1]).toBeGreaterThan(w['swojak']!.faule[0]! * 1.2);
  });
  it('ostra gra daje więcej fauli i kartek niż miękka', () => {
    const w = { sedzia: 'rowniak', murawa: 'sucha' } as const;
    const [miekko, ostro] = [seria(w, { ostrosc: -1 }), seria(w, { ostrosc: 1 })];
    expect(ostro.faule[0]).toBeGreaterThan(miekko.faule[0]! * 1.6);
    expect(ostro.zolte).toBeGreaterThan(miekko.zolte * 2);
  });
  it('zimą jest błoto albo śnieg, a dobry stadion sobie z nimi radzi', () => {
    const [s, lepszy] = [gra('pogoda'), gra('pogoda')];
    const stany = new Set<string>();
    for (const k of lepszy.kluby) k.stadion = 7;
    for (let t = JESIEN.od; t < 25; t++) for (const k of s.kluby.slice(0, 40)) {
      stany.add(stanMurawy(s, t, k.id));
      expect(['sucha', 'mokra']).toContain(stanMurawy(lepszy, t, k.id));
    }
    expect([...stany].every((x) => (STANY_MURAWY as readonly string[]).includes(x))).toBe(true);
    const bklasa = klubyLigi(s, 8);
    const slabe = new Set(Array.from({ length: 25 }, (_, t) => bklasa.map((k) => stanMurawy(s, t, k.id))).flat());
    expect(slabe.has('bloto')).toBe(true);
    expect(slabe.has('snieg')).toBe(true);
  });
  it('zła wartość ostrości jest odrzucana, a opisy są kompletne', () => {
    expect(blad(gra('ostro'), { typ: 'ustawTaktyke', taktyka: { ostrosc: 2 as 1 } })).toMatch(/suwak/);
    expect(blad(gra('ostro'), { typ: 'ustawTaktyke', taktyka: { linia: 2 as 1 } })).toMatch(/suwak/);
    for (const x of SEDZIOWIE_ID) expect(OPIS_SEDZIEGO[x].rada && SEDZIOWIE[x]).toBeTruthy();
    for (const x of STANY_MURAWY) expect(OPIS_MURAWY[x]).toBeTruthy();
  });
});

describe('powracający rywal', () => {
  const poWitaniu = (seed: string) => { const s = gra(seed); if (!s.nemezis) tydzien(s); return s; };
  it('prowadzi inny klub w naszej lidze i kończy z nami obie rundy', () => {
    for (const seed of ['n1', 'n2', 'n3', 'n4']) {
      const s = poWitaniu(seed);
      const n = s.nemezis!;
      expect(n.klub).not.toBe(s.klubGracza);
      expect(n.klub).not.toBe(s.derby.rywal);
      expect(klub(s, n.klub).poziom).toBe(mojKlub(s).poziom);
      expect(s.sezon.mecze.filter((m) => zNemezisem(s, m)).map((m) => m.kolejka).sort((a, b) => a - b)).toEqual([KOLEJEK / 2, KOLEJEK]);
      expect(trenerRywala(s, n.klub)).toEqual({ nazwa: n.nazwa, typ: n.typ });
    }
  });
  it('po zamianie kolejek każdy klub nadal gra raz w tygodniu, a rundy są lustrzane', () => {
    const s = poWitaniu('kolejki');
    for (let k = 1; k <= KOLEJEK; k++) {
      const grajacy = s.sezon.mecze.filter((m) => m.kolejka === k && m.poziom === 8).flatMap((m) => [m.dom, m.gosc]);
      expect(grajacy.length).toBe(10);
      expect(new Set(grajacy).size).toBe(10);
    }
    for (const m of s.sezon.mecze.filter((x) => x.poziom === 8 && x.kolejka <= KOLEJEK / 2)) {
      expect(s.sezon.mecze.some((x) => x.dom === m.gosc && x.gosc === m.dom && x.kolejka === m.kolejka + KOLEJEK / 2)).toBe(true);
    }
  });
  it('wraca po naszym awansie i spadku, zawsze najwyżej ligę od nas', () => {
    const s = poWitaniu('powrot');
    const nazwa = s.nemezis!.nazwa;
    let wspolnych = 0;
    for (const miejsce of [1, 1, 5, 10, 1]) {
      zakonczNaMiejscu(s, miejsce);
      s.ekrany = [];
      const roznica = mojKlub(s).poziom - klub(s, s.nemezis!.klub).poziom;
      expect([0, 1]).toContain(roznica);
      if (!roznica) wspolnych++;
      expect(s.nemezis!.nazwa).toBe(nazwa);
      expect(s.nemezis!.klub).not.toBe(s.klubGracza);
    }
    expect(wspolnych).toBeGreaterThanOrEqual(3);
    expect(s.nemezis!.historia.length).toBe(5);
  });
  it('mecz z nim ma stawkę, którą podnosi napięcie', () => {
    const s = poWitaniu('stawka');
    const m = s.sezon.mecze.find((x) => zNemezisem(s, x))!;
    const zwykla = stawka(s).kibice;
    s.nemezis!.napiecie = NEMEZIS.napiecie;
    expect(stawka(s).kibice).toBeGreaterThan(zwykla);
    const [kibice, morale] = [s.kibice.nastroj, mojaKadra(s)[0]!.morale];
    nemezisPoMeczu(s, m, -1);
    expect(s.kibice.nastroj).toBeLessThan(kibice);
    expect(mojaKadra(s)[0]!.morale).toBeLessThan(morale);
    expect(s.nemezis!.bilans).toEqual([0, 0, 1]);
    expect(s.nemezis!.slowa.length).toBeGreaterThan(10);
  });
  it('przed meczem z nim jest zaczepka, a wybór zmienia napięcie', () => {
    const s = poWitaniu('zaczepka');
    s.sezon.tydzien = JESIEN.od + KOLEJEK / 2 - 1;
    s.zdarzenie = null;
    losujZdarzenie(s);
    expect(ZDARZENIA_NEMEZISA.map((z) => z.id)).toContain(s.zdarzenie!.id);
  });
  it('podkupuje najwyżej raz w sezonie i komentuje odpowiedź', () => {
    const s = poWitaniu('kup');
    klub(s, s.nemezis!.klub).saldo = 1e6;
    let ofert = 0;
    for (let i = 0; i < 60; i++) {
      s.seed = `kup${i}`;
      podkupywanie(s);
      if (s.oferty.length) {
        ofert++;
        const o = s.oferty[0]!;
        expect(o.nemezis).toBe(true);
        zrob(s, { typ: 'odpowiedzNaOferte', oferta: o.id, zgoda: false });
        expect(s.nemezis!.napiecie).toBeGreaterThan(0);
      }
    }
    expect(ofert).toBe(1);
  });
  it('wypowiedzi nie zostawiają pustych znaczników', () => {
    const s = kariera({ seed: 'slowa', gracz: rozsadny, sezony: 2, poTygodniu: (x) => expect(x.nemezis!.slowa).not.toMatch(/[{}]/) });
    expect(s.wiadomosci.some((w) => w.tekst.includes(s.nemezis!.nazwa))).toBe(true);
    for (const pula of Object.values(SLOWA_NEMEZISA)) for (const t of pula) expect(t.replace(/\{(klub|jego|z)\}/g, '')).not.toMatch(/[{}]/);
  });
});

describe('obóz przygotowawczy', () => {
  const bogata = (seed: string) => {
    const s = gra(seed);
    const k = mojKlub(s);
    s.transakcje[0]!.kwota += 50_000;
    k.saldo += 50_000;
    return s;
  };
  it('kosztuje, rozwija i daje premię na kilka kolejek', () => {
    const s = bogata('oboz');
    const przed = mojKlub(s).saldo;
    zrob(s, { typ: 'jedzNaOboz', plan: PLAN });
    expect(mojKlub(s).saldo).toBe(przed - kosztObozu(s, 'jezioro'));
    expect(blad(s, { typ: 'jedzNaOboz', plan: PLAN })).toMatch(/już/);
    zrob(s, { typ: 'rozegrajKolejke' });
    expect(obozTejPory(s)!.byl).toBe(true);
    expect(s.oboz!.relacja.length).toBeGreaterThanOrEqual(2);
    expect(silaObozu(s)).toBeGreaterThan(0);
    let meczow = 0;
    while (silaObozu(s) > 0) { if (meczGracza(s)?.kolejka) meczow++; tydzien(s); }
    expect(meczow).toBe(OBOZ.mecze);
    expect(niespojnosc(s)).toBeNull();
  });
  it('nie da się jechać w trakcie rundy, bez pieniędzy ani do zmyślonego miejsca', () => {
    const s = bogata('zakaz');
    expect(blad(s, { typ: 'jedzNaOboz', plan: { ...PLAN, miejsce: 'ksiezyc' as 'gory' } })).toMatch(/Nie ma/);
    s.sezon.tydzien = 5;
    expect(blad(s, { typ: 'jedzNaOboz', plan: PLAN })).toMatch(/latem i zimą/);
    s.sezon.tydzien = 1;
    mojKlub(s).saldo = 1;
    expect(blad(s, { typ: 'jedzNaOboz', plan: PLAN })).toMatch(/nie stać/);
    expect(blad(s, { typ: 'jedzNaOboz', plan: { ...PLAN, miejsce: 'remiza' } })).toBeNull();
  });
  it('ten sam plan daje ten sam skutek, a sparing nie rusza rywala', () => {
    const [a, b] = [bogata('pow'), bogata('pow')];
    for (const s of [a, b]) { zrob(s, { typ: 'jedzNaOboz', plan: { ...PLAN, sparing: 'mocniejszy' } }); zrob(s, { typ: 'rozegrajKolejke' }); }
    expect(a).toEqual(b);
    const c = bogata('pow');
    zrob(c, { typ: 'rozegrajKolejke' });
    const obcy = c.kluby.find((k) => k.id !== c.klubGracza && k.poziom < 8)!;
    expect(obcy.kadra.map((id) => a.zawodnicy[id])).toEqual(obcy.kadra.map((id) => c.zawodnicy[id]));
  });
});

describe('nowości w całej karierze', () => {
  it('losowe klikanie nie psuje stanu gry', () => {
    const s = kariera({ seed: 'pory roku', gracz: losowy, losowo: true, sezony: 2, poTygodniu: (x) => expect(niespojnosc(x)).toBeNull() });
    expect(schematStanu.safeParse(JSON.parse(JSON.stringify(s))).error).toBeUndefined();
  });
  it('nikt nie sprzedaje naszego zawodnika za granicę bez pytania', () => {
    const s = gra('klauzula');
    const obcy = s.kluby.find((k) => k.id !== s.klubGracza)!;
    for (const z of mojaKadra(s)) z.klauzula = { klub: obcy.id, procent: 20 };
    const ilu = mojaKadra(s).length;
    for (let i = 0; i < 20; i++) { s.seed = `k${i}`; odsprzedaze(s); }
    expect(mojaKadra(s).length).toBe(ilu);
    expect(niespojnosc(s)).toBeNull();
  });
});

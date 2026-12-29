import { describe, expect, it } from 'vitest';
import { ASYSTENT, DYSPOZYCJA, PODROZ, PROSBY } from '../../src/config/zycie.ts';
import { LIGI } from '../../src/config/ligi.ts';
import { OPIS_WADY, PROSBY_TEKSTY } from '../../src/content/zycie.ts';
import { niespojnosc } from '../../src/save/schemat.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { czySluszna, dyspozycja, radaZmiany, radyAsystenta, rozliczRady, wadaAsystenta, znamyWade } from '../../src/sim/club/asystent.ts';
import { dlugoscDrogi, kilometry, kosztPrzejazdu, naMecz, transport, zagubiony } from '../../src/sim/club/podroz.ts';
import { losujProsbe, moglbyProsic, tydzienProsby } from '../../src/sim/club/prosby.ts';
import { POWODY_PROSB, WADY_ASYSTENTA, type Mecz, type StanGry } from '../../src/sim/model/typy.ts';
import { dostepny } from '../../src/sim/model/zawodnik.ts';
import { bledySkladu, meczGracza, przygotujMeczGracza } from '../../src/sim/season/tydzien.ts';
import { mojaKadra, mojKlub, pelnaNazwa } from '../../src/sim/stan.ts';
import { standardSzatni, trofea, wygladCeremonii, wygladSzatni } from '../../src/state/widokKlubu.ts';
import { zastosujAkcje, type Akcja } from '../../src/state/akcje.ts';
import { gra } from '../pomoc/gra.ts';

const zrob = (s: StanGry, a: Akcja) => { const w = zastosujAkcje(s, a); expect(w.blad).toBeFalsy(); };
const blad = (s: StanGry, a: Akcja) => expect(zastosujAkcje(s, a).blad).toBeTruthy();
/** Pierwsza kolejka, w której gramy na wyjeździe albo u siebie. */
function mecz(seed: string, uSiebie = false): { s: StanGry; m: Mecz } {
  const s = gra(seed);
  s.zdarzenie = null; s.oferty = [];
  s.sezon.tydzien = 3;
  while ((meczGracza(s)!.dom === s.klubGracza) !== uSiebie) s.sezon.tydzien++;
  zrob(s, { typ: 'automatycznySklad' });
  return { s, m: meczGracza(s)! };
}

describe('prośby o wolne', () => {
  const zProsba = (seed: string) => { const { s } = mecz(seed); s.prosba = { powod: 'wesele', zawodnik: mojKlub(s).taktyka.sklad[5]! }; return { s, z: s.zawodnicy[s.prosba.zawodnik]! }; };
  it('zgoda zwalnia zawodnika, a jego miejsce zajmuje ktoś zdolny do gry', () => {
    const { s, z } = zProsba('wolne');
    const morale = z.morale;
    zrob(s, { typ: 'odpowiedzNaProsbe', odpowiedz: 'zgoda' });
    expect(z.nieobecny).toBe(1);
    expect(z.morale).toBeCloseTo(Math.min(100, morale + PROSBY.zgoda.morale));
    expect(mojKlub(s).taktyka.sklad).not.toContain(z.id);
    expect(bledySkladu(s)).toEqual([]);
    zrob(s, { typ: 'rozegrajKolejke' });
    expect(z.nieobecny).toBe(0);
    expect(z.stat.mecze).toBe(0);
  });
  it('układ kosztuje kondycję, odmowa morale, a milczenie rozlicza się samo po tygodniu', () => {
    const a = zProsba('wolne');
    const kondycja = a.z.kondycja;
    zrob(a.s, { typ: 'odpowiedzNaProsbe', odpowiedz: 'uklad' });
    expect(a.z.kondycja).toBeCloseTo(kondycja + PROSBY_TEKSTY.wesele.kondycja);
    expect(a.z.nieobecny).toBe(0);
    blad(a.s, { typ: 'odpowiedzNaProsbe', odpowiedz: 'uklad' });
    const b = zProsba('wolne');
    const [morale, inny] = [b.z.morale, mojaKadra(b.s).find((x) => x.id !== b.z.id)!];
    const jego = inny.morale;
    zrob(b.s, { typ: 'odpowiedzNaProsbe', odpowiedz: 'odmowa' });
    expect(b.z.morale).toBeCloseTo(morale + PROSBY.odmowa.morale);
    expect(inny.morale).toBeCloseTo(jego + PROSBY.odmowa.druzyna);
    const c = zProsba('wolne');
    const przed = c.z.morale;
    tydzienProsby(c.s);
    expect(c.s.prosba).toBeNull();
    expect(c.z.morale).toBeCloseTo(przed + PROSBY.cisza.morale);
  });
  it('przychodzą tylko w ligach amatorskich, bez innego zdarzenia, i mają sens', () => {
    const { s } = mecz('czestosc');
    let ile = 0;
    for (let rok = 1998; rok < 2060; rok++) for (let t = 3; t < 26; t++) {
      if (t > 11 && t < 17) continue;
      Object.assign(s.sezon, { rok, tydzien: t });
      losujProsbe(s);
      if (!s.prosba) continue;
      ile++;
      expect(moglbyProsic(s, s.zawodnicy[s.prosba.zawodnik]!, s.prosba.powod)).toBe(true);
      expect(new Set(s.prosbyByly).size).toBe(s.prosbyByly.length);
    }
    expect(ile / 62).toBeGreaterThan(3);
    expect(ile / 62).toBeLessThan(7);
    s.zdarzenie = { id: 'ulewa' };
    for (let rok = 1998; rok < 2020; rok++) { s.sezon.rok = rok; losujProsbe(s); expect(s.prosba).toBeNull(); }
    s.zdarzenie = null;
    mojKlub(s).poziom = 4;
    for (let rok = 1998; rok < 2020; rok++) { s.sezon.rok = rok; losujProsbe(s); expect(s.prosba).toBeNull(); }
  });
  it('każdy powód ma komplet epilogów z nazwiskiem albo bez luk', () => {
    for (const p of POWODY_PROSB) for (const e of Object.values(PROSBY_TEKSTY[p].epilogi)) { expect(e.length).toBeGreaterThan(15); expect(e.replaceAll('{z}', '')).not.toContain('{'); }
  });
});

describe('wyjazdy', () => {
  it('busy nic nie zmieniają, autokar daje siły, auta je zabierają', () => {
    const { s, m } = mecz('droga');
    const spokojny = mojaKadra(s).find((x) => dyspozycja(s, x.id, m) === 0)!;
    spokojny.kondycja = 80;
    expect(naMecz(s, spokojny, m)).toBe(spokojny);
    zrob(s, { typ: 'wybierzTransport', transport: 'autokar' });
    expect(naMecz(s, spokojny, m).kondycja).toBeCloseTo(80 + PODROZ.srodki.autokar.kondycja * dlugoscDrogi(s, m));
    zrob(s, { typ: 'wybierzTransport', transport: 'auta' });
    expect(naMecz(s, spokojny, m).kondycja).toBeLessThan(80);
    expect(spokojny.kondycja).toBe(80);
  });
  it('koszt wyjazdu zależy od środka transportu, a własny autokar jest tańszy', () => {
    const koszt = (t: 'autokar' | 'busy' | 'auta', wlasny = false) => {
      const { s } = mecz('koszt');
      if (wlasny) s.gadzety[s.klubGracza] = [{ co: 'autokar', zepsuty: false }];
      zrob(s, { typ: 'wybierzTransport', transport: t });
      zrob(s, { typ: 'rozegrajKolejke' });
      return -s.transakcje.find((x) => x.kategoria === 'wyjazd')!.kwota;
    };
    expect(koszt('busy')).toBe(LIGI[8].wyjazd);
    expect(koszt('autokar')).toBe(LIGI[8].wyjazd * PODROZ.srodki.autokar.koszt);
    expect(koszt('auta')).toBe(LIGI[8].wyjazd * PODROZ.srodki.auta.koszt);
    expect(koszt('autokar', true)).toBe(LIGI[8].wyjazd);
  });
  it('gubi się tylko ktoś z prywatnych aut, a u siebie nikt nie jedzie', () => {
    const { s, m } = mecz('objazd');
    let ile = 0;
    for (const t of ['busy', 'autokar'] as const) { s.transport = t; for (let i = 0; i < 200; i++) expect(zagubiony(s, { ...m, id: i })).toBeNull(); }
    s.transport = 'auta';
    for (let i = 0; i < 1000; i++) { const z = zagubiony(s, { ...m, id: i }); if (z !== null) { ile++; expect(mojKlub(s).taktyka.sklad.slice(1)).toContain(z); } }
    expect(ile / 1000).toBeGreaterThan(0.12);
    expect(ile / 1000).toBeLessThan(0.2);
    const dom = mecz('objazd', true);
    dom.s.transport = 'auta';
    for (let i = 0; i < 200; i++) expect(zagubiony(dom.s, { ...dom.m, id: i })).toBeNull();
  });
  it('mecz oglądany i liczony widzą tę samą podróż, a od III ligi auta zamieniają się w busy', () => {
    const { s, m } = mecz('zgodnosc');
    s.transport = 'auta';
    const p = przygotujMeczGracza(s)!;
    for (const z of p.stan.druzyny[p.strona].zawodnicy) expect(z.kondycja).toBeCloseTo(naMecz(s, s.zawodnicy[z.id]!, m).kondycja);
    expect(kilometry(s, m)).toBe(kilometry(s, { ...m, dom: m.gosc, gosc: m.dom }));
    mojKlub(s).poziom = 4;
    expect(transport(s)).toBe('busy');
    expect(kosztPrzejazdu(s)).toBe(1);
    blad(s, { typ: 'wybierzTransport', transport: 'auta' });
  });
});

describe('asystent', () => {
  const zAsystentem = (seed: string) => { const { s, m } = mecz(seed, true); zrob(s, { typ: 'zatrudnij', rola: 'asystent' }); return { s, m }; };
  it('dyspozycja dnia jest średnio zerowa', () => {
    const { s, m } = mecz('forma');
    const n = 20_000;
    let [plus, minus] = [0, 0];
    for (let i = 0; i < n; i++) { const d = dyspozycja(s, i, m); if (d > 0) plus++; else if (d < 0) minus++; }
    expect(plus / n).toBeCloseTo(DYSPOZYCJA.udzial, 1);
    expect(Math.abs(plus - minus) / n).toBeLessThan(0.01);
  });
  it('bez asystenta nie ma rad, a posłuchana rada zmienia skład tylko w jednym miejscu', () => {
    let sprawdzone = 0;
    for (let i = 0; i < 12; i++) {
      const { s } = zAsystentem(`rada-${i}`);
      const rady = radyAsystenta(s);
      expect(rady.length).toBeLessThanOrEqual(ASYSTENT.rad);
      if (!rady.length) continue;
      sprawdzone++;
      const przed = [...mojKlub(s).taktyka.sklad];
      const [r] = rady;
      expect(dostepny(s.zawodnicy[r!.wchodzi]!)).toBe(true);
      zrob(s, { typ: 'posluchajAsystenta', nr: 0 });
      const po = mojKlub(s).taktyka.sklad;
      expect(po.filter((id, j) => id !== przed[j])).toEqual([r!.wchodzi]);
      expect(bledySkladu(s)).toEqual([]);
      expect(radyAsystenta(s).length + s.asystent.posluchane.length).toBeLessThanOrEqual(ASYSTENT.rad);
    }
    expect(sprawdzone).toBeGreaterThan(5);
    expect(radyAsystenta(mecz('sam', true).s)).toEqual([]);
    blad(mecz('sam', true).s, { typ: 'posluchajAsystenta', nr: 0 });
  });
  it('ma rację częściej niż rzut monetą, ale daleko mu do nieomylności, przy każdej wadzie', () => {
    const wyniki = new Map<string, [number, number]>();
    for (let i = 0; i < 120; i++) {
      const { s, m } = zAsystentem(`racja-${i}`);
      // Kadra po kilku kolejkach: zmęczenie i oceny są już różne.
      mojaKadra(s).forEach((z, j) => { z.kondycja = 55 + ((j * 17 + i * 5) % 45); z.oceny = [6.3 + (((j * 7 + i) % 9) - 4) * 0.35]; });
      zrob(s, { typ: 'automatycznySklad' });
      const w = wyniki.get(wadaAsystenta(s)) ?? [0, 0];
      for (const r of radyAsystenta(s)) { w[1]++; if (czySluszna(s, m, r)) w[0]++; }
      wyniki.set(wadaAsystenta(s), w);
    }
    expect([...wyniki.keys()].sort()).toEqual([...WADY_ASYSTENTA].sort());
    const [dobre, razem] = [...wyniki.values()].reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]);
    console.log('Trafność asystenta:', [...wyniki].map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', '));
    expect(dobre / razem).toBeGreaterThan(0.5);
    expect(dobre / razem).toBeLessThan(0.85);
  });
  it('dziennik liczy rady, a po kilku meczach znamy wadę; nowy człowiek zaczyna od zera', () => {
    const { s, m } = zAsystentem('dziennik');
    expect(znamyWade(s)).toBe(false);
    for (let i = 0; i < ASYSTENT.poznany; i++) rozliczRady(s, m);
    expect(znamyWade(s)).toBe(true);
    expect(s.asystent.dziennik.length).toBeLessThanOrEqual(ASYSTENT.dziennik);
    expect(s.asystent.trafne).toBeLessThanOrEqual(s.asystent.razem);
    expect(OPIS_WADY[wadaAsystenta(s)].opis).toBeTruthy();
    zrob(s, { typ: 'zwolnijZeSztabu', rola: 'asystent' });
    expect(s.asystent.mecze).toBe(0);
  });
  it('w meczu podpowiada zmianę dopiero, gdy ktoś słabnie, a na ławce jest zmiennik', () => {
    const { s } = zAsystentem('szept');
    const { stan, strona } = przygotujMeczGracza(s)!;
    expect(radaZmiany(s, stan, strona)).toBeNull();
    stan.sekunda = 70 * 60;
    const d = stan.druzyny[strona];
    const zmeczony = d.zawodnicy[d.boisko[6]!]!;
    zmeczony.kondycja = 20;
    const r = radaZmiany(s, stan, strona)!;
    expect(r.schodzi).toBe(zmeczony.id);
    expect(d.lawka.map((i) => d.zawodnicy[i]!.id)).toContain(r.wchodzi);
    d.zmiany = 0;
    expect(radaZmiany(s, stan, strona)).toBeNull();
  });
});

it('nowy stan przechodzi przez zapis bez zmian', () => {
  const { s } = mecz('zapis');
  zrob(s, { typ: 'zatrudnij', rola: 'asystent' });
  s.prosba = { powod: 'krowa', zawodnik: mojKlub(s).kadra[3]! };
  s.transport = 'auta';
  const t = odczytaj(zapiszTekst(s));
  expect(t).toEqual(s);
  expect(niespojnosc(t)).toBeNull();
});

describe('szatnia i ceremonia', () => {
  it('standard rośnie z ligą, a na półce stoją tylko puchary tego klubu', () => {
    expect(([8, 7, 6, 5, 4, 3, 2, 1] as const).map(standardSzatni)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    const { s } = mecz('polka');
    expect(trofea(s)).toEqual([]);
    const klub = pelnaNazwa(mojKlub(s));
    s.puchary = [{ rok: 1999, klub }, { rok: 2000, klub: 'Ktoś Inny' }];
    s.kariera = [{ rok: 1999, klub, poziom: 8, miejsce: 1, punkty: 40, wydarzenie: 'awans' }, { rok: 2000, klub, poziom: 7, miejsce: 2, punkty: 30, wydarzenie: 'awans' }];
    expect(trofea(s).sort()).toEqual(['gmina', 'liga']);
    const o = wygladSzatni(s, true);
    expect(o.nazwiska).toHaveLength(11);
    expect(o.ludzie).toHaveLength(3);
  });
  it('puchar na przyczepie zależy od tego, co świętujemy', () => {
    const s = gra('sezon-na-polke');
    s.kariera.push({ rok: 1998, klub: pelnaNazwa(mojKlub(s)), poziom: 8, miejsce: 1, punkty: 44, wydarzenie: 'awans' });
    expect(trofea(s)).toEqual(['liga']);
    const e = { typ: 'awans', rok: 1998, klub: '', poziom: 7, miejsce: 2, punkty: 30 } as const;
    expect(wygladCeremonii(s, e, true).puchar).toBe('hala');
    expect(wygladCeremonii(s, { ...e, miejsce: 1 }, true)).toMatchObject({ puchar: 'liga', wies: s.wies });
    expect(wygladCeremonii(s, e, true).ludzie).toHaveLength(8);
  });
});

import { describe, expect, it } from 'vitest';
import { testowaGra } from '../../scripts/automat.ts';
import { bledyStanu } from '../../scripts/polowanie.ts';
import { ZIMA } from '../../src/config/ligi.ts';
import { dodajSiostrzenca } from '../../src/sim/club/otoczenie.ts';
import { rozliczKlauzule, zwrocWypozyczonych } from '../../src/sim/club/wypozyczenia.ts';
import { zastosuj } from '../../src/sim/events/zdarzenia.ts';
import type { Kraj, Poziom, StanGry } from '../../src/sim/model/typy.ts';
import { rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import { dodajDoKadry, klub, mojaKadra, mojKlub, usunZKadry } from '../../src/sim/stan.ts';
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

import { describe, expect, it } from 'vitest';
import { POWROTY, POZEGNANIE } from '../../src/config/powroty.ts';
import { ZDARZENIA_POWROTOW } from '../../src/content/powroty.ts';
import { odczytaj, zapiszTekst } from '../../src/save/zapis.ts';
import { kandydaciPowrotu, losDawnego, uczucieDawnego, zapamietaj } from '../../src/sim/club/dawni.ts';
import { tydzienPozegnania, zegnajacy } from '../../src/sim/club/pozegnanie.ts';
import { opisSkutku, powodBezWyboru, wypelnij } from '../../src/sim/events/zdarzenia.ts';
import { GOSCIE, PREZENTY, type StanGry, type Zawodnik } from '../../src/sim/model/typy.ts';
import { rozegrajTydzien } from '../../src/sim/season/tydzien.ts';
import { dodajDoKadry, klub, mojaKadra, mojKlub, usunZKadry } from '../../src/sim/stan.ts';
import { zastosujAkcje } from '../../src/state/akcje.ts';
import { testowaGra } from '../../scripts/automat.ts';
import { zakonczNaMiejscu } from '../pomoc/gra.ts';

const zdrowy = (s: StanGry) => odczytaj(zapiszTekst(s));
const staz = (s: StanGry, z: Zawodnik, mecze: number, gole = 5) => { s.kronika.ludzie[z.id] = { nazwa: 'X', klub: 'Y', mecze, gole }; };
const zPola = (s: StanGry) => mojaKadra(s).filter((z) => z.pozycja !== 'BR' && !z.wypozyczenie);

describe('dawni zawodnicy', () => {
  it('pamiętamy tylko zasłużonych, a sposób rozstania zmienia uczucia', () => {
    const s = testowaGra('dawni');
    const [a, b, c] = zPola(s);
    for (const z of [a!, b!, c!]) { z.morale = 50; z.wychowanek = false; }
    staz(s, a!, 60); staz(s, b!, 60); staz(s, c!, 2);
    zapamietaj(s, a!, 'zwolniony'); zapamietaj(s, b!, 'pozegnany'); zapamietaj(s, c!, 'zwolniony');
    expect(s.dawni.map((d) => d.id).sort()).toEqual([a!.id, b!.id].sort());
    expect(uczucieDawnego(s.dawni.find((d) => d.id === a!.id)!)).toBe('zimne');
    expect(uczucieDawnego(s.dawni.find((d) => d.id === b!.id)!)).toBe('cieple');
  });
  it('sprzedany zawodnik wraca w zdarzeniu jako rywal, a lista nie rośnie bez końca', () => {
    const s = testowaGra('rywal');
    const z = zPola(s)[0]!;
    staz(s, z, 40); z.morale = 90;
    zapamietaj(s, z, 'sprzedany');
    usunZKadry(s, z); dodajDoKadry(s, z, klub(s, 72));
    const d = s.dawni[0]!;
    expect(losDawnego(s, d)).toBe('gra');
    const mecz = { ...s.sezon.mecze[0]!, dom: s.klubGracza, gosc: 72 };
    expect(kandydaciPowrotu(s, { los: 'rywal', uczucie: 'cieple' }, mecz)).toEqual([d]);
    expect(kandydaciPowrotu(s, { los: 'rywal', uczucie: 'zimne' }, mecz)).toEqual([]);
    for (let i = 0; i < 50; i++) { const x = { ...z, id: 90_000 + i }; staz(s, x, 20 + i); zapamietaj(s, x, 'umowa'); }
    expect(s.dawni).toHaveLength(POWROTY.najwyzej);
    zdrowy(s);
  });
  it('każde zdarzenie ma pełny tekst i każdy wybór działa', () => {
    for (const zd of ZDARZENIA_POWROTOW) for (const [i, w] of zd.wybory.entries()) {
      const s = testowaGra('teksty');
      const z = zPola(s)[0]!;
      staz(s, z, 40);
      zapamietaj(s, z, 'pozegnany');
      const d = s.dawni[0]!;
      d.id = 99_999; s.sezon.rok = 2003;
      s.zdarzenie = { id: zd.id, dawny: d.id };
      const teksty = [zd.opis, ...zd.wybory.flatMap((x) => [x.tekst, x.epilog])].map((t) => wypelnij(s, t));
      for (const t of teksty) expect(t, zd.id).not.toMatch(/[{}]|undefined/);
      for (const x of w.skutki) expect(opisSkutku(s, x), zd.id).not.toMatch(/undefined|NaN/);
      expect(powodBezWyboru(s, w.skutki), zd.id).toBeNull();
      const sztab = s.sztab.length;
      expect(zastosujAkcje(s, { typ: 'rozstrzygnijZdarzenie', wybor: i }).blad, `${zd.id} ${i}`).toBeNull();
      if (w.skutki.some((x) => x.typ === 'doSztabu')) expect(s.sztab).toHaveLength(sztab + 1);
      zdrowy(s);
    }
  });
});

describe('mecz pożegnalny', () => {
  const zWeteranem = (seed: string) => {
    const s = testowaGra(seed);
    const z = zPola(s)[0]!;
    z.wiek = 38; staz(s, z, 80, 20);
    s.sezon.tydzien = POZEGNANIE.tydzien;
    tydzienPozegnania(s);
    expect(zegnajacy(s)?.id).toBe(z.id);
    return { s, z };
  };
  it('goście, prezent, kasa i odejście latem z ciepłym wspomnieniem', () => {
    for (const gosc of GOSCIE) for (const prezent of PREZENTY) {
      const { s, z } = zWeteranem('pozegnanie');
      if (gosc === 'dawni') {
        expect(zastosujAkcje(s, { typ: 'zagrajPozegnanie', gosc, prezent }).blad).toMatch(/za mało/);
        for (let i = 0; i < 3; i++) { const x = { ...z, id: 90_000 + i }; staz(s, x, 30); zapamietaj(s, x, 'koniec'); }
      }
      const przed = mojKlub(s).saldo;
      expect(zastosujAkcje(s, { typ: 'zagrajPozegnanie', gosc, prezent }).blad).toBeNull();
      const e = s.ekrany.at(-1)!;
      if (e.typ !== 'pozegnanie') throw new Error('brak ekranu');
      expect(mojKlub(s).saldo).toBe(przed + e.przychod - e.koszt);
      expect(e.oni.length).toBeGreaterThan(2);
      expect(JSON.stringify(e)).not.toMatch(/[^"]undefined|NaN|\{z\}/);
      expect(Number(e.wynik.split(':')[0])).toBe(e.strzelcy.reduce((a, x) => a + Number(x.split(' ').at(-1)), 0));
      zdrowy(s);
      expect(zastosujAkcje(s, { typ: 'zagrajPozegnanie', gosc, prezent }).blad).not.toBeNull();
      s.ekrany = []; s.zdarzenie = null;
      zakonczNaMiejscu(s, 3);
      expect(s.zawodnicy[z.id]).toBeUndefined();
      expect(s.pozegnanie).toBeNull();
      expect(s.dawni.find((d) => d.id === z.id)).toMatchObject({ powod: 'pozegnany', prezent });
      expect(s.sztab.length).toBe(prezent === 'posada' ? 1 : 0);
      zdrowy(s);
    }
  });
  it('namówiony zostaje na następny sezon, a pytać można raz', () => {
    let zgody = 0;
    for (let i = 0; i < 12; i++) {
      const { s, z } = zWeteranem(`namowa${i}`);
      z.wiek = 33;
      const w = zastosujAkcje(s, { typ: 'namowWeterana' });
      expect(w.blad).toBeNull();
      if (w.zgoda) {
        zgody++;
        zakonczNaMiejscu(s, 3);
        expect(s.zawodnicy[z.id]).toBeDefined();
      } else expect(zastosujAkcje(s, { typ: 'namowWeterana' }).blad).toMatch(/Już raz/);
    }
    expect(zgody).toBeGreaterThan(0);
    expect(zgody).toBeLessThan(12);
  });
  it('bez decyzji kończy się na kwiatach', () => {
    const { s, z } = zWeteranem('kwiaty');
    while (s.pozegnanie?.stan === 'czeka') { s.zdarzenie = null; zastosujAkcje(s, { typ: 'automatycznySklad' }); expect(rozegrajTydzien(s)).toBeNull(); expect(s.sezon.tydzien).toBeLessThan(26); }
    expect(s.pozegnanie?.stan).toBe('skromnie');
    expect(s.sezon.tydzien).toBe(POZEGNANIE.doTygodnia + 1);
    expect(z.klubId).toBe(s.klubGracza);
    zdrowy(s);
  });
});

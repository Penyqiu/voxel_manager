import { Color, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { testowaGra } from '../../scripts/automat.ts';
import { BRUD } from '../../src/config/widok3d.ts';
import { mojaKadra } from '../../src/sim/stan.ts';
import { poprzednieMiejsca, tabelaLigi } from '../../src/sim/season/tabela.ts';
import { wygladPilkarza } from '../../src/state/widokMeczu.ts';
import { Postacie } from '../../src/view3d/postacie.ts';

const gra = testowaGra('oprawa3d');
const w = wygladPilkarza(mojaKadra(gra).find((z) => z.pozycja !== 'BR')!, { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' }, 0, false, 1998);

describe('stroje na boisku', () => {
  it('numer leży na plecach, a nie na piersi', () => {
    const P = new Postacie([w, w], false);
    // Stoi i patrzy na piłkę w stronę +x, więc plecy ma od strony -x. W biegu tułów pochyla się przed stopy.
    for (let i = 0; i < 90; i++) { P.ustaw(0, 4, 3, 1 / 60, undefined, i / 60, 50, 3); P.ustaw(1, NaN, NaN, 1 / 60, undefined, i / 60, 50, 3); }
    P.koniecKlatki();
    const [p, x, y, z] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    expect(P.plecy(0, p, x, y, z)).toBe(true);
    expect(z.x).toBeLessThan(-0.7);
    expect(p.x).toBeLessThan(P.usta(0)[0]);
    expect(y.y).toBeGreaterThan(0);
    expect(P.plecy(1, p, x, y, z)).toBe(false);
  });

  it('brud tylko przybywa i najbardziej widać go na getrach', () => {
    const P = new Postacie([w], false);
    const barwa = (j: number): Color => { const c = new Color(); P.siatka.getColorAt(j, c); return c; };
    const koszulka = barwa(0);
    const roznica = (a: Color, b: Color): number => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
    P.ubrudz(0, 0.05);
    expect(barwa(0).equals(koszulka)).toBe(true);
    P.ubrudz(0, 1);
    const brudne = barwa(20);
    expect(roznica(brudne, new Color(BRUD.barwa))).toBeLessThan(0.35);
    P.ubrudz(0, 0.3);
    expect(barwa(20).equals(brudne)).toBe(true);
  });
});

describe('ruch w tabeli', () => {
  it('pokazuje miejsca sprzed ostatniej kolejki', () => {
    const s = structuredClone(gra);
    const { poziom } = s.kluby[s.klubGracza - 1]!;
    const kolejka = (k: number): void => { for (const m of s.sezon.mecze) if (m.poziom === poziom && m.kolejka === k) m.wynik = [(m.id * 7 + k) % 4, (m.id * 3) % 3]; };
    kolejka(1);
    expect(poprzednieMiejsca(s, poziom).size).toBe(0);
    kolejka(2);
    const przedtem = tabelaLigi(s, poziom).map((x) => x.klub);
    kolejka(3);
    expect([...poprzednieMiejsca(s, poziom).entries()].sort((a, b) => a[1] - b[1]).map(([k]) => k)).toEqual(przedtem);
  });
});

import { describe, expect, it } from 'vitest';
import { BARWY } from '../../src/content/kluby.ts';
import { SAMOUCZEK } from '../../src/content/samouczek.ts';
import { KOMENTARZ_LAWKI } from '../../src/content/lawka.ts';
import { KOMENTARZ } from '../../src/content/komentarz.ts';
import { odleglosc, podobne, strojeMeczowe } from '../../src/sim/club/stroje.ts';
import { mojKlub, mojaKadra } from '../../src/sim/stan.ts';
import { bledySkladu, meczGracza } from '../../src/sim/season/tydzien.ts';
import { wykonaj, zastosujAkcje } from '../../src/state/akcje.ts';
import { nastepnyKrok } from '../../src/state/krok.ts';
import { postepSamouczka, SAMOUCZEK_KONIEC } from '../../src/state/samouczek.ts';
import { DOMYSLNE, oczysc } from '../../src/state/ustawienia.ts';
import { oprawaMeczu } from '../../src/state/widokMeczu.ts';
import { polozenie, zamien } from '../../src/state/ustawienie.ts';
import { FORMACJE } from '../../src/sim/model/typy.ts';
import { gra } from '../pomoc/gra.ts';

describe('przycisk Dalej', () => {
  it('prowadzi przez wymagane decyzje w stałej kolejności', () => {
    const s = gra('dalej');
    s.sezon.tydzien = 3;
    s.zdarzenie = { id: 'ulewa' };
    s.oferty = [{ id: 1, zawodnik: mojKlub(s).kadra[0]!, klub: 1, kwota: 100 }];
    s.ekrany = [{ typ: 'awans', rok: 1998, klub: 'X', poziom: 7, miejsce: 1, punkty: 40 }];
    expect(nastepnyKrok(s).typ).toBe('przelom');
    s.ekrany = [];
    expect(nastepnyKrok(s)).toMatchObject({ typ: 'zdarzenie', ekran: 'klub' });
    s.zdarzenie = null;
    expect(nastepnyKrok(s)).toMatchObject({ typ: 'oferty', ekran: 'transfery' });
    s.oferty = [];
    expect(nastepnyKrok(s).typ).toBe('mecz');
    mojaKadra(s).find((z) => z.id === mojKlub(s).taktyka.sklad[3])!.kontuzja = 2;
    const k = nastepnyKrok(s);
    expect(k).toMatchObject({ typ: 'sklad', ekran: 'taktyka' });
    expect(k.powod).toContain('kontuzjowany');
  });
  it('w przerwie kończy tydzień, a po bankructwie nie puszcza dalej', () => {
    const s = gra('przerwa');
    s.zdarzenie = null;
    expect(nastepnyKrok(s).typ).toBe('tydzien');
    s.koniecGry = 'bankructwo';
    expect(nastepnyKrok(s).typ).toBe('koniec');
  });
});

describe('ustawianie składu', () => {
  it('zamiana miejsc nigdy nie wystawia nikogo dwa razy ani nie gubi zawodnika', () => {
    const s = gra('zamiany');
    const t = mojKlub(s).taktyka;
    const rezerwa = mojKlub(s).kadra.find((id) => !t.sklad.includes(id) && !t.lawka.includes(id))!;
    let x = { sklad: t.sklad, lawka: t.lawka };
    x = zamien(x, { typ: 'sklad', nr: 2 }, { typ: 'sklad', nr: 9 });
    x = zamien(x, { typ: 'lawka', nr: 1 }, { typ: 'sklad', nr: 5 });
    x = zamien(x, { typ: 'rezerwa', id: rezerwa }, { typ: 'sklad', nr: 4 });
    x = zamien(x, { typ: 'rezerwa', id: rezerwa }, { typ: 'rezerwa', id: rezerwa });
    const wszyscy = [...x.sklad, ...x.lawka];
    expect(new Set(wszyscy).size).toBe(wszyscy.length);
    expect(x.sklad[4]).toBe(rezerwa);
    expect(x.sklad[2]).toBe(t.sklad[9]);
    expect(bledySkladu(wykonaj(s, { typ: 'ustawTaktyke', taktyka: x }).stan)).toEqual([]);
  });
  it('składu z kontuzjowanym, zawieszonym lub powtórzonym nie da się rozegrać', () => {
    for (const psuj of ['kontuzja', 'zawieszenie', 'dwa razy'] as const) {
      const s = gra(`zly-${psuj}`);
      s.sezon.tydzien = 3;
      s.zdarzenie = null;
      s.oferty = [];
      const t = mojKlub(s).taktyka;
      if (psuj === 'dwa razy') t.sklad[5] = t.sklad[6]!; else s.zawodnicy[t.sklad[5]!]![psuj] = 1;
      expect(zastosujAkcje(s, { typ: 'rozegrajKolejke' }).blad).toBeTruthy();
      expect(s.sezon.tydzien).toBe(3);
    }
  });
  it('miejsca formacji nie nakładają się na boisku', () => {
    for (const f of FORMACJE) {
      const p = Array.from({ length: 11 }, (_, i) => polozenie(f, i));
      for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) expect(Math.hypot(p[i]!.x - p[j]!.x, p[i]!.y - p[j]!.y)).toBeGreaterThan(14);
    }
  });
});

describe('stroje', () => {
  it('po przebraniu gościa żadna para klubów nie gra w podobnych barwach', () => {
    let zapasowe = 0;
    for (const a of BARWY) for (const b of BARWY) {
      const w = strojeMeczowe(a, b);
      expect(w.barwy[0]).toBe(a);
      expect(podobne(w.barwy[0], w.barwy[1])).toBe(false);
      if (w.zapasowe) zapasowe++;
      else expect(w.barwy[1]).toBe(b);
    }
    expect(zapasowe).toBeGreaterThan(BARWY.length);
    expect(odleglosc('#000000', '#ffffff')).toBeGreaterThan(700);
  });
});

describe('oprawa meczu', () => {
  it('stadion w 3D odpowiada obiektowi, na którym gra gospodarz', () => {
    const s = gra('obiekt');
    s.sezon.tydzien = 3;
    const m = meczGracza(s)!;
    if (m.dom !== s.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom];
    const k = mojKlub(s);
    for (let i = 0; i <= 7; i++) { k.stadion = i; expect(oprawaMeczu(s, m).stadion).toBe(i); }
    k.stadion = 1;
    k.poziom = 4;
    k.budowa = { cel: 2, zostalo: 2, razem: 6 };
    // Wynajęty obiekt spełnia wymogi III ligi i nie ma na nim naszego placu budowy.
    expect(oprawaMeczu(s, m)).toMatchObject({ stadion: 4, budowa: null });
    k.poziom = 8;
    expect(oprawaMeczu(s, m).budowa).toMatchObject({ cel: 2 });
  });
});

describe('ustawienia i samouczek', () => {
  it('zepsute ustawienia wracają do domyślnych pole po polu', () => {
    expect(oczysc(null)).toEqual(DOMYSLNE);
    expect(oczysc({ glosnosc: 900, predkosc: 3, grafika: 'tekst', tekst: 7, muzyka: false })).toEqual({ ...DOMYSLNE, grafika: 'tekst', muzyka: false });
  });
  it('samouczek idzie za graczem i kończy się na raporcie', () => {
    let s = gra('samouczek');
    s.samouczek = 0;
    const krok = () => SAMOUCZEK[s.samouczek]!.id;
    s = postepSamouczka(s, 'klub'); expect(krok()).toBe('start');
    s = postepSamouczka(s, 'kadra'); expect(krok()).toBe('kadra');
    s = postepSamouczka(s, 'taktyka'); expect(krok()).toBe('taktyka');
    s = postepSamouczka(s, 'trening'); expect(krok()).toBe('trening');
    s = postepSamouczka({ ...s, samouczek: s.samouczek + 1 }, 'trening'); expect(krok()).toBe('lato');
    s.sezon.tydzien = 3;
    s = postepSamouczka(s, 'klub'); expect(krok()).toBe('mecz');
    expect(postepSamouczka({ ...s, samouczek: SAMOUCZEK_KONIEC }, 'kadra').samouczek).toBe(SAMOUCZEK_KONIEC);
  });
  it('każde zdarzenie meczu ma komentarz, a znaczniki są znane', () => {
    for (const teksty of [...Object.values(KOMENTARZ), ...Object.values(KOMENTARZ_LAWKI)]) {
      expect(teksty.length).toBeGreaterThan(0);
      for (const t of teksty) for (const [z] of t.matchAll(/\{.*?\}/g)) expect(['{z}', '{z2}', '{d}', '{w}', '{k}']).toContain(z);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { AKCJE } from '../../src/config/akcje.ts';
import { KOMENTARZ_AKCJI } from '../../src/content/akcje.ts';
import { broni, celObrony, celPodania, katStrzalu, ocenObrone, liniaAkcji, ocenStrzal, podanieDo, rozegrajAkcje, ruchDo, RUCHY_ATAKU, RUCHY_OBRONY, szansaPodania, wolno } from '../../src/sim/match/akcje.ts';
import { akcjaPrzedNami, krokMeczu, nowyMecz, rozegrajMecz } from '../../src/sim/match/silnik.ts';
import { nowyRng } from '../../src/sim/rng/rng.ts';
import type { Akcja, DecyzjaMeczu, RuchAkcji, StanMeczu, Uklad } from '../../src/sim/model/typy.ts';
import { Transmisja } from '../../src/state/transmisja.ts';
import { wybierzRuch } from '../../scripts/style-akcji.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';

const mecz = (i: number, momenty = true): StanMeczu => nowyMecz(i, 8, { ...strona(klubTestowy(i, 40, 8, {}, 1)), ...(momenty && { momenty: true }) }, strona(klubTestowy(i + 5000, 40, 8, {}, 2)));
const osoba = (id: number, u: number, v: number, cecha = 0) => ({ id, u, v, c: { strzal: cecha, technika: cecha, podania: cecha, szybkosc: cecha, obrona: cecha, bramkarstwo: cecha } });
const uklad = (zmiana: Partial<Uklad> = {}): Uklad => ({ kto: osoba(1, 36, 0), bieg: [1, 0], koledzy: [osoba(2, 40, 10)], obroncy: [osoba(11, 44, -8)], bramkarz: osoba(20, 51, 0), zPowietrza: false, ...zmiana });
const akcja = (strona: Akcja['strona'], uk = uklad(), seed = 1): Akcja => ({ strona, rodzaj: 'szesnastka', p: 0.15, seed, uklad: uk });
const strzal = (z: number, moc = 0.6, uderzenie: RuchAkcji['uderzenie'] = 'plasko', uk = uklad()) => ocenStrzal(uk, { kat: katStrzalu(uk.kto, z), moc, uderzenie: uderzenie! });

/** Zbiera akcje z wielu meczów i gra je w podany sposób. */
function graj(i: number, graRuch: (a: Akcja, uk: Uklad, nr: number) => RuchAkcji | null): { st: StanMeczu; decyzje: DecyzjaMeczu[]; akcje: Akcja[] } {
  const st = mecz(i);
  const decyzje: DecyzjaMeczu[] = [];
  const akcje: Akcja[] = [];
  while (!st.koniec) {
    const a = akcjaPrzedNami(st, decyzje, 0);
    if (a) {
      akcje.push(a);
      const ruchy: RuchAkcji[] = [];
      for (let nr = 0; nr < AKCJE.ruchow; nr++) {
        const p = rozegrajAkcje(a, ruchy);
        if (p.wyniki.length && p.wyniki.at(-1)!.stan !== 'dalej') break;
        const r = graRuch(a, p.uklady.at(-1)!, nr);
        if (!r) break;
        ruchy.push(r);
      }
      decyzje.push({ faza: st.faza, akcja: ruchy });
    }
    const o = krokMeczu(st, decyzje);
    if (a && o && !decyzje.at(-1)!.akcja!.length) expect(['gol', 'obrona', 'pudlo', 'blok']).toContain(o.wynik);
  }
  return { st, decyzje, akcje };
}

describe('zasady celowania', () => {
  it('róg jest lepszy od środka, a strzał obok nie ma szans', () => {
    expect(strzal(2.6).gol).toBeGreaterThan(strzal(0).gol * 1.5);
    expect(strzal(9).gol).toBeLessThan(0.01);
    for (const z of [-3, 0, 2, 6]) { const o = strzal(z); expect(o.gol + o.obrona).toBeLessThanOrEqual(1); expect(o.gol).toBeGreaterThanOrEqual(0); }
  });
  it('dobry strzelec ma mniejszy rozrzut, a nacisk i moc go zwiększają', () => {
    const dobry = uklad({ kto: osoba(1, 36, 0, 15) });
    expect(strzal(2.5, 0.6, 'plasko', dobry).rozrzut).toBeLessThan(strzal(2.5).rozrzut);
    expect(strzal(2.5, 0.6, 'plasko', dobry).gol).toBeGreaterThan(strzal(2.5).gol);
    expect(strzal(2.5, 1).rozrzut).toBeGreaterThan(strzal(2.5, 0.4).rozrzut);
    expect(strzal(2.5, 0.6, 'plasko', uklad({ obroncy: [osoba(11, 35, 1)] })).rozrzut).toBeGreaterThan(strzal(2.5).rozrzut);
  });
  it('każde uderzenie ma swoją chwilę: podkręcona omija obrońcę, a górą przechodzi nad wysuniętym bramkarzem', () => {
    const zaslania = uklad({ obroncy: [osoba(11, 41, 0.8)] });
    expect(strzal(2.5, 0.6, 'rotacja', zaslania).blok).toBeLessThan(strzal(2.5, 0.6, 'plasko', zaslania).blok);
    const wyszedl = uklad({ bramkarz: osoba(20, 45, 0) });
    expect(strzal(1, 0.5, 'gora', wyszedl).gol).toBeGreaterThan(strzal(1, 0.5, 'plasko', wyszedl).gol);
  });
  it('obrońca na torze psuje podanie, a dośrodkowanie leci nad nim', () => {
    const wolne = uklad();
    const zajete = uklad({ obroncy: [osoba(11, 38.5, 5)] });
    const r = podanieDo(wolne, 0);
    expect(szansaPodania(zajete, r).p).toBeLessThan(szansaPodania(wolne, r).p * 0.6);
    expect(szansaPodania(zajete, { ...r, typ: 'dosrodkowanie' }).p).toBeGreaterThan(szansaPodania(zajete, r).p);
  });
  it('wskazany punkt murawy wraca tym samym celem', () => {
    const uk = uklad();
    const p = celPodania(uk.kto, { typ: 'podanie', ...ruchDo(uk, 'podanie', 44, -7) });
    expect(p[0]).toBeCloseTo(44); expect(p[1]).toBeCloseTo(-7);
    const o = broni(uk, 'krycie')!;
    const q = celObrony(o, { typ: 'krycie', ...ruchDo(uk, 'krycie', 41, -6) });
    expect(q[0]).toBeCloseTo(41); expect(q[1]).toBeCloseTo(-6);
  });
  it('wślizg w piłkę odbiera, spóźniony kończy się faulem, a krycie toru zmniejsza szansę gola', () => {
    const uk = uklad({ koledzy: [], obroncy: [osoba(11, 40, 3)] });
    const a = akcja('obrona', uk);
    const wPunkt = ocenObrone(a, { typ: 'wslizg', ...ruchDo(uk, 'wslizg', 38.2, 0) });
    const spozniony = ocenObrone(a, { typ: 'wslizg', ...ruchDo(uk, 'wslizg', 36, 1.2) });
    expect(wPunkt.odbior).toBeGreaterThan(0.55);
    expect(spozniony.odbior).toBeLessThan(wPunkt.odbior);
    expect(spozniony.faul).toBeGreaterThan(wPunkt.faul);
    const uciekl = ocenObrone(a, { typ: 'krycie', ...ruchDo(uk, 'krycie', 41, 9) });
    const zaslonil = ocenObrone(a, { typ: 'krycie', ...ruchDo(uk, 'krycie', 40.5, 0.6) });
    expect(zaslonil.gol).toBeLessThan(uciekl.gol);
    expect(zaslonil.faul).toBe(0);
  });
  it('po dośrodkowaniu i w ostatnim ruchu zostaje strzał, a śmieci w decyzji nic nie psują', () => {
    const a = akcja('atak');
    for (const typ of RUCHY_ATAKU) {
      expect(wolno(a, uklad({ zPowietrza: true }), 1, typ)).toBe(typ === 'strzal');
      expect(wolno(a, uklad(), AKCJE.ruchow - 1, typ)).toBe(typ === 'strzal');
    }
    for (const typ of RUCHY_OBRONY) { expect(wolno(a, uklad(), 0, typ)).toBe(false); expect(wolno(akcja('obrona'), uklad(), 0, typ)).toBe(true); }
    expect(rozegrajAkcje(a, [{ typ: 'strzal', kat: NaN, moc: 1 }]).wyniki).toEqual([]);
    expect(rozegrajAkcje(a, [{ typ: 'wslizg', kat: 0, moc: 1 }], true).wyniki.at(-1)!.stan).toBe('strzal');
  });
});

describe('akcje w meczu', () => {
  it('koledzy, do których można podać, nigdy nie stoją na spalonym', () => {
    let ukladow = 0;
    for (let i = 0; i < 25; i++) for (const a of graj(i, (x, uk, nr) => (x.strona === 'obrona' ? null : wolno(x, uk, nr, i % 2 ? 'podanie' : 'drybling') ? (i % 2 ? podanieDo(uk, 0) : { typ: 'drybling' as const, ...ruchDo(uk, 'drybling', 46, 0) }) : null)).akcje) {
      for (const uk of rozegrajAkcje(a, a.strona === 'obrona' ? [] : [podanieDo(a.uklad, 0), { typ: 'drybling', ...ruchDo(a.uklad, 'drybling', 46, 0) }]).uklady) {
        ukladow++;
        for (const k of uk.koledzy) expect(k.u).toBeLessThan(liniaAkcji(uk));
      }
    }
    expect(ukladow).toBeGreaterThan(100);
  });

  it('bez wyboru mecz jest taki sam jak dotąd, a podgląd niczego nie rusza', () => {
    for (let i = 1; i < 25; i++) {
      const { st, akcje } = graj(i, () => null);
      expect(st.zdarzenia).toEqual(rozegrajMecz(mecz(i)).zdarzenia);
      expect(akcje.filter((a) => a.strona === 'atak').length).toBeLessThanOrEqual(AKCJE.najwyzej.atak);
      expect(akcje.filter((a) => a.strona === 'obrona').length).toBeLessThanOrEqual(AKCJE.najwyzej.obrona);
    }
  });
  it('te same wybory dają ten sam mecz, a skutki zgadzają się ze statystykami', () => {
    const typy = new Set<string>();
    let ile = 0;
    for (let i = 1; i < 60; i++) {
      const r = nowyRng(i);
      const { st, decyzje, akcje } = graj(i, (a, uk, nr) => wybierzRuch(i % 3 === 0 ? 'mistrz' : i % 2 ? 'slepo' : 'zwykly', a, uk, nr, r));
      ile += akcje.length;
      expect(rozegrajMecz(mecz(i), decyzje).zdarzenia).toEqual(st.zdarzenia);
      for (const d of [0, 1] as const) {
        expect(st.druzyny[d].staty.gole).toBe(st.zdarzenia.filter((z) => z.typ === 'gol' && z.druzyna === d).length);
        expect(st.druzyny[d].zawodnicy.reduce((a, z) => a + z.gole, 0)).toBe(st.druzyny[d].staty.gole);
      }
      for (const z of st.zdarzenia) if (z.typ === 'akcja') { typy.add(z.akcja!); expect(KOMENTARZ_AKCJI[z.akcja as keyof typeof KOMENTARZ_AKCJI]).toBeDefined(); expect(z.zawodnik).toBeGreaterThan(0); expect(z.zawodnik2).toBeGreaterThan(0); }
    }
    expect([...typy].sort()).toEqual(['bramkarz', 'dosrodkowanie', 'drybling', 'podanie', 'wslizg']);
    // Tylko kluczowe sytuacje: kilka na mecz.
    expect(ile / 59).toBeGreaterThan(3);
    expect(ile / 59).toBeLessThanOrEqual(5);
  });
});

describe('akcje w transmisji', () => {
  it('gra staje, pokazuje każde zagranie i kończy się tym samym wynikiem co silnik', () => {
    let podan = 0;
    for (let i = 1; i < 40; i++) {
      const r = nowyRng(i);
      const t = new Transmisja(mecz(i), 0, 1);
      t.zAkcjami = true; t.powtorki = false;
      for (let n = 0; n < 40_000 && !t.koniec; n++) {
        t.tik(0.25);
        const k = t.akcja;
        if (!k || k.trwa) continue;
        const w = t.widok();
        expect(w.os?.kadr?.strona).toBe(k.a.strona);
        // Zawodnicy stoją dokładnie tam, gdzie liczy ich silnik.
        const ka = w.os!.kadr!.ka;
        const nr = t.stan.druzyny.flatMap((d, j) => d.zawodnicy.map((z, l) => [z.id, j * 18 + l] as const));
        for (const o of [k.uklad.kto, ...k.uklad.koledzy, ...k.uklad.obroncy]) {
          const m = nr.find(([id]) => id === o.id)![1];
          expect(w.ludzie[m * 2]).toBeCloseTo(o.u * ka, 3);
          expect(w.ludzie[m * 2 + 1]).toBeCloseTo(o.v * ka, 3);
        }
        // Krzyk w trakcie akcji nie zmienia tego, co już widać.
        if (i % 3 === 0) t.zdecyduj({ okrzyk: 'naprzod' });
        const ile = k.ruchy.length;
        const ruch = wybierzRuch('zwykly', k.a, k.uklad, ile, r);
        t.zagraj(ruch);
        if (t.akcja === k && k.ruchy.length === ile + 1) podan++;
        for (const kl of t.widok().os?.klatki ?? []) expect(kl.pilka.every(Number.isFinite)).toBe(true);
      }
      expect(t.koniec).toBe(true);
      expect(t.zdarzenia.length).toBe(t.stan.zdarzenia.length);
      expect(rozegrajMecz(mecz(i), t.decyzje).zdarzenia).toEqual(t.stan.zdarzenia);
    }
    expect(podan).toBeGreaterThan(10);
  });
  it('przewinięcie do końca w środku akcji oddaje ją zawodnikom', () => {
    for (let i = 1; i < 30; i++) {
      const t = new Transmisja(mecz(i), 0, 1);
      t.zAkcjami = true;
      for (let n = 0; n < 9000 && !t.koniec && !t.akcja; n++) t.tik(0.5);
      if (!t.akcja) continue;
      t.doKonca();
      expect(t.koniec).toBe(true);
      expect(t.stan.zdarzenia).toEqual(rozegrajMecz(mecz(i)).zdarzenia);
      return;
    }
    throw new Error('Żaden mecz nie miał akcji.');
  });
  it('akcja oddana zawodnikom jest pokazana do końca, także gdy kończy się pudłem', () => {
    const skutki = new Set<string>();
    for (let i = 1; i < 40; i++) {
      const t = new Transmisja(mecz(i), 0, 1);
      t.zAkcjami = true; t.powtorki = false;
      for (let n = 0; n < 40_000 && !t.koniec; n++) {
        t.tik(0.25);
        if (!t.akcja || t.akcja.trwa) continue;
        const { kto } = t.akcja.uklad;
        t.zagraj(null);
        const os = t.widok().os!;
        expect(os?.kadr).toBeDefined();
        const m = t.stan.druzyny.flatMap((d, j) => d.zawodnicy.map((z, l) => [z.id, j * 18 + l] as const)).find(([id]) => id === kto.id)![1];
        // Strzela ten sam zawodnik i z tego miejsca, w którym stał.
        expect(os.akcje.find((a) => ['strzal', 'glowka'].includes(a.typ))?.kto).toBe(m);
        expect(Math.hypot(os.klatki[0]!.ludzie[m * 2]! - kto.u * os.kadr!.ka, os.klatki[0]!.ludzie[m * 2 + 1]! - kto.v * os.kadr!.ka)).toBeLessThan(0.1);
        skutki.add(t.stan.ostatnia!.wynik);
      }
    }
    expect([...skutki]).toContain('pudlo');
  });
  it('zmiana wydana tuż przed akcją i krzyk w jej trakcie działają bez zgrzytów', () => {
    let zmian = 0;
    let krzykow = 0;
    for (let i = 1; i < 120; i++) {
      // Najpierw patrzymy, w której fazie wypadnie pierwsza akcja w ataku.
      const st = mecz(i);
      let a: Akcja | null = null;
      while (!st.koniec && a?.strona !== 'atak') { a = akcjaPrzedNami(st, [], 0); if (a?.strona !== 'atak') krokMeczu(st, []); }
      if (st.koniec || !a) continue;
      const t = new Transmisja(mecz(i), 0, 1);
      t.powtorki = false; t.waznyTryb = false;
      while (t.stan.faza < st.faza) t.tik(0.25);
      const d = t.stan.druzyny[0];
      const schodzi = d.boisko.filter((k) => k >= 0).map((k) => d.zawodnicy[k]!).find((z) => z.id === a.uklad.koledzy[0]!.id);
      if (!schodzi || t.stan.faza !== st.faza) continue;
      for (const l of d.lawka) if (!t.zdecyduj({ zmiana: { schodzi: schodzi.id, wchodzi: d.zawodnicy[l]!.id } })) break;
      expect(t.zdecyduj({ okrzyk: 'naprzod' })).toBeNull();
      t.zAkcjami = true;
      while (!t.akcja && t.stan.faza === st.faza) t.tik(0.25);
      if (!t.akcja) continue;
      zmian++;
      while (t.akcja.trwa) t.tik(0.25);
      const w = t.widok();
      const nry = t.stan.druzyny.flatMap((q, j) => q.zawodnicy.map((z, l) => [z.id, j * 18 + l] as const));
      for (const o of [t.akcja.uklad.kto, ...t.akcja.uklad.koledzy, ...t.akcja.uklad.obroncy]) expect(w.ludzie[nry.find(([id]) => id === o.id)![1] * 2]).not.toBeNaN();
      // Pierwszy krzyk jeszcze czeka, więc drugi nie może przepaść po cichu.
      expect(t.zdecyduj({ okrzyk: 'naprzod' })).toBe('Drużyna już to słyszała.');
      krzykow++;
      t.zagraj({ typ: 'strzal', kat: 0, moc: 0.6 });
      for (let n = 0; n < 40; n++) t.tik(0.25);
      for (const kl of t.widok().os?.klatki ?? []) expect(kl.pilka.every(Number.isFinite)).toBe(true);
    }
    expect(zmian).toBeGreaterThan(5);
    expect(krzykow).toBe(zmian);
  });
});

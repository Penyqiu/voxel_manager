import { describe, expect, it } from 'vitest';
import { BOISKO, OS } from '../../src/config/transmisja.ts';
import { klatkiFazy, kierunek, LUDZI, NA_DRUZYNE, nowaOs, numer, type OsFazy } from '../../src/sim/match/os.ts';
import { krokMeczu, nowyMecz, wynikMeczu } from '../../src/sim/match/silnik.ts';
import { MIEJSCA } from '../../src/config/mecz.ts';
import { FORMACJE, type Formacja, type OpisFazy, type StanMeczu, type ZdarzenieMeczu } from '../../src/sim/model/typy.ts';
import { Transmisja } from '../../src/state/transmisja.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';

const mecz = (i: number, f: Formacja = '4-4-2') => nowyMecz(i, 8, strona(klubTestowy(i, 41, 8, { formacja: f }, 1), true), strona(klubTestowy(i + 500, 40, 8, {}, 2)));

function przejdz(i: number, f: Formacja, co: (o: OsFazy, opis: OpisFazy, st: StanMeczu, z: ZdarzenieMeczu[]) => void): void {
  const st = mecz(i, f);
  const os = nowaOs(i);
  while (!st.koniec) {
    const od = st.zdarzenia.length;
    const opis = krokMeczu(st)!;
    const z = st.zdarzenia.slice(od);
    co(klatkiFazy(os, st, opis, z), opis, st, z);
  }
}

describe('oś pozycji', () => {
  it('nikt się nie teleportuje, także między fazami, a piłka leci z ograniczoną prędkością', () => {
    for (let i = 0; i < 12; i++) {
      let poprzednia: OsFazy['klatki'][number] | null = null;
      przejdz(i, '4-4-2', (o) => {
        const k = o.ciecie || !poprzednia ? o.klatki : [poprzednia, ...o.klatki];
        for (let j = 1; j < k.length; j++) {
          for (let c = 0; c < LUDZI; c++) {
            const [ax, az, bx, bz] = [k[j - 1]!.ludzie[c * 2]!, k[j - 1]!.ludzie[c * 2 + 1]!, k[j]!.ludzie[c * 2]!, k[j]!.ludzie[c * 2 + 1]!];
            if (Number.isNaN(ax) || Number.isNaN(bx)) continue;
            if (Math.hypot(bx - ax, bz - az) > OS.bieg / OS.klatekNaSekunde + 0.01) throw new Error(`skok zawodnika ${Math.hypot(bx - ax, bz - az)}`);
          }
          const [p, q] = [k[j - 1]!.pilka, k[j]!.pilka];
          if (!q.every(Number.isFinite)) throw new Error('piłka zniknęła');
          expect(Math.hypot(q[0] - p[0], q[2] - p[2])).toBeLessThan(13);
        }
        poprzednia = o.klatki.at(-1)!;
      });
    }
  });

  it('znikają i pojawiają się tylko zmieniani przy linii bocznej', () => {
    for (let i = 0; i < 12; i++) {
      let poprzednia: OsFazy['klatki'][number] | null = null;
      przejdz(i, '4-3-3', (o) => {
        const k = o.ciecie || !poprzednia ? o.klatki : [poprzednia, ...o.klatki];
        for (let j = 1; j < k.length; j++) for (let c = 0; c < LUDZI; c++) {
          const [a, b] = [k[j - 1]!.ludzie[c * 2 + 1]!, k[j]!.ludzie[c * 2 + 1]!];
          if (Number.isNaN(a) !== Number.isNaN(b)) expect(Number.isNaN(a) ? b : a).toBeGreaterThan(BOISKO.szerokosc / 2 - 3);
        }
        poprzednia = o.klatki.at(-1)!;
      });
    }
  });

  it('przy każdym golu piłka jest w siatce właściwej bramki, a strzelec kopie ją z zasięgu', () => {
    let goli = 0;
    for (let i = 0; i < 40; i++) {
      przejdz(i, '4-4-2', (o, opis, st, z) => {
        const g = o.znaczniki.find((x) => x.zdarzenie.typ === 'gol');
        expect(z.some((x) => x.typ === 'gol')).toBe(!!g);
        if (!g) return;
        goli++;
        const k = kierunek(opis.druzyna, opis.drugaPolowa);
        const p = o.klatki[Math.round(g.t * OS.klatekNaSekunde)]!.pilka;
        expect(p[0] * k).toBeGreaterThan(BOISKO.dlugosc / 2);
        expect(Math.abs(p[2])).toBeLessThan(BOISKO.bramka / 2);
        expect(p[1]).toBeLessThan(BOISKO.wysokoscBramki);
        const strzal = o.akcje.find((a) => ['strzal', 'glowka', 'wolej'].includes(a.typ))!;
        const nr = numer(opis.druzyna, st.druzyny[opis.druzyna].zawodnicy.findIndex((q) => q.id === opis.strzelec));
        expect(strzal.kto).toBe(nr);
        const kl = o.klatki[Math.round(strzal.t * OS.klatekNaSekunde)]!;
        const dystans = Math.hypot(k * BOISKO.dlugosc / 2 - kl.ludzie[nr * 2]!, kl.ludzie[nr * 2 + 1]!);
        expect(dystans).toBeLessThan(36);
        expect(Math.hypot(kl.ludzie[nr * 2]! - kl.pilka[0], kl.ludzie[nr * 2 + 1]! - kl.pilka[2])).toBeLessThan(3);
      });
    }
    expect(goli).toBeGreaterThan(80);
  });

  it('nikt nie dostaje podania na spalonym, chyba że sędzia właśnie to gwiżdże', () => {
    let [podan, gwizdkow] = [0, 0];
    for (let i = 0; i < 40; i++) przejdz(i, FORMACJE[i % FORMACJE.length]!, (o, opis, st, z) => {
      const k = kierunek(opis.druzyna, opis.drugaPolowa);
      const zaLinia = (a: OsFazy['akcje'][number]): number => {
        const kl = o.klatki[Math.round(a.t * OS.klatekNaSekunde)]!;
        const rywale = Array.from({ length: NA_DRUZYNE }, (_, j) => kl.ludzie[numer(opis.druzyna ? 0 : 1, j) * 2]! * k).filter((x) => !Number.isNaN(x)).sort((x, y) => y - x);
        return kl.ludzie[a.do! * 2]! * k - Math.max(0, kl.pilka[0] * k, rywale[1]!);
      };
      const podania = o.akcje.filter((a) => a.do !== undefined && a.typ !== 'aut' && Math.floor(a.kto / NA_DRUZYNE) === opis.druzyna);
      const gwizdek = z.find((x) => x.typ === 'spalony');
      if (gwizdek) {
        gwizdkow++;
        const winny = numer(opis.druzyna, st.druzyny[opis.druzyna].zawodnicy.findIndex((q) => q.id === gwizdek.zawodnik));
        const ostatnie = podania.pop()!;
        expect(ostatnie.do).toBe(winny);
        expect(zaLinia(ostatnie)).toBeGreaterThan(0.5);
        expect(o.akcje.some((a) => a.typ === 'spalony' && a.kto === winny)).toBe(true);
        expect(['strzal', 'glowka', 'wolej'].some((t) => o.akcje.some((a) => a.typ === t))).toBe(false);
      }
      // Z rożnego spalonego nie ma.
      if (opis.typ !== 'rozny') for (const a of podania) { podan++; expect(zaLinia(a)).toBeLessThan(0.05); }
    });
    expect(podan).toBeGreaterThan(3000);
    expect(gwizdkow).toBeGreaterThan(60);
  });

  it('piłka za boczną linią wraca wyrzutem z autu, a w meczach widać każdy nowy ruch', () => {
    const ile = new Map<string, number>();
    for (let i = 0; i < 10; i++) {
      przejdz(i, '4-4-2', (o) => {
        for (const a of o.akcje) ile.set(a.typ, (ile.get(a.typ) ?? 0) + 1);

        for (const a of o.akcje.filter((x) => x.typ === 'aut')) {
          const kl = o.klatki[Math.round(a.t * OS.klatekNaSekunde)]!;
          expect(Math.abs(kl.ludzie[a.kto * 2 + 1]!)).toBeGreaterThan(BOISKO.szerokosc / 2 - 1);
          expect(kl.pilka[1]).toBeGreaterThan(2);
        }
      });
    }
    for (const typ of ['aut', 'zwod', 'klatka', 'wybicie', 'wolej', 'glowka']) expect(ile.get(typ) ?? 0, typ).toBeGreaterThan(9);
  });

  it('przy faulu winny jest przy nogach poszkodowanego', () => {
    let [fauli, daleko] = [0, 0];
    for (let i = 0; i < 20; i++) {
      przejdz(i, '4-4-2', (o) => {
        const u = o.akcje.find((a) => a.typ === 'upadek');
        const w = u && o.akcje.find((a) => a.typ === 'wslizg' && Math.abs(a.t - u.t) < 0.5);
        if (!u || !w) return;
        fauli++;
        const l = o.klatki[Math.round(w.t * OS.klatekNaSekunde)]!.ludzie;
        if (Math.hypot(l[u.kto * 2]! - l[w.kto * 2]!, l[u.kto * 2 + 1]! - l[w.kto * 2 + 1]!) > 2.5) daleko++;
      });
    }
    expect(fauli).toBeGreaterThan(300);
    expect(daleko / fauli).toBeLessThan(0.02);
  });

  it('formację da się rozpoznać z góry: linie są rozdzielone, a zawodnicy linii stoją obok siebie', () => {
    for (const f of FORMACJE) {
      const suma = Array.from({ length: 11 }, () => [0, 0]);
      let n = 0;
      // Jeden mecz to za mało: po wczesnej zmianie ustawienia zostaje z niego kilka faz.
      for (let i = 0; i < 10; i++) przejdz(i, f, (o, opis, st) => {
        if (st.druzyny[0].taktyka.formacja !== f || opis.boisko[0].some((x) => x < 0)) return;
        const k = kierunek(0, opis.drugaPolowa);
        const kl = o.klatki.at(-1)!;
        opis.boisko[0].forEach((idx, m) => { suma[m]![0]! += kl.ludzie[idx * 2]! * k; suma[m]![1]! += kl.ludzie[idx * 2 + 1]! * k; });
        n++;
      });
      const linia = (p: string) => MIEJSCA[f].map((q, m) => ({ q, u: suma[m]![0]! / n, v: suma[m]![1]! / n })).filter((x) => x.q === p);
      const sr = (p: string) => linia(p).reduce((a, x) => a + x.u, 0) / linia(p).length;
      expect(sr('OB') - sr('BR')).toBeGreaterThan(12);
      expect(sr('PO') - sr('OB')).toBeGreaterThan(9);
      expect(sr('NA') - sr('PO')).toBeGreaterThan(9);
      for (const p of ['OB', 'PO', 'NA']) {
        const v = linia(p).map((x) => x.v);
        for (let j = 1; j < v.length; j++) expect(v[j]! - v[j - 1]!).toBeGreaterThan(5);
      }
    }
  });
});

describe('transmisja', () => {
  it('w 100 meczach wynik na ekranie zgadza się z silnikiem, a przyszłość nie wycieka', () => {
    for (let i = 0; i < 100; i++) {
      const wzor = mecz(i);
      while (!wzor.koniec) krokMeczu(wzor);
      const t = new Transmisja(mecz(i), 0, i, i % 4 === 3);
      t.waznyTryb = i % 2 === 0;
      t.powtorki = i % 3 === 0;
      let kroki = 0;
      while (!t.koniec) {
        t.tik(0.37);
        const pokazane = t.zdarzenia.filter((z) => z.typ === 'gol').length;
        expect(t.wynik[0] + t.wynik[1]).toBe(pokazane);
        expect(t.zdarzenia.length).toBeLessThanOrEqual(t.stan.zdarzenia.length);
        if (++kroki > 6000) throw new Error('mecz się nie kończy');
      }
      expect(t.wynik).toEqual(wynikMeczu(wzor));
      expect(t.zdarzenia).toHaveLength(wzor.zdarzenia.length);
    }
  });

  it('pełny mecz trwa poniżej 9 i pół minuty, a ważne akcje około 100 sekund', () => {
    const czas = (wazne: boolean) => {
      let suma = 0;
      for (let i = 0; i < 20; i++) {
        const t = new Transmisja(mecz(i), 0, i);
        t.waznyTryb = wazne;
        t.powtorki = !wazne;
        while (!t.koniec) { t.tik(0.1); suma += 0.1; }
      }
      return suma / 20;
    };
    const [pelny, skrot] = [czas(false), czas(true)];
    console.log(`pełny mecz ${pelny.toFixed(0)} s, ważne akcje ${skrot.toFixed(0)} s`);
    expect(pelny).toBeGreaterThan(280);
    expect(pelny).toBeLessThan(560);
    expect(skrot).toBeGreaterThan(50);
    expect(skrot).toBeLessThan(130);
  });

  it('zmiana i korekta taktyki działają od następnej fazy', () => {
    const t = new Transmisja(mecz(4), 0, 4);
    while (t.sekunda < 2000) t.tik(0.5);
    const d = t.stan.druzyny[0];
    const [schodzi, wchodzi] = [d.zawodnicy[d.boisko[7]!]!.id, d.zawodnicy[d.lawka[2]!]!.id];
    const faza = t.fazaDecyzji;
    expect(t.zdecyduj({ zmiana: { schodzi, wchodzi } })).toBeNull();
    expect(t.zdecyduj({ zmiana: { schodzi, wchodzi } })).toContain('czeka');
    expect(t.zdecyduj({ taktyka: { nastawienie: 1 } })).toBeNull();
    t.doKonca();
    expect(t.zdarzenia.find((z) => z.typ === 'zmiana' && z.zawodnik === wchodzi)!.faza).toBe(faza);
    const wzor = mecz(4);
    while (!wzor.koniec) krokMeczu(wzor, t.decyzje);
    expect(t.wynik).toEqual(wynikMeczu(wzor));
  });
});

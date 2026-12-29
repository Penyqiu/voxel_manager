import { describe, expect, it } from 'vitest';
import { kariera, rozsadny } from '../../scripts/automat.ts';
import { ZNAKI, ZNAKI_GRACZA, ZNAKI_ID, ZNAKI_KLUBOW } from '../../src/content/herby.ts';
import { przebiegKasy } from '../../src/sim/club/finanse.ts';
import { wejscieDruzyn } from '../../src/sim/match/os.ts';
import { nowyMecz, rozegrajMecz } from '../../src/sim/match/silnik.ts';
import { osobaZNazwy, twarz } from '../../src/sim/model/twarz.ts';
import { miejsceKlubu, miejscaPoKolejkach } from '../../src/sim/season/tabela.ts';
import { mojKlub } from '../../src/sim/stan.ts';
import { Transmisja } from '../../src/state/transmisja.ts';
import { gra } from '../pomoc/gra.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';

const nowy = (seed: number, momenty = false) => nowyMecz(seed, 8, { ...strona(klubTestowy(seed, 40), true), ...(momenty && { momenty: true }) }, strona(klubTestowy(seed + 900, 40, 8, {}, 2)));

describe('herby i twarze', () => {
  it('każdy z 80 klubów ma własny znak', () => {
    const s = gra('herby');
    // Klub gracza zajmuje miejsce jednego z klubów świata i wybiera znak sam.
    const obce = s.kluby.filter((k) => k.id !== s.klubGracza).map((k) => ZNAKI_KLUBOW[k.nazwa]);
    expect(obce.every((z) => z !== undefined && ZNAKI[z])).toBe(true);
    expect(new Set(obce).size).toBe(obce.length);
    expect(ZNAKI_GRACZA.every(([z]) => ZNAKI_ID.includes(z))).toBe(true);
  });
  it('twarz jest stała, starzeje się i bywa bardzo różna', () => {
    const wyglad = osobaZNazwy('ktoś').wyglad;
    expect(twarz({ id: 5, wiek: 20, wyglad })).toEqual(twarz({ id: 5, wiek: 20, wyglad }));
    expect(twarz({ id: 5, wiek: 20, wyglad }).zmarszczki).toBe(false);
    expect(twarz({ id: 5, wiek: 60, wyglad }).zmarszczki).toBe(true);
    const wszystkie = Object.values(gra('twarze').zawodnicy).map((z) => twarz(z));
    expect(new Set(wszystkie.map((t) => t.fryzura)).size).toBeGreaterThanOrEqual(7);
    expect(new Set(wszystkie.map((t) => t.zarost)).size).toBeGreaterThanOrEqual(5);
  });
});

describe('dane wykresów', () => {
  it('mapa strzałów zgadza się ze statystykami meczu', () => {
    for (let i = 0; i < 30; i++) {
      const st = rozegrajMecz(nowy(i), []);
      for (const d of [0, 1] as const) {
        const strzaly = st.przebieg.strzaly.filter((x) => x.druzyna === d);
        expect(strzaly).toHaveLength(st.druzyny[d].staty.strzaly);
        expect(strzaly.filter((x) => x.wynik === 'gol')).toHaveLength(st.druzyny[d].staty.gole);
      }
    }
  });
  it('kasa i miejsca kończą się tym, co widać teraz', () => {
    let tygodni = 0;
    kariera({
      seed: 'wykresy', gracz: rozsadny, sezony: 1,
      poTygodniu: (s) => {
        tygodni++;
        expect(przebiegKasy(s).at(-1)!.saldo).toBe(mojKlub(s).saldo);
        const m = miejscaPoKolejkach(s, s.klubGracza).at(-1);
        if (m) expect(m.miejsce).toBe(miejsceKlubu(s, s.klubGracza));
      },
    });
    expect(tygodni).toBeGreaterThan(18);
  });
});

describe('oprawa telewizyjna', () => {
  it('drużyny wychodzą w całości i nie zmieniają wyniku', () => {
    const os = wejscieDruzyn(nowy(3));
    const koniec = os.klatki.at(-1)!.ludzie;
    expect([...koniec].filter((x, i) => i % 2 === 0 && !Number.isNaN(x)).length).toBeGreaterThanOrEqual(22);
    expect(os.dlugosc).toBeLessThan(10);
    const wynik = (wejscie: boolean) => {
      const t = new Transmisja(nowy(3), 0, 1);
      if (wejscie) { t.pokazWejscie(); expect(t.wejscie).not.toBeNull(); for (let i = 0; i < 200 && t.wejscie; i++) t.tik(0.1); expect(t.wejscie).toBeNull(); }
      t.doKonca();
      return t.zdarzenia;
    };
    expect(wynik(true)).toEqual(wynik(false));
  });
  it('wejście da się pominąć', () => {
    const t = new Transmisja(nowy(4), 0, 1);
    t.pokazWejscie();
    t.pomin();
    expect(t.wejscie).toBeNull();
  });
  it('gdy trener wybiera miejsce rzutu, strzelec i bramkarz już stoją', () => {
    for (let ziarno = 0; ziarno < 60; ziarno++) {
      const t = new Transmisja(nowy(ziarno, true), 0, 1);
      t.zMomentami = false; t.zRzutami = true;
      for (let i = 0; i < 4000 && !t.koniec && !t.rzut; i++) t.tik(0.5);
      if (!t.rzut) continue;
      const w = t.widok();
      expect(w.os?.czeka).toBe(true);
      expect(w.os?.zza).toBeDefined();
      expect([...w.ludzie].filter((x) => !Number.isNaN(x)).length).toBeGreaterThan(40);
      return;
    }
    throw new Error('Żaden mecz nie miał rzutu do wyboru.');
  });
});

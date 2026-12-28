import { proba, type WynikProby, type ZadanieProby } from '../../scripts/proby.ts';
import { bledySwiata, symulujSwiat, type WynikSwiata, type ZadanieSwiata } from '../../scripts/swiat.ts';
import { kariera, rozsadny } from '../../scripts/automat.ts';
import { obslugujZadania } from '../../scripts/rownolegle.ts';
import { bledySkladu } from '../../src/sim/season/tydzien.ts';
import { mojKlub, mojaKadra } from '../../src/sim/stan.ts';
import type { StanGry } from '../../src/sim/model/typy.ts';

export type Zadanie =
  | ({ rodzaj: 'proba' } & ZadanieProby)
  | ({ rodzaj: 'swiat' } & ZadanieSwiata)
  | { rodzaj: 'niezmienniki'; seed: string; sezony: number };
export interface WynikNiezmiennikow { bledy: string[]; sezonow: number; megabajty10: number }
export type Wynik = WynikProby | WynikSwiata | WynikNiezmiennikow;

/** Automat gra pełne sezony, a po każdym tygodniu sprawdzamy, czy nic się nie rozjechało. */
function niezmienniki(seed: string, sezony: number): WynikNiezmiennikow {
  const bledy: string[] = [];
  let megabajty10 = 0;
  const s = kariera({
    seed, sezony, gracz: (x, r) => {
      rozsadny(x, r);
      const b = bledySkladu(x);
      if (b.length) bledy.push(`${x.sezon.rok}/${x.sezon.tydzien}: ${b[0]}`);
    },
    poTygodniu: (x: StanGry) => {
      const gdzie = `${x.sezon.rok}/${x.sezon.tydzien}`;
      const k = mojKlub(x);
      const suma = x.transakcje.reduce((a, t) => a + t.kwota, 0);
      if (suma !== k.saldo) bledy.push(`${gdzie}: transakcje ${suma}, saldo ${k.saldo}`);
      const z = mojaKadra(x);
      if (z.length < 14 || z.length > 26 || !z.some((q) => q.pozycja === 'BR')) bledy.push(`${gdzie}: kadra gracza ${z.length}`);
      if (!Number.isInteger(k.saldo)) bledy.push(`${gdzie}: saldo niecałkowite`);
      if (x.sezon.tydzien === 0) bledy.push(...bledySwiata(x).map((b) => `${gdzie}: ${b}`));
    },
    poSezonie: (x) => { if (x.kariera.length === 10) megabajty10 = new TextEncoder().encode(JSON.stringify(x)).length / 1e6; },
  });
  return { bledy, sezonow: s.kariera.length, megabajty10 };
}

obslugujZadania(import.meta.url, (z: Zadanie): Wynik =>
  z.rodzaj === 'proba' ? proba(z) : z.rodzaj === 'swiat' ? symulujSwiat(z) : niezmienniki(z.seed, z.sezony));

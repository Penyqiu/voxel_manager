import { ROZBUDOWY } from '../../config/klub.ts';
import { KLUBOW_W_LIDZE, TYGODNI } from '../../config/ligi.ts';
import type { StanGry, Zawodnik } from '../model/typy.ts';
import { jestZawodowa } from '../model/generator.ts';
import { kolejkaTygodnia, mojKlub, tydzienBezwzgledny } from '../stan.ts';
import { prognoza, type Prognoza } from './prognoza.ts';
import { oplataWypozyczenia, powrotZWypozyczenia } from './wypozyczenia.ts';

/** Zmiana w kasie przed podjęciem decyzji: kwota od razu i pensja za cały sezon. Wydatki są ujemne. */
export interface Zmiana { teraz?: number; rocznie?: number }

/** Prognoza salda przed decyzją i po niej. Pensje idą w ratach, więc liczy się tylko reszta sezonu. */
export function coJesli(s: StanGry, { teraz = 0, rocznie = 0 }: Zmiana): { przed: number; po: number } {
  const przed = prognoza(s, mojKlub(s)).saldo;
  return { przed, po: przed + Math.round(teraz + (rocznie * (TYGODNI - s.sezon.tydzien)) / TYGODNI) };
}

/** Wypożyczenie: opłata i pensja tylko do dnia powrotu. */
export const kosztWypozyczenia = (s: StanGry, z: Zawodnik): number => {
  const pensja = jestZawodowa(mojKlub(s).poziom) ? z.kontrakt.pensja : 0;
  return oplataWypozyczenia(s, z) + (pensja * (powrotZWypozyczenia(s) - tydzienBezwzgledny(s))) / TYGODNI;
};

const zTrybun = (p: Prognoza): number => p.pozycje.filter((x) => /^(Bilety|Czynsz)/.test(x.opis)).reduce((a, x) => a + x.kwota, 0);

/** Następna rozbudowa: ile zmieni w tym sezonie i ile przyniesie w pełnym sezonie tej samej ligi. */
export function coJesliBudowa(s: StanGry): { przed: number; po: number; rocznie: number } | null {
  const k = mojKlub(s);
  const r = ROZBUDOWY[k.stadion];
  if (!r) return null;
  const teraz = prognoza(s, k);
  const domowe = s.sezon.mecze.filter((m) => m.dom === k.id && !m.wynik);
  let naMecz = 0;
  if (domowe.length) naMecz = (zTrybun(prognoza(s, { ...k, stadion: k.stadion + 1 })) - zTrybun(teraz)) / domowe.length;
  let poBudowie = 0;
  for (let t = s.sezon.tydzien + r.tygodnie; t < TYGODNI; t++) if (domowe.some((m) => m.kolejka === kolejkaTygodnia(t))) poBudowie++;
  return { przed: teraz.saldo, po: teraz.saldo - r.koszt + Math.round(naMecz * poBudowie), rocznie: Math.round(naMecz * (KLUBOW_W_LIDZE - 1)) };
}

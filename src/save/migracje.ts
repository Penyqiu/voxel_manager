import { WERSJA_ZAPISU } from '../sim/gra.ts';

type Surowy = Record<string, unknown>;

/** Migracja o numerze n zamienia zapis w wersji n na wersję n + 1. */
export const MIGRACJE: Record<number, (s: Surowy) => Surowy> = {};

export class BladZapisu extends Error {}

export function migruj(dane: unknown): Surowy {
  if (typeof dane !== 'object' || dane === null || typeof (dane as Surowy).wersja !== 'number') {
    throw new BladZapisu('To nie jest zapis gry B-klasa.');
  }
  let s = dane as Surowy;
  if ((s.wersja as number) > WERSJA_ZAPISU) throw new BladZapisu('Zapis pochodzi z nowszej wersji gry. Odśwież stronę.');
  while (s.wersja !== WERSJA_ZAPISU) {
    const m = MIGRACJE[s.wersja as number];
    if (!m) throw new BladZapisu(`Nie umiem odczytać zapisu w wersji ${String(s.wersja)}.`);
    s = { ...m(s), wersja: (s.wersja as number) + 1 };
  }
  return s;
}

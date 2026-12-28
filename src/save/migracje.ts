import { WERSJA_ZAPISU } from '../sim/gra.ts';
import { charakterZId } from '../sim/model/zawodnik.ts';

type Surowy = Record<string, unknown>;

/** Migracja o numerze n zamienia zapis w wersji n na wersję n + 1. */
export const MIGRACJE: Record<number, (s: Surowy) => Surowy> = {
  // Charaktery, derby, puchar, akademia i rozwój trenera. Puchar rusza od następnego sezonu, a rywala wyznacza najbliższy tydzień.
  1: (s) => ({
    ...s,
    zawodnicy: Object.fromEntries(Object.entries((s.zawodnicy ?? {}) as Record<string, Surowy>).map(([id, z]) => [id, { ...z, charakter: charakterZId(Number(id)) }])),
    puchar: null, puchary: [], derby: { rywal: 0, bilanse: {}, serie: {} }, relacje: [], poRozmowie: false, tony: [],
    akademia: [], podOpieka: [], trener: { punkty: ((s.kariera ?? []) as unknown[]).length, umiejetnosci: [] },
  }),
};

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

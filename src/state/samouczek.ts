import { SAMOUCZEK } from '../content/samouczek.ts';
import type { StanGry } from '../sim/model/typy.ts';
import { meczGracza } from '../sim/season/tydzien.ts';
import type { Ekran } from './krok.ts';

/** Numer kroku po zakończeniu albo wyłączeniu samouczka. */
export const SAMOUCZEK_KONIEC = SAMOUCZEK.length;

/** Warunek przejścia dalej dla każdego kroku. Kroki bez warunku kończy przycisk „Rozumiem”. */
const GOTOWE: Partial<Record<(typeof SAMOUCZEK)[number]['id'], (s: StanGry, e: Ekran) => boolean>> = {
  start: (_, e) => e === 'kadra',
  kadra: (_, e) => e === 'taktyka',
  taktyka: (_, e) => e === 'trening',
  lato: (s) => meczGracza(s) !== undefined,
  mecz: (s) => s.raport !== null,
};

export function postepSamouczka(s: StanGry, ekran: Ekran): StanGry {
  let n = s.samouczek;
  while (n < SAMOUCZEK_KONIEC && GOTOWE[SAMOUCZEK[n]!.id]?.(s, ekran)) n++;
  return n === s.samouczek ? s : { ...s, samouczek: n };
}

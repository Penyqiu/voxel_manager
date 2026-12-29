import { ODSLONY, type Odslona } from '../../config/odslony.ts';
import { NOWE_FUNKCJE } from '../../content/odslony.ts';
import type { StanGry } from '../model/typy.ts';
import { wiadomosc } from '../stan.ts';

/** Po pierwszym sezonie albo na życzenie gracza widać wszystko. */
const wszystko = (s: StanGry): boolean => s.odsloniete || s.archiwum.length > 0;

export const widac = (s: StanGry, co: Odslona): boolean => wszystko(s) || s.sezon.tydzien >= ODSLONY[co];
export const widacEkran = (s: StanGry, ekran: string): boolean => !(ekran in ODSLONY) || widac(s, ekran as Odslona);
/** Czy ta część gry pojawiła się właśnie w tym tygodniu. */
export const nowosc = (s: StanGry, ekran: string): boolean => !wszystko(s) && ekran in ODSLONY && ODSLONY[ekran as Odslona] === s.sezon.tydzien;
export const cosUkryte = (s: StanGry): boolean => !wszystko(s) && Object.values(ODSLONY).some((t) => t > s.sezon.tydzien);

export function tydzienOdslon(s: StanGry): void {
  if (wszystko(s)) return;
  for (const co of Object.keys(ODSLONY) as Odslona[]) if (ODSLONY[co] === s.sezon.tydzien) wiadomosc(s, NOWE_FUNKCJE[co]);
}

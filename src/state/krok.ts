import { bledySkladu, meczGracza } from '../sim/season/tydzien.ts';
import type { StanGry } from '../sim/model/typy.ts';

export type Ekran =
  | 'menu' | 'nowa' | 'zapisy' | 'ustawienia' | 'klub' | 'kadra' | 'taktyka' | 'trening' | 'mecz' | 'raport'
  | 'liga' | 'transfery' | 'finanse' | 'stadion' | 'historia' | 'juniorzy' | 'trener' | 'sztab' | 'hala';

export interface Krok {
  typ: 'przelom' | 'zdarzenie' | 'oferty' | 'sklad' | 'mecz' | 'tydzien' | 'koniec';
  /** Ekran, na którym gracz podejmuje decyzję. */
  ekran: Ekran;
  /** Napis na przycisku „Dalej”. */
  napis: string;
  /** Dlaczego nie da się iść dalej bez decyzji. Puste, gdy droga wolna. */
  powod: string;
}

/** Jedyna odpowiedź na pytanie „co teraz”: wymagane decyzje w stałej kolejności, na końcu mecz albo tydzień. */
export function nastepnyKrok(s: StanGry): Krok {
  if (s.koniecGry) return { typ: 'koniec', ekran: 'klub', napis: 'Koniec kariery', powod: 'Ta kariera się skończyła.' };
  if (s.ekrany.length) return { typ: 'przelom', ekran: 'klub', napis: 'Dalej', powod: '' };
  if (s.zdarzenie) return { typ: 'zdarzenie', ekran: 'klub', napis: 'Rozstrzygnij zdarzenie', powod: 'Czeka zdarzenie. Wybierz jedną z odpowiedzi.' };
  if (s.oferty.length) return { typ: 'oferty', ekran: 'transfery', napis: 'Odpowiedz na ofertę', powod: 'Klub czeka na odpowiedź w sprawie zawodnika.' };
  if (!meczGracza(s)) return { typ: 'tydzien', ekran: 'klub', napis: 'Zakończ tydzień', powod: '' };
  const [blad] = bledySkladu(s);
  if (blad) return { typ: 'sklad', ekran: 'taktyka', napis: 'Popraw skład', powod: blad };
  return { typ: 'mecz', ekran: 'mecz', napis: 'Zagraj mecz', powod: '' };
}

import type { Kraj, Poziom } from '../sim/model/typy.ts';

/** Jedna liga w kraju, na poziomie polskiej ligi o tej samej sile i tych samych pieniądzach. Dzięki temu nie trzeba osobnego balansu. */
export const POZIOM_KRAJU: Record<Kraj, Poziom> = {
  slowacja: 7, czechy: 6, norwegia: 5, szkocja: 4, niemcy: 3, turcja: 2, wlochy: 1, hiszpania: 1,
};

/** Siła klubu względem średniej ligi: stała marka i forma sezonu. */
export const SILA_ZAGRANICY = { marka: 3, sezon: 1.6, najwyzej: 4.5 };
/** Gole w ligach liczonych w tle. */
export const GOLE_W_TLE = { srednio: 1.3, dom: 1.15, naPunkt: 0.045 };

/** Propozycje pracy po zakończonym sezonie. */
export const OFERTY_PO_SEZONIE = {
  najwyzej: 3,
  /** Szansa pierwszej propozycji: podstawa zależna od oceny zarządu i dodatek za renomę. Każda następna jest mniej pewna. */
  podstawa: { spelniony: 0.4, niespelniony: 0.12, wyraznieNiespelniony: 0 }, renoma: 0.5, nastepna: 0.75,
  /** Od tej renomy słyszą o nas za granicą. */
  zagranicaOd: 25, zagranica: 0.5,
  /** Za granicę można pójść także do klubu trochę słabszego. */
  slabszyOd: 4,
  /** Czołowe kluby z innego kraju dzwonią, nawet gdy nasz zespół jest mocniejszy. */
  czolowka: 3,
  mnoznik: { kraj: [1.1, 1.5], zagranica: [1.25, 1.7] } as const,
};

/** Od jakich zmian zawodnik trafia do tygodniowego skrótu. */
export const SKROT = { forma: 0.25, osob: 5, morale: 6 };

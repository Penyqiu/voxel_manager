import type { Kraj, Poziom } from '../sim/model/typy.ts';

/** Najwyższa liga kraju, na poziomie polskiej ligi o tej samej sile i tych samych pieniądzach. Druga liga jest o jeden poziom niżej. Dzięki temu nie trzeba osobnego balansu. */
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

/** Znajomość języka od 0 do 100. Poniżej `slabo` w szatni zdarzają się nieporozumienia. */
export const JEZYK = {
  start: { slowacja: 55, czechy: 50, norwegia: 10, szkocja: 25, niemcy: 20, turcja: 5, wlochy: 15, hiszpania: 15 } as Record<Kraj, number>,
  /** Przyrost na tydzień: z samego życia i z lekcjami. */
  tydzien: 1, lekcja: 2.5,
  /** Tygodniowy koszt lekcji jako część rocznej pensji trenera. */
  koszt: 0.006,
  slabo: 60, dobrze: 85,
  /** Jaka część dobrego skutku rozmowy w przerwie dociera do drużyny bez znajomości języka. */
  bezSlow: 0.4,
  wydarzenie: 0.3,
  /** Co ile tygodni miejscowa gazeta drukuje własną wiadomość. */
  naglowek: 4,
};

/** Granice losu dla pogody: słońce, potem chmury, reszta to deszcz. Od `zima` pada zimą śnieg. */
export const KLIMAT: Record<Kraj, { slonce: number; chmury: number; zima: number; pozny: number }> = {
  slowacja: { slonce: 0.42, chmury: 0.75, zima: 0.4, pozny: 0.85 },
  czechy: { slonce: 0.4, chmury: 0.75, zima: 0.5, pozny: 0.95 },
  norwegia: { slonce: 0.25, chmury: 0.6, zima: 0.2, pozny: 0.7 },
  szkocja: { slonce: 0.15, chmury: 0.45, zima: 0.8, pozny: 1 },
  niemcy: { slonce: 0.4, chmury: 0.75, zima: 0.6, pozny: 0.97 },
  turcja: { slonce: 0.65, chmury: 0.85, zima: 1, pozny: 1 },
  wlochy: { slonce: 0.65, chmury: 0.85, zima: 1, pozny: 1 },
  hiszpania: { slonce: 0.75, chmury: 0.9, zima: 1, pozny: 1 },
};

/** Rozmowa o warunkach pracy. Każde życzenie ma cenę w punktach, a prezes zgadza się do swojej granicy. */
export const NEGOCJACJE = {
  /** Dodatek do pensji i jednorazowy budżet jako część przychodu ligi, z ceną każdego stopnia. */
  pensja: [0, 0.15, 0.3, 0.5], budzet: [0, 0.03, 0.06, 0.1], cena: [0, 1, 2.2, 3.6],
  /** O tyle miejsc można przesunąć cel zarządu. Łatwiejszy kosztuje, trudniejszy zjednuje prezesa. */
  cel: 2, latwiej: 1.8, trudniej: 1.5, celOd: 2, celDo: 8,
  /** Granica: podstawa, renoma i to, jak bardzo klub nas chce. */
  granica: { podstawa: 0.6, renoma: 3.2, chec: 1.6 },
  prob: 3,
  /** Życzenia tak dalekie od granicy kończą rozmowę od razu. */
  obraza: 3.5,
};

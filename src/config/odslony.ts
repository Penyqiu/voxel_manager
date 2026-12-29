/** W pierwszym sezonie kariery trudniejsze ekrany i panele pojawiają się od tego tygodnia. */
export const ODSLONY = {
  sponsorzy: 1, transfery: 1, oboz: 2, finanse: 3, sasiedzi: 3, trener: 4, organizacja: 4, stadion: 5, odprawa: 6, stale: 7, sztab: 8, zadania: 9, juniorzy: 10, okolica: 11, historia: 12,
} as const;
export type Odslona = keyof typeof ODSLONY;

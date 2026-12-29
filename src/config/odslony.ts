/** W pierwszym sezonie kariery trudniejsze ekrany i panele pojawiają się od tego tygodnia. */
export const ODSLONY = {
  transfery: 1, finanse: 3, trener: 4, stadion: 5, odprawa: 6, stale: 7, sztab: 8, zadania: 9, juniorzy: 10, historia: 12,
} as const;
export type Odslona = keyof typeof ODSLONY;

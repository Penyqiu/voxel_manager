import type { Cecha, Charakter, Pozycja } from '../sim/model/typy.ts';

/** Udział cech w ogólnej sile na pozycji. Każdy wiersz sumuje się do 1. */
export const WAGI: Record<Pozycja, Partial<Record<Cecha, number>>> = {
  BR: { bramkarstwo: 0.85, podania: 0.05, wytrzymalosc: 0.1 },
  OB: { obrona: 0.5, szybkosc: 0.25, podania: 0.1, technika: 0.05, wytrzymalosc: 0.1 },
  PO: { podania: 0.35, technika: 0.3, obrona: 0.15, szybkosc: 0.1, wytrzymalosc: 0.1 },
  NA: { strzal: 0.45, szybkosc: 0.25, technika: 0.25, wytrzymalosc: 0.05 },
};

/** O ile cecha odbiega od siły zawodnika na danej pozycji. */
export const PROFIL: Record<Pozycja, Record<Cecha, number>> = {
  BR: { szybkosc: -14, technika: -16, podania: -8, strzal: -26, obrona: -14, bramkarstwo: 1, wytrzymalosc: -4 },
  OB: { szybkosc: -1, technika: -8, podania: -5, strzal: -14, obrona: 3, bramkarstwo: -30, wytrzymalosc: 1 },
  PO: { szybkosc: -1, technika: 1, podania: 2, strzal: -6, obrona: -5, bramkarstwo: -30, wytrzymalosc: 2 },
  NA: { szybkosc: 1, technika: -1, podania: -6, strzal: 2, obrona: -16, bramkarstwo: -30, wytrzymalosc: -2 },
};

export const KADRA = {
  /** Skład nowej kadry na pozycjach. */
  uklad: { BR: 2, OB: 7, PO: 7, NA: 4 } as Record<Pozycja, number>,
  minimum: 14,
  minimumAI: 16,
  maksimum: 26,
  docelowa: 20,
  minBramkarzy: 2,
  rozrzutCech: 4,
  /** Kary do cech za grę poza główną pozycją. */
  poboczna: 0.9,
  obca: 0.75,
};

export const ROZWOJ = {
  /** Tygodniowy przyrost cechy przy pełnym dystansie do potencjału. */
  tempo: 0.8,
  /** Przy tym dystansie do potencjału rozwój jest pełny. */
  dystans: 10,
  /** Mnożnik wieku: pierwszy próg, w którym wiek <= `do`. */
  wiek: [
    { do: 19, x: 1.15 }, { do: 23, x: 1 }, { do: 26, x: 0.5 }, { do: 30, x: 0.25 }, { do: 60, x: 0.08 },
  ],
  /** Tygodniowy spadek od danego wieku. */
  spadekOd: 31,
  spadekSzybkosci: 0.055,
  spadekReszty: 0.022,
  /** Każdy rok po `spadekOd` zwiększa spadek o tę część. */
  spadekNaRok: 0.22,
  /** Udział rozwoju bez gry; reszta zależy od minut w ostatnim meczu. */
  bezGry: 0.55,
};

export const TRENING = {
  kondycja: { cechy: { wytrzymalosc: 1, szybkosc: 0.6 }, koszt: 14, morale: 0 },
  technika: { cechy: { technika: 0.9, podania: 0.9 }, koszt: 8, morale: 0 },
  atak: { cechy: { strzal: 1.3, technika: 0.2 }, koszt: 8, morale: 0 },
  obrona: { cechy: { obrona: 1, bramkarstwo: 1.1 }, koszt: 8, morale: 0 },
  taktyka: { cechy: { podania: 0.3 }, koszt: 3, morale: 0 },
  stale: { cechy: { strzal: 0.35, podania: 0.35 }, koszt: 5, morale: 0 },
  luz: { cechy: {}, koszt: -12, morale: 4 },
} as const satisfies Record<string, { cechy: Partial<Record<Cecha, number>>; koszt: number; morale: number }>;

/** Każdy trening rozwija też wszystkie ważne cechy w tym ułamku. */
export const TRENING_OGOLNY = 0.22;
export const ZGRANIE = 1.5;

export const STAN = {
  regeneracja: 34,
  regeneracjaWytrzymalosc: 0.16,
  regeneracjaSzatnia: 5,
  /** Ruch morale po meczu. */
  wygrana: 4,
  porazka: -4,
  remis: 0,
  graWSkladzie: 1.5,
  lawka: -1.2,
  /** Tygodniowy powrót do środka. */
  powrot: 0.06,
  /** Maksymalny wpływ na cechy. */
  wplywMorale: 0.05,
  wplywFormy: 0.05,
  sredniaOcena: 6.2,
};

export const CHARAKTER = {
  wagi: { zwykly: 40, lider: 8, len: 11, awanturnik: 11, wrazliwy: 11, dusza: 9, ambitny: 10 } as Record<Charakter, number>,
  rozwoj: { len: 0.8, ambitny: 1.15 } as Partial<Record<Charakter, number>>,
  /** O tyle rzadziej leń przychodzi na trening. */
  len: 0.12,
  /** Tygodniowe morale drużyny z liderem albo duszą towarzystwa w kadrze. */
  szatnia: 0.3,
  /** Mnożnik zmian morale po meczu u wrażliwych i żalu za ławkę u ambitnych. */
  wrazliwy: 1.5,
  ambitny: 2,
};

export const RELACJE = {
  klotnia: 0.05,
  klotniaAwanturnik: 0.09,
  przyjazn: 0.05,
  /** Najwięcej więzi jednego typu naraz. */
  najwiecej: 3,
  samaMija: 0.04,
  zgoda: 0.4,
  zgodaLider: 0.2,
  zgodaMediator: 0.3,
  odejsciePrzyjaciela: -8,
  odejscieWroga: 4,
  rozmowa: 7,
};

export const ODEJSCIA = {
  /** Wiek, od którego zawodnik może zakończyć karierę, i szansa rosnąca co rok. */
  odWieku: 33,
  szansa: 0.18,
  naRok: 0.16,
  najpozniej: 39,
};

export const JUNIORZY = {
  min: 2,
  max: 4,
  wiekMin: 16,
  wiekMax: 18,
  /** O ile słabszy od średniej ligi jest typowy junior w chwili przyjścia. */
  slabszy: 9,
  rozrzut: 3.5,
  /** Średni zapas potencjału ponad siłę. */
  zapas: 12.5,
  rozrzutZapasu: 4,
  /** Akademia klubu gracza. */
  miejsc: 8,
  podOpieka: 2,
  naStart: 3,
  odchodziOd: 20,
  cenaSprzedazy: 0.5,
};

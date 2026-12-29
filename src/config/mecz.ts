import type { Charakter, Formacja, Okrzyk, Pozycja, Suwak, Ton } from '../sim/model/typy.ts';

/** Punkty siły dodawane do kroków. Pojedyncze ustawienie zmienia krok o najwyżej 4. */
export interface Kroki {
  posiadanie: number;
  rozegranie: number;
  atak: number;
  strzal: number;
  obrRozegrania: number;
  obrAtaku: number;
  obrStrzalu: number;
}
export interface Ustawienie extends Partial<Kroki> {
  /** Mnożnik zmęczenia. */
  zmeczenie?: number;
  /** Mnożnik długości fazy: mniej znaczy więcej faz. */
  czas?: number;
  /** Premia rywala do kontrataku po nieudanym ataku. */
  kontra?: number;
}

export const MECZ = {
  sekund: 5400,
  sekundNaFaze: 45,
  k: 0.02,
  gospodarz: 2,
  rozegranie: 0.6,
  atak: 0.43,
  /** Wartości kroków w golach, do raportu o przyczynach. */
  wartosc: { posiadanie: 0.05, rozegranie: 0.055, atak: 0.15, strzal: 1 },
  /** Przy pudle i obronie: jak dzielą się strzały niezakończone golem. */
  celnyBezGola: 0.31,
  zablokowany: 0.22,
  roznyPoStrzale: 0.42,
  karny: 0.75,
  karnychWSerii: 5,
  faul: 0.175,
  faulWAtaku: 0.11,
  faulWolny: 0.4,
  faulKarny: 0.045,
  zolta: 0.16,
  /** Zawodnik z żółtą kartką fauluje rzadziej. */
  ostroznosc: 0.35,
  czerwona: 0.003,
  /** Na fazę, dla obu drużyn razem. */
  kontuzja: 0.0038,
  zmeczenie: 0.29,
  zmeczenieBramkarza: 0.35,
  odpoczynekWPrzerwie: 6,
  progKondycji: 70,
  spadekPrzy40: 0.2,
  najwiekszySpadek: 0.32,
  /** Strata punktów w każdym kroku za brakującego zawodnika. */
  brakZawodnika: 4,
  zmian: 5,
  lawka: 7,
  minZawodnikow: 7,
  przeliczCo: 4,
  strzelcy: { gra: { BR: 0, OB: 0.5, PO: 2.4, NA: 6 }, rozny: { BR: 0, OB: 2.4, PO: 1.3, NA: 3 } } as Record<'gra' | 'rozny', Record<Pozycja, number>>,
  pauzaPoZoltych: 4,
};

export const MIEJSCA: Record<Formacja, readonly Pozycja[]> = {
  '4-4-2': ['BR', 'OB', 'OB', 'OB', 'OB', 'PO', 'PO', 'PO', 'PO', 'NA', 'NA'],
  '4-3-3': ['BR', 'OB', 'OB', 'OB', 'OB', 'PO', 'PO', 'PO', 'NA', 'NA', 'NA'],
  '5-3-2': ['BR', 'OB', 'OB', 'OB', 'OB', 'OB', 'PO', 'PO', 'PO', 'NA', 'NA'],
};

export const FORMACJA: Record<Formacja, Ustawienie> = {
  '4-4-2': { posiadanie: 1 },
  '4-3-3': { atak: 4, strzal: 1, posiadanie: -1.5, obrAtaku: -2.5 },
  '5-3-2': { obrAtaku: 4, obrStrzalu: 1, posiadanie: -1, atak: -2.5 },
};
export const PRESSING: Record<Suwak, Ustawienie> = {
  '-1': { obrRozegrania: -3, obrAtaku: 2.5, zmeczenie: 0.85 },
  0: {},
  1: { obrRozegrania: 4, obrAtaku: -1.5, zmeczenie: 1.18 },
};
export const TEMPO: Record<Suwak, Ustawienie> = {
  '-1': { rozegranie: 2, atak: -2, czas: 1.07, zmeczenie: 0.96 },
  0: {},
  1: { rozegranie: -2.5, atak: 2.5, czas: 0.93, zmeczenie: 1.04 },
};
export const NASTAWIENIE: Record<Suwak, Ustawienie> = {
  '-1': { atak: -4, obrAtaku: 3, kontra: -1 },
  0: {},
  1: { atak: 4, obrAtaku: -2, kontra: 2.5 },
};

export const KONTRA = 2;

/** Okrzyki z ławki: każdy pomaga w jednym i kosztuje w drugim. */
export const OKRZYK = {
  naMecz: 3,
  trwa: 600,
  przerwa: 900,
  naprzod: { atak: 7, strzal: 2, obrAtaku: -4, kontra: 2, czas: 0.86, zmeczenie: 1.6 } as Ustawienie,
  faulowac: { obrRozegrania: 2.5, obrAtaku: 2, posiadanie: -1 } as Ustawienie,
  czas: { czas: 1.45, atak: -3 } as Ustawienie,
  /** Mnożniki przy „Faulować!”. */
  faule: 1.8,
  kartki: 1.6,
  /** Strata reputacji za każdą grę na czas. */
  reputacja: -1,
};
export const USTAWIENIE_OKRZYKU: Record<Okrzyk, Ustawienie> = { naprzod: OKRZYK.naprzod, faulowac: OKRZYK.faulowac, czas: OKRZYK.czas };

/**
 * Rozmowa w przerwie: zmiana cech zawodnika w procentach na drugą połowę.
 * Wynik do przerwy: wysokie prowadzenie, prowadzenie, remis, strata gola, wysoka strata.
 */
export const ROZMOWA = {
  wynik: {
    spokojna: [0, 0.5, 1.5, 1, 2],
    ostra: [-1, -0.5, 1.5, 3, 0.5],
    zart: [2, 2, 0.5, -1.5, -2],
  } as Record<Ton, readonly [number, number, number, number, number]>,
  charakter: {
    spokojna: { wrazliwy: 1.5, awanturnik: -1, len: -1.5 },
    ostra: { len: 2, awanturnik: -2, wrazliwy: -3.5, ambitny: 1 },
    zart: { dusza: 1.5, ambitny: -1.5, wrazliwy: 1 },
  } as Record<Ton, Partial<Record<Charakter, number>>>,
  /** Dodatek dla zawodników o morale poniżej 40 i powyżej 60. */
  slabeMorale: { spokojna: 1, ostra: -1.5, zart: 0.5 } as Record<Ton, number>,
  dobreMorale: { spokojna: 0, ostra: 0.5, zart: 0.5 } as Record<Ton, number>,
  /** Lider w szatni łagodzi złe reakcje, powtarzany ton słabnie, motywator wzmacnia dobre reakcje. */
  lider: 0.5,
  powtorka: 0.4,
  motywator: 1.5,
};

/** Jaka część pudeł obija słupek albo poprzeczkę. To tylko opis pudła: wynik i statystyki się nie zmieniają. */
export const SLUPEK = { czesc: 0.12, poprzeczka: 0.4 };

/** Jaka część ataków straconych bez kontry kończy się spalonym: zależnie od linii broniących i pośpiechu atakujących. */
export const SPALONY = { linia: { '-1': 0.05, 0: 0.12, 1: 0.24 } as Record<Suwak, number>, tempo: 0.25, nastawienie: 0.25 };

/**
 * Linia obrony w punktach siły broniących. Wysoka zatrzymuje więcej ataków, ale kto się przedrze, jest sam przed bramkarzem.
 * `szybkosc`: ile punktów przy strzale daje punkt przewagi szybkości obrońców nad napastnikami, najwyżej `najwyzej`.
 */
export const LINIA = { atak: 3, strzal: -2, szybkosc: 0.2, najwyzej: 3 };

/** Wpływ więzi na obu zawodników, gdy są razem na boisku. */
export const WIEZ = { klotnia: -0.03, przyjazn: 0.015 };
export const AWANTURNIK = { faule: 1.8, kartki: 1.35 };
/** Część kontuzji, którą zatrzymuje trener z umiejętnością „fizjo”. */
export const FIZJO = 0.35;

export const AI_MECZ = {
  zmianyOd: 3300,
  zmianyCoFaz: 9,
  zmianaPonizej: 63,
  ryzykoOd: 3600,
  obronaOd: 4500,
};

export const OCENY = {
  start: 6.1, gol: 1, asysta: 0.6, obrona: 0.22, wpuszczonyBR: -0.35, wpuszczonyOB: -0.15,
  pudlo: -0.05, zolta: -0.2, czerwona: -1.5, wygrana: 0.3, porazka: -0.3, szum: 0.4,
};

/** Czas przerwy po kontuzji: waga i zakres tygodni. */
export const KONTUZJE = [
  { waga: 70, od: 1, do: 3 },
  { waga: 25, od: 3, do: 5 },
  { waga: 5, od: 6, do: 12 },
];

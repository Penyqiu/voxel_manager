import type { Scenariusz } from '../sim/model/typy.ts';

/** Liczby kariery poza ligą: puchary zagraniczne, kadra, praca trenera, wypożyczenia, odwet, scenariusze i chwile meczu. */

export const EUROPA = {
  /** Tygodnie kolejnych rund: cztery mecze jesienią, potem ćwierćfinał, półfinał i finał. Zawsze w środku tygodnia przed ligą. */
  tygodnie: [4, 6, 8, 10, 19, 21, 24] as const,
  grupa: 4,
  /** Tyle punktów z czterech jesiennych meczów daje ćwierćfinał. */
  awansOd: 7,
  /** Do którego miejsca w Ekstraklasie gra się w Pucharze Kontynentu. Mistrz gra w Pucharze Mistrzów. */
  miejsca: 3,
  sila: { mistrzow: [82, 84.5, 85.5, 84, 88, 89.5, 91], kontynentu: [79.5, 82, 84, 83, 86, 87.5, 89] },
  /** Pieniądze jako część przychodu Ekstraklasy. Puchar Kontynentu płaci mniej. */
  start: 0.04, wygrana: 0.022, remis: 0.008, dalej: [0.04, 0.05, 0.07, 0.12] as const,
  stawka: { mistrzow: 1, kontynentu: 0.55 },
  /** Daleka podróż: koszt względem ligowego wyjazdu i zmęczenie każdego, kto grał. */
  wyjazd: 3, podroz: -7,
  /** Kilka dni między meczem w środku tygodnia a ligą. */
  odpoczynek: 15,
  frekwencja: 1.5,
  reputacja: { dalej: 3, tytul: 12 },
  morale: 5,
};

export const REPREZENTACJA = {
  tygodnie: [5, 9, 19, 23] as readonly number[],
  najwyzej: 2, szansa: 0.6,
  seniorzy: 84, mlodziez: { wiek: 21, sila: 72 },
  /** W niższych ligach o powołaniu do kadry regionu decyduje przewaga nad średnią ligi. */
  region: 4,
  kondycja: -18, uraz: 0.07, morale: 9, wartosc: 0.05, liczySie: 6,
};

export const RYNEK_TRENEROW = {
  start: 20, spelniony: 6, niespelniony: -3, wyraznieNiespelniony: -12, awans: 12, mistrz: 15, spadek: -10, puchar: 5, europa: 20, zwolnienie: -8,
  /** Tydzień, w którym dzwonią prezesi, i szansa telefonu przy pełnej renomie. Latem propozycje przychodzą razem, na koniec sezonu. */
  tygodnie: [12] as readonly number[], szansa: 0.4,
  /** Przy tej renomie odzywają się też kluby o dwie ligi wyżej. */
  dwieLigi: 85,
  mnoznik: [1.1, 1.5] as const,
  lojalnosc: { zaufanie: 5, kibice: 4 },
};

export const WYPOZYCZENIA = {
  wzietych: 2, oddanych: 3,
  /** Opłata za pół sezonu jako część wartości zawodnika. */
  oplata: 0.12,
  /** Klub wypożycza młodych i tych spoza jedenastki. */
  wiek: 21,
  /** Na pół sezonu da się namówić kogoś trochę za dobrego. */
  namowa: 1.5,
  rozwoj: 1.3,
};
/** Procent od następnej sprzedaży i część ceny, z której za niego rezygnujemy. */
export const KLAUZULE: Record<0 | 10 | 20, number> = { 0: 0, 10: 0.07, 20: 0.15 };
/** Szansa, że latem nowy klub sprzeda dalej zawodnika z naszą klauzulą. */
export const ODSPRZEDAZ = 0.3;

export const ODWET = {
  pogromOd: 4, pogrom: 2, transfer: 1.5, odejscie: 3,
  /** Punkty siły na punkt złości i najwyższa premia rywala. */
  sila: 0.5, najwyzej: 2,
  /** Ile złości zostaje, gdy rywal się nie odegra, i ile po przerwie letniej. */
  pamiec: 0.6, lato: 0.5, zapomina: 0.8,
  podbiera: { od: 2, szansa: 0.25, cena: 0.85, morale: -8, chceOdejsc: 0.35 },
};

export const SCENARIUSZE: Record<Scenariusz, { poziom: 7 | 8; tydzien: number; miejsce: number }> = {
  bankrut: { poziom: 7, tydzien: 12, miejsce: 8 },
  kara: { poziom: 7, tydzien: 0, miejsce: 8 },
  wychowankowie: { poziom: 8, tydzien: 0, miejsce: 3 },
};
export const BANKRUT = { dlug: 0.7 };
export const KARA = 9;
export const WYCHOWANKOWIE = { sila: -1, zapas: 12, wiek: [17, 20] as const };

/** Kluczowe chwile meczu. Trzy okna czasu, najwyżej jedna chwila w każdym. */
export const MOMENTY = {
  okna: [[720, 2400], [3300, 4200], [4300, 5250]] as const,
  najwyzej: 3,
  /** Mnożnik cech zawodnika: ostrożna gra i gra na całego. Ryzyko urazu dotyczy gry na całego. */
  lider: { spokoj: 0.98, uraz: 0.3, premia: 1.04 },
  skurcze: { ponizej: 74, uraz: 0.18, kondycja: 10 },
  kartka: { spokoj: 0.97, premia: 1.04, czerwona: 0.15 },
  sedzia: { szansa: 0.45, zysk: 1, strata: -0.8 },
  przegrywamy: { spokoj: 1.005, szansa: 0.5, zysk: 1.025, strata: 0.98 },
  karny: { wiek: 21, gol: 1.06, pudlo: 0.94, morale: 14, moralePudlo: -10 },
  /** Bramkarz w polu karnym: większa szansa na strzał, czasem jego własny, ale nieudana akcja otwiera pustą bramkę. */
  bramkarz: { od: 5100, strzal: 0.75, glowka: 0.25, pustaBramka: 0.72, kontra: 10 },
  /** Uraz po ryzykownej decyzji, w tygodniach. */
  uraz: [2, 4] as const,
};

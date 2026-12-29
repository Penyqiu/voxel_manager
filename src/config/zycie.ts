import type { TonKonferencji, Transport, TypTrenera, WadaAsystenta } from '../sim/model/typy.ts';

/** Prośby o wolne w ligach amatorskich. Pojawiają się tylko w tygodniach bez innego zdarzenia. */
export const PROSBY = {
  szansa: 0.3,
  /** Tyle ostatnich powodów się nie powtarza. */
  pamiec: 4,
  zgoda: { morale: 9 },
  uklad: { morale: 2 },
  odmowa: { morale: -11, druzyna: -1 },
  /** Bez odpowiedzi zostaje i gra, ale z żalem. */
  cisza: { morale: -5 },
  /** Szansa, że mimo odmowy i tak nie przyjedzie. Lider i dusza drużyny nie uciekają. */
  ucieczka: 0.2,
};

export const PODROZ = {
  /** Koszt względem ligowego wyjazdu, zmiana kondycji przy średniej drodze i szansa, że ktoś zabłądzi. */
  srodki: { autokar: { koszt: 1.6, kondycja: 3, blad: 0 }, busy: { koszt: 1, kondycja: 0, blad: 0 }, auta: { koszt: 0.4, kondycja: -4, blad: 0.16 } } as Record<Transport, { koszt: number; kondycja: number; blad: number }>,
  /** Z własnym autokarem z szatni najwygodniejszy przejazd kosztuje tyle co busy. */
  wlasny: 1,
  /** Kondycja tego, kto szukał drogi i wpadł na boisko bez rozgrzewki. */
  zagubiony: -16,
  /** Najkrótsza i najdłuższa droga w kilometrach oraz jej wpływ na zmęczenie. */
  km: { 8: [6, 28], 7: [9, 44], 6: [14, 70], 5: [28, 140], 4: [45, 260], 3: [70, 400], 2: [70, 520], 1: [50, 560] } as Record<number, readonly [number, number]>,
  droga: [0.6, 1.4] as const,
  /** Od III ligi w górę prywatne auta już nie wypadają. */
  autaOd: 5,
};

/** Dyspozycja dnia: w każdym meczu kilku naszych czuje się lepiej, a kilku gorzej. Średnio nic to nie zmienia. */
export const DYSPOZYCJA = { udzial: 0.17, cechy: 4.5 };

export const ASYSTENT = {
  /** Tyle rad na tydzień i o ile lepszy musi mu się wydawać zmiennik. */
  rad: 2, prog: 2,
  /** Jak często dobrze widzi dyspozycję zawodnika. */
  oko: 0.8,
  /** Po tylu wspólnych meczach wiemy, na co ma słabość. */
  poznany: 8,
  dziennik: 6,
  wady: { koledzy: 3.5, weterani: 3.5, mlodziez: 3.5, twardziel: 0, pamiec: 3.5 } as Record<WadaAsystenta, number>,
  /** W trakcie meczu zagląda do kondycji. Twardziel zauważa zmęczenie dużo później. */
  zmiana: { od: 45, kondycja: 66, twardziel: 48 },
};

/** Konferencja prasowa przed ważnym meczem: co wraca po ostatnim gwizdku i jak trener rywala znosi zaczepkę. */
export const KONFERENCJA = {
  /** Mecz na szczycie i o utrzymanie: od której kolejki i jak blisko góry albo dołu tabeli muszą być obie drużyny. */
  szczyt: { od: 6, miejsca: 3 },
  utrzymanie: { od: 13, miejsca: 3 },
  /** Od której rundy pucharu gminnego przychodzi prasa: 3 to półfinał. */
  puchar: 3,
  /** Tyle tygodni prasa odpoczywa po konferencji. Derby i puchary ją budzą. */
  odstep: 4,
  /** Tyle ostatnich pytań się nie powtarza. */
  pamiec: 12,
  /** Zmiana siły rywala w tym meczu po zaczepce. */
  reakcja: { rzemieslnik: 0, murarz: 0.5, ostry: 0.8, hazardzista: -1, kameleon: 0.4 } as Record<TypTrenera, number>,
  po: {
    obietnica: { wygrana: { kibice: 3, zaufanie: 2 }, remis: { kibice: -4 }, porazka: { kibice: -9, zaufanie: -4 } },
    skromnie: { wygrana: { morale: 1 }, remis: {}, porazka: {} },
    zaczepka: { wygrana: { kibice: 4, morale: 1 }, remis: { kibice: -2 }, porazka: { kibice: -8, morale: -2 } },
    zart: { wygrana: { kibice: 1 }, remis: {}, porazka: { kibice: -3 } },
  } as Record<TonKonferencji, Record<'wygrana' | 'remis' | 'porazka', { kibice?: number; zaufanie?: number; morale?: number }>>,
};

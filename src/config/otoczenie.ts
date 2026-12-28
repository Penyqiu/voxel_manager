import type { Rola, Trudnosc, TypTrenera } from '../sim/model/typy.ts';
import type { Ustawienie } from './mecz.ts';

/** Liczby wszystkiego, co dzieje się wokół drużyny: trudność, portfel, zarząd, sztab, kibice, trenerzy rywali. */

export const TRUDNOSC: Record<Trudnosc, { saldo: number; sponsor: number; rywal: number; zaufanie: number; cierpliwosc: number }> = {
  /** `rywal` to punkty siły dla każdego przeciwnika gracza, `cierpliwosc` to liczba wyraźnych porażek do zwolnienia. */
  spokojny: { saldo: 6000, sponsor: 1.15, rywal: -1, zaufanie: 65, cierpliwosc: 3 },
  zwykly: { saldo: 3000, sponsor: 1, rywal: 1, zaufanie: 50, cierpliwosc: 2 },
  twardy: { saldo: 1500, sponsor: 0.88, rywal: 2.3, zaufanie: 38, cierpliwosc: 2 },
};

export const PORTFEL = {
  /** Roczna pensja trenera jako część przychodu ligi. */
  udzial: 0.025,
  podwyzka: 0.25,
  najwyzej: 2,
  /** Premia za awans jako część rocznej pensji w nowej lidze. */
  premiaAwans: 0.5,
  odmowa: -6,
  grill: { koszt: 0.12, morale: 5, coTygodni: 4 },
  juniorzy: 1.1,
  telefon: 0.97,
  garnitur: 0.15,
  mieszkanie: 8,
};

export const ZAUFANIE = {
  powrot: 0.015,
  spelniony: 12,
  niespelniony: -6,
  wyraznieNiespelniony: -18,
  awans: 10,
  /** Poniżej tego progu zarząd zwalnia już po pierwszej wyraźnej porażce. */
  prog: 25,
};

export const ZADANIA_ZARZADU = { odTygodnia: 4, szansa: 0.16, siostrzeniec: { mecze: 6, wystepy: 4, lagodnie: 2 }, gole: { mecze: 4, cel: 7 }, zerwane: -14, spelnione: 9, nagroda: 1500, karaSponsora: -0.1 };

/** Afera sędziowska. Szansa śledztwa rośnie co tydzień z każdym śladem, a `kalendarz` to szansa na wydarzenie z epoki w jego oknie. */
export const AFERA = { sledztwo: 0.035, grzywna: 1000, reputacja: -12, kibice: -10, zaufanie: -12, kalendarz: 0.6 };

export const SZTAB = {
  miejsc: 2,
  /** Odprawa w tygodniach pensji. */
  odprawa: 4,
  role: {
    asystent: { pensja: 0.03, sila: 0.7, stale: 3 },
    bramkarze: { pensja: 0.022, rozwoj: 1.6, obrona: 2 },
    masazysta: { pensja: 0.028, regeneracja: 7 },
    skaut: { pensja: 0.018 },
  } satisfies Record<Rola, { pensja: number } & Record<string, number>>,
};

export const KIBICE = {
  start: 50, powrot: 0.04, wygrana: 6, remis: 0, porazka: -6, derby: 2, drogo: 1.4, zaDrogo: -2,
  frekwencja: { od: 0.86, do: 1.14 },
  doping: { od: 70, sila: 0.6 },
  gwizdy: { od: 25, sila: -0.6 },
  idolMinimum: 7, idolPrzewaga: 3, sprzedazIdola: -22, sprzedazIdolaReputacja: -3,
};

/** Podgląd rywala kosztuje część ceny wyjazdu. */
export const PODGLAD = 0.35;
/** Co ile lat klub zmienia trenera. */
export const KADENCJA = 3;
export const TRENER_RYWALA: Record<TypTrenera, { waga: number; ustawienie: Ustawienie; faule: number }> = {
  rzemieslnik: { waga: 3, ustawienie: { posiadanie: 0.5 }, faule: 1 },
  murarz: { waga: 2, ustawienie: { obrAtaku: 2, obrStrzalu: 1 }, faule: 1 },
  ostry: { waga: 2, ustawienie: { obrRozegrania: 2 }, faule: 1.45 },
  hazardzista: { waga: 2, ustawienie: { atak: 2.5, kontra: 1 }, faule: 1 },
  kameleon: { waga: 2, ustawienie: { posiadanie: 0.5, atak: 1, obrAtaku: 1 }, faule: 1 },
};
/** Premia za grę, która obnaża słabość trenera rywala, i kara za powtórkę przeciwko kameleonowi. */
export const RECEPTA: Ustawienie = { posiadanie: 1, rozegranie: 1.5, atak: 2, obrAtaku: 1.5 };
export const ROZCZYTANI: Ustawienie = { posiadanie: -1, rozegranie: -1.5, atak: -1.5, obrAtaku: -1 };

export const STALE = {
  start: 30, trening: 22, spadek: 3, minimum: 15,
  /** Poziom wyćwiczenia drużyn, które nie podają własnego. */
  przecietny: 0.3,
  wplyw: 1.1,
  cecha: 0.15,
  cechaMax: 3,
  rozny: { bliski: { strzal: 0.36, gol: 0.52 }, daleki: { strzal: 0.25, gol: 0.75 }, krotki: { strzal: 0.21, gol: 0.62 } },
  /** Po krótkim rozegraniu bez strzału piłka często zostaje przy nas. */
  krotkiZostaje: 0.8,
  wolny: { strzal: { strzal: 0.6, gol: 0.55 }, wrzutka: { strzal: 0.44, gol: 0.75 } },
};

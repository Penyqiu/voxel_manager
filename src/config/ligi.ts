import type { Poziom } from '../sim/model/typy.ts';

export interface StawkiLigi {
  nazwa: string;
  skrot: string;
  sila: number;
  widzow: number;
  /** Docelowy przychód przeciętnego klubu na sezon. */
  przychod: number;
  bilet: number;
  kielbaski: number;
  sponsor: number;
  dotacja: number;
  telewizja: number;
  sedziowie: number;
  wyjazd: number;
  /** Roczne utrzymanie boiska. */
  utrzymanie: number;
  /** Roczny sprzęt i leczenie. */
  sprzet: number;
  /** Premia za wygraną na zawodnika, dla 14 osób. */
  premia: number;
  /** Baza strzału do gola: im wyższa liga, tym mniej bramek. */
  strzal: number;
}

/** Założenia gry, nie dane historyczne. */
export const LIGI: Record<Poziom, StawkiLigi> = {
  8: { nazwa: 'B-klasa', skrot: 'B-kl.', sila: 40, widzow: 120, przychod: 16_000, bilet: 5, kielbaski: 1, sponsor: 6_000, dotacja: 4_000, telewizja: 0, sedziowie: 250, wyjazd: 200, utrzymanie: 3_600, sprzet: 1_000, premia: 30, strzal: 0.16 },
  7: { nazwa: 'A-klasa', skrot: 'A-kl.', sila: 46, widzow: 200, przychod: 30_000, bilet: 6, kielbaski: 1.5, sponsor: 11_000, dotacja: 5_500, telewizja: 0, sedziowie: 500, wyjazd: 450, utrzymanie: 8_000, sprzet: 5_000, premia: 60, strzal: 0.152 },
  6: { nazwa: 'Okręgówka', skrot: 'Okr.', sila: 52, widzow: 350, przychod: 60_000, bilet: 8, kielbaski: 2, sponsor: 20_000, dotacja: 8_500, telewizja: 0, sedziowie: 900, wyjazd: 900, utrzymanie: 16_000, sprzet: 10_000, premia: 130, strzal: 0.145 },
  5: { nazwa: 'IV liga', skrot: 'IV', sila: 58, widzow: 600, przychod: 150_000, bilet: 10, kielbaski: 3, sponsor: 50_000, dotacja: 15_000, telewizja: 14_800, sedziowie: 1_400, wyjazd: 1_400, utrzymanie: 16_000, sprzet: 9_000, premia: 100, strzal: 0.138 },
  4: { nazwa: 'III liga', skrot: 'III', sila: 64, widzow: 1_000, przychod: 400_000, bilet: 15, kielbaski: 4, sponsor: 160_000, dotacja: 29_000, telewizja: 40_000, sedziowie: 3_500, wyjazd: 4_000, utrzymanie: 45_000, sprzet: 25_000, premia: 250, strzal: 0.131 },
  3: { nazwa: 'II liga', skrot: 'II', sila: 70, widzow: 2_000, przychod: 1_200_000, bilet: 20, kielbaski: 6, sponsor: 480_000, dotacja: 52_000, telewizja: 200_000, sedziowie: 10_000, wyjazd: 12_000, utrzymanie: 140_000, sprzet: 75_000, premia: 750, strzal: 0.125 },
  2: { nazwa: 'I liga', skrot: 'I', sila: 76, widzow: 4_000, przychod: 4_000_000, bilet: 30, kielbaski: 8, sponsor: 1_500_000, dotacja: 132_000, telewizja: 1_000_000, sedziowie: 32_000, wyjazd: 40_000, utrzymanie: 460_000, sprzet: 250_000, premia: 2_500, strzal: 0.119 },
  1: { nazwa: 'Ekstraklasa', skrot: 'Ekstr.', sila: 82, widzow: 8_000, przychod: 15_000_000, bilet: 40, kielbaski: 12, sponsor: 4_500_000, dotacja: 256_000, telewizja: 6_500_000, sedziowie: 120_000, wyjazd: 150_000, utrzymanie: 2_100_000, sprzet: 1_050_000, premia: 9_500, strzal: 0.114 },
};

export const KLUBOW_W_LIDZE = 10;
export const KOLEJEK = 18;
export const AWANSUJE = 2;
export const SPADA = 2;

/** Tydzień sezonu: 3 lata, 9 jesieni, 5 zimy, 9 wiosny. */
export const TYGODNI = 26;
export const LATO = { od: 0, do: 2 } as const;
export const JESIEN = { od: 3, do: 11 } as const;
export const ZIMA = { od: 12, do: 16 } as const;
export const WIOSNA = { od: 17, do: 25 } as const;
export const PIERWSZY_ROK = 1998;

/** Pensje i kontrakty obowiązują na tym poziomie i wyżej. */
export const POZIOM_KONTRAKTOW: Poziom = 5;

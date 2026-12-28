import type { MiejsceObozu, NaciskObozu, Sedzia, Sparing, StanMurawy, Suwak } from '../sim/model/typy.ts';
import type { Ustawienie } from './mecz.ts';

/** Liczby pór roku, sędziów, powracającego rywala i obozów. Sędzia i murawa liczą się tylko w meczach gracza. */

/**
 * Mnożniki fauli, kartek i karnych. `protest` zmienia szansę, że sędzia zmięknie, `goscie` to faule gwizdane gościom,
 * a `pozwala` mówi, ile z twardej gry gospodarzy i gości uchodzi na sucho.
 */
export const SEDZIOWIE: Record<Sedzia, { faule: number; kartki: number; karne: number; protest: number; goscie: number; pozwala: readonly [number, number] }> = {
  aptekarz: { faule: 1.35, kartki: 1.15, karne: 1.4, protest: -0.1, goscie: 1, pozwala: [-0.8, -0.8] },
  drzemka: { faule: 0.6, kartki: 0.45, karne: 0.7, protest: 0.1, goscie: 1, pozwala: [2.4, 2.4] },
  kartonik: { faule: 1, kartki: 1.65, karne: 1, protest: -0.25, goscie: 1, pozwala: [0.6, 0.6] },
  swojak: { faule: 1, kartki: 1, karne: 1.1, protest: 0, goscie: 1.45, pozwala: [1.7, -1] },
  wapno: { faule: 1, kartki: 0.9, karne: 2.8, protest: 0, goscie: 1, pozwala: [0.4, 0.4] },
  rowniak: { faule: 0.95, kartki: 0.9, karne: 1, protest: 0.2, goscie: 1, pozwala: [0.6, 0.6] },
};

/** Ostrość gry: twarda obrona za cenę fauli i kartek. Ile naprawdę kosztuje, zależy od sędziego. */
export const OSTROSC: Record<Suwak, { ustawienie: Ustawienie; faule: number; kartki: number; karne: number }> = {
  '-1': { ustawienie: { obrAtaku: 1.5 }, faule: 0.65, kartki: 0.7, karne: 0.75 },
  0: { ustawienie: {}, faule: 1, kartki: 1, karne: 1 },
  1: { ustawienie: { obrRozegrania: 1, obrAtaku: 0.8 }, faule: 1.35, kartki: 1.3, karne: 1.3 },
};

/** Murawa działa na obie drużyny. Suwaki, które do niej nie pasują, kosztują więcej. */
export const MURAWA: Record<StanMurawy, { ustawienie: Ustawienie; tempo: Record<Suwak, Ustawienie>; pressing: Record<Suwak, Ustawienie>; urazy: number }> = {
  sucha: { ustawienie: {}, tempo: { '-1': {}, 0: {}, 1: {} }, pressing: { '-1': {}, 0: {}, 1: {} }, urazy: 1 },
  mokra: { ustawienie: { strzal: 0.7 }, tempo: { '-1': {}, 0: {}, 1: { atak: 0.8 } }, pressing: { '-1': {}, 0: {}, 1: {} }, urazy: 1.1 },
  bloto: {
    ustawienie: { rozegranie: -1.5, zmeczenie: 1.12 },
    tempo: { '-1': { rozegranie: -2.5 }, 0: {}, 1: { rozegranie: 4.5, atak: 0.5 } },
    pressing: { '-1': { obrAtaku: 0.5 }, 0: {}, 1: { obrRozegrania: -1.5, zmeczenie: 1.08 } }, urazy: 1.2,
  },
  snieg: {
    ustawienie: { atak: -1, zmeczenie: 1.08 },
    tempo: { '-1': { atak: 2.5, rozegranie: 1 }, 0: {}, 1: { atak: -2, rozegranie: -1.5 } },
    pressing: { '-1': {}, 0: {}, 1: { obrRozegrania: -2.5 } }, urazy: 1.15,
  },
};
/** Od tego poziomu stadionu drenaż zamienia błoto w mokrą trawę, a od następnego ktoś odśnieża płytę. */
export const DRENAZ = 5;
export const ODSNIEZANIE = 6;

export const NEMEZIS = {
  /** Stała premia jego drużyny we wszystkich meczach i najmniejsza ambicja prowadzonego klubu. */
  sila: 1.2, ambicja: 2,
  /** Stawka meczu z nim: podstawa i dodatek za każdy punkt napięcia. */
  stawka: { morale: [2, 1.2], kibice: [3, 2], zaufanie: [1.5, 1] } as const,
  napiecie: 3,
  /** Szansa komentarza po naszym zwykłym meczu. */
  komentarz: 0.3,
  podkupuje: { szansa: 0.3, cena: 1.05 },
  /** Tyle razy trzeba go pokonać do osiągnięcia. */
  pokonany: 5,
};

/** `x` mnoży zyski, `uraz` mnoży ryzyko. Koszt dla B-klasy skaluje się z ligą. */
export const OBOZ_MIEJSCA: Record<MiejsceObozu, { koszt: number; x: number; uraz: number; morale: number }> = {
  remiza: { koszt: 0, x: 0.55, uraz: 1, morale: 0 },
  jezioro: { koszt: 250, x: 0.85, uraz: 0.8, morale: 3 },
  gory: { koszt: 450, x: 1.1, uraz: 1.35, morale: 1 },
  zagranica: { koszt: 1_100, x: 1.35, uraz: 0.7, morale: 5 },
};
/** Premia do siły i kondycji działa przez `mecze` kolejek po obozie. `rozwoj` to dodatkowe tygodnie treningu. */
export const OBOZ_NACISK: Record<NaciskObozu, { sila: number; regeneracja: number; rozwoj: number; morale: number; uraz: number; zmeczenie: number }> = {
  bieganie: { sila: 0.2, regeneracja: 4, rozwoj: 1, morale: -3, uraz: 0.035, zmeczenie: 14 },
  pilka: { sila: 0.2, regeneracja: 0, rozwoj: 2.5, morale: 0, uraz: 0.02, zmeczenie: 9 },
  ognisko: { sila: 0.7, regeneracja: 0, rozwoj: 0, morale: 9, uraz: 0.006, zmeczenie: 4 },
};
export const OBOZ_SPARING: Record<Sparing, { roznica: number; sila: number; rozwoj: number; uraz: number; wygrana: number; porazka: number }> = {
  brak: { roznica: 0, sila: 0, rozwoj: 0, uraz: 0, wygrana: 0, porazka: 0 },
  slabszy: { roznica: -5, sila: 0.1, rozwoj: 0.2, uraz: 0.008, wygrana: 2, porazka: -5 },
  rowny: { roznica: 0, sila: 0.2, rozwoj: 0.5, uraz: 0.012, wygrana: 3, porazka: -2 },
  mocniejszy: { roznica: 6, sila: 0.25, rozwoj: 1, uraz: 0.018, wygrana: 6, porazka: -1 },
};
export const OBOZ = {
  mecze: 6,
  /** Dwa ostatnie tygodnie zimy są na leczenie i puchar. */
  zimaDo: 14,
  /** Przy ognisku: zgoda skłóconych, nowa przyjaźń albo wpadka. */
  zgoda: 0.5, przyjazn: 0.5, wpadka: 0.18, przyOgnisku: 0.3,
};

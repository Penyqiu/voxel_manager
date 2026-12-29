import type { Epoka } from '../../config/epoka.ts';
import { skrot } from '../rng/rng.ts';
import type { Zawodnik } from './typy.ts';

export type Fryzura = 'lysy' | 'zakola' | 'jez' | 'grzywka' | 'przedzialek' | 'loki' | 'plereza' | 'dlugie' | 'irokez';
export type Zarost = 'brak' | 'szczecina' | 'wasy' | 'broda' | 'kozia' | 'bokobrody';
export interface Twarz { skora: number; wlosy: number; fryzura: Fryzura; zarost: Zarost; okulary: boolean; zmarszczki: boolean; piegi: boolean }
export interface Osoba { id: number; wiek: number; wyglad: Zawodnik['wyglad']; kobieta?: boolean }

const Z_CECHY: readonly (readonly [Fryzura, Fryzura])[] = [['jez', 'zakola'], ['grzywka', 'przedzialek'], ['plereza', 'dlugie'], ['przedzialek', 'loki'], ['jez', 'irokez']];
/** Co się nosiło na głowie w kolejnych epokach: plerezy, irokezy, przedziałki i krótkie boki. */
const MODA: readonly (typeof Z_CECHY)[] = [
  [['plereza', 'przedzialek'], ['grzywka', 'przedzialek'], ['plereza', 'dlugie'], ['loki', 'dlugie'], ['jez', 'plereza']],
  [['jez', 'irokez'], ['grzywka', 'jez'], ['dlugie', 'przedzialek'], ['loki', 'jez'], ['irokez', 'jez']],
  [['przedzialek', 'irokez'], ['przedzialek', 'jez'], ['przedzialek', 'dlugie'], ['loki', 'jez'], ['jez', 'irokez']],
  [['jez', 'grzywka'], ['loki', 'grzywka'], ['jez', 'przedzialek'], ['loki', 'dlugie'], ['jez', 'loki']],
];
const SIWE = 5;

/**
 * Twarz człowieka: ta sama na portrecie i na boisku. Wynika z numeru, wieku i zapisanego wyglądu,
 * więc nie zajmuje miejsca w zapisie. Progi rosną z wiekiem: kto raz wyłysiał, ten już nie odrasta.
 */
export function twarz({ id, wiek, wyglad: w, kobieta }: Osoba, epoka?: Epoka): Twarz {
  const los = (co: string): number => (skrot('twarz', co, id) % 1000) / 1000;
  const wlosy = wiek >= 32 && los('siwe') < (wiek - 31) * 0.05 ? SIWE : w.wlosy % 6 === SIWE && wiek < 32 ? 1 : w.wlosy % 6;
  if (kobieta) return { skora: w.skora % 4, wlosy, fryzura: los('k') < 0.6 ? 'dlugie' : 'loki', zarost: 'brak', okulary: los('okulary') < 0.35, zmarszczki: wiek >= 50, piegi: los('piegi') < 0.2 };
  // Za modą idą młodsi. Prezes nosi wąsy bez względu na kalendarz.
  const modny = epoka !== undefined && wiek < 40;
  const lysienie = los('lysienie');
  const fryzura: Fryzura = wiek >= 24 && lysienie < (wiek - 23) * 0.016 ? 'lysy' : wiek >= 26 && lysienie < (wiek - 23) * 0.035 ? 'zakola' : (modny ? MODA[epoka]! : Z_CECHY)[w.fryzura % 5]![los('fryzura') < 0.55 ? 0 : 1];
  const b = los('zarost');
  const golony: Zarost = wiek < 20 ? (b < 0.12 ? 'szczecina' : 'brak') : b < 0.24 ? 'wasy' : b < 0.38 ? 'szczecina' : b < 0.47 ? 'broda' : b < 0.54 ? 'kozia' : b < 0.6 ? 'bokobrody' : 'brak';
  const zarost = modny && epoka >= 2 && golony === 'wasy' && los('moda') < 0.75 ? 'broda' : golony;
  return { skora: w.skora % 4, wlosy, fryzura: fryzura === 'zakola' && wiek < 24 ? 'jez' : fryzura, zarost, okulary: los('okulary') < (wiek > 45 ? 0.4 : 0.05), zmarszczki: wiek >= 31, piegi: los('piegi') < 0.1 };
}

/** Prezes, agent albo pracownik: wygląd z samego nazwiska. */
export function osobaZNazwy(nazwa: string, wiek = 52, kobieta = false): Osoba {
  const h = skrot('osoba', nazwa);
  return { id: h % 1_000_000, wiek, kobieta, wyglad: { skora: h % 3, wlosy: (h >>> 4) % 6, fryzura: (h >>> 8) % 5 } };
}

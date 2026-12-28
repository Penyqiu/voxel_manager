import { GRANICE_ZADANIA, PASUJE, SKALA_ZADANIA, ZADANIA } from '../../config/zadania.ts';
import { INDYWIDUALNY } from '../../config/warsztat.ts';
import { MIEJSCA } from '../../config/mecz.ts';
import { TYPY_ZADAN, type Cechy, type Taktyka, type TypZadania, type Zawodnik } from '../model/typy.ts';
import { ogranicz } from '../liczby.ts';

/** Poziom jedenastki bez bramkarza: średnia z najmocniejszej strony każdego zawodnika. */
export function poziomDruzyny(wPolu: readonly Cechy[]): number {
  if (!wPolu.length) return 0;
  return wPolu.reduce((a, c) => a + Math.max((c.podania + c.technika) / 2, (c.obrona + c.szybkosc) / 2, (c.szybkosc + c.technika) / 2), 0) / wPolu.length;
}

/** Ile punktów ponad próg ma zawodnik w cechach potrzebnych do zadania. Zero to opłacalność na zero. */
export function dopasowanie(c: Cechy, poziom: number, t: TypZadania, wyuczone?: readonly TypZadania[]): number {
  const { cechy: [a, b], prog } = ZADANIA[t];
  return (c[a] + c[b]) / 2 - poziom - prog + (wyuczone?.includes(t) ? INDYWIDUALNY.dopasowanie : 0);
}
export const mnoznikZysku = (d: number): number => 1 + ogranicz(d, ...GRANICE_ZADANIA) / SKALA_ZADANIA;
export const jakPasuje = (d: number): 'swietnie' | 'dobrze' | 'srednio' | 'slabo' =>
  d >= PASUJE.swietnie ? 'swietnie' : d >= PASUJE.dobrze ? 'dobrze' : d >= PASUJE.srednio ? 'srednio' : 'slabo';

export const zadanieZawodnika = (t: Pick<Taktyka, 'zadania'>, id: number): TypZadania | undefined =>
  t.zadania && TYPY_ZADAN.find((x) => t.zadania![x] === id);

export interface Kandydat { z: Zawodnik; d: number }
/** Zawodnicy z jedenastki grający na pozycji, której wymaga zadanie, od najlepiej pasującego. */
export function kandydaci(t: Taktyka, zawodnicy: Record<number, Zawodnik>, typ: TypZadania): Kandydat[] {
  const graja = t.sklad.map((id, nr) => ({ z: zawodnicy[id], p: MIEJSCA[t.formacja][nr] }));
  const poziom = poziomDruzyny(graja.slice(1).flatMap(({ z }) => (z ? [z.cechy] : [])));
  return graja.flatMap(({ z, p }) => (z && p === ZADANIA[typ].pozycja ? [{ z, d: dopasowanie(z.cechy, poziom, typ, z.wyuczone) }] : [])).sort((a, b) => b.d - a.d);
}

/** Podpowiedź asystenta: tylko zadania, do których ktoś pasuje, po jednym na zawodnika. */
export function proponowaneZadania(t: Taktyka, zawodnicy: Record<number, Zawodnik>): NonNullable<Taktyka['zadania']> {
  const zadania: NonNullable<Taktyka['zadania']> = {};
  const pary = TYPY_ZADAN.flatMap((typ) => kandydaci(t, zawodnicy, typ).filter((k) => k.d >= 0).map((k) => ({ typ, ...k }))).sort((a, b) => b.d - a.d);
  for (const { typ, z } of pary) if (!zadania[typ] && !Object.values(zadania).includes(z.id)) zadania[typ] = z.id;
  return zadania;
}

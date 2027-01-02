import type { Kraj } from '../sim/model/typy.ts';
import type { Skutek, Wybor, Zdarzenie } from './zdarzenia.ts';

/** Skrócony zapis wyboru: napis na przycisku, epilog i skutki. */
export type W = [tekst: string, epilog: string, ...skutki: Skutek[]];
const wybor = ([tekst, epilog, ...skutki]: W): Wybor => ({ tekst, epilog, skutki });

export const wydarzenie = (id: string, warunek: NonNullable<Zdarzenie['warunek']>, tytul: string, opis: string, a: W, b: W, c?: W): Zdarzenie =>
  ({ id, poziomy: [8, 1], waga: 2, warunek, tytul, opis, wybory: c ? [wybor(a), wybor(b), wybor(c)] : [wybor(a), wybor(b)] });
export const wKraju = (kraj: Kraj, id: string, tytul: string, opis: string, a: W, b: W, c?: W, warunek: Zdarzenie['warunek'] = {}): Zdarzenie =>
  wydarzenie(`${kraj}-${id}`, { ...warunek, kraj }, tytul, opis, a, b, c);

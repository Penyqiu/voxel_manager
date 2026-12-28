import type { Cecha, Pozycja, TypZadania } from '../sim/model/typy.ts';

type Pole = 'pos' | 'roz' | 'obrRoz' | 'atk' | 'obrAtk';

/**
 * Zadanie daje zysk w jednych krokach gry i zawsze tę samą cenę w innych.
 * Zysk zależy od tego, o ile dwie potrzebne cechy wyrastają ponad poziom drużyny. Przy `prog` zysk i cena się znoszą.
 */
export const ZADANIA: Record<TypZadania, {
  pozycja: Pozycja; cechy: readonly [Cecha, Cecha]; prog: number;
  zysk: Partial<Record<Pole, number>>; cena: Partial<Record<Pole, number>>;
  /** O ile częściej strzela sam zawodnik. */
  strzaly?: number;
  /** O ile szybciej się męczy. */
  zmeczenie?: number;
}> = {
  plaster: { pozycja: 'OB', cechy: ['obrona', 'szybkosc'], prog: 2, zysk: {}, cena: { obrAtk: 0.8, roz: 0.6 }, zmeczenie: 1.15 },
  wahadlo: { pozycja: 'OB', cechy: ['szybkosc', 'wytrzymalosc'], prog: 2, zysk: { atk: 1.6 }, cena: { obrAtk: 1.6 }, zmeczenie: 1.25 },
  rozgrywajacy: { pozycja: 'PO', cechy: ['podania', 'technika'], prog: 2.5, zysk: { pos: 1.2, roz: 1.6 }, cena: { obrRoz: 2 } },
  schodzacy: { pozycja: 'PO', cechy: ['technika', 'strzal'], prog: 0, zysk: { atk: 1.8 }, cena: { roz: 1.8 }, strzaly: 1.5 },
  lis: { pozycja: 'NA', cechy: ['strzal', 'szybkosc'], prog: 2, zysk: { atk: 1.4 }, cena: { pos: 1.2, roz: 1.2 }, strzaly: 1.6 },
  falszywa: { pozycja: 'NA', cechy: ['podania', 'technika'], prog: -3, zysk: { pos: 1.8, roz: 1.8 }, cena: { atk: 1.6 }, strzaly: 0.7 },
};
/** Ile punktów cech powyżej progu podwaja zysk. Tyle samo poniżej progu zeruje go, a cena zostaje. */
export const SKALA_ZADANIA = 4;
export const GRANICE_ZADANIA = [-4, 8] as const;
/** Ile traci z cech najgroźniejszy rywal, gdy plaster jest dokładnie na progu. */
export const KRYCIE = 0.06;
/** Od ilu punktów ponad próg zawodnik pasuje świetnie, dobrze i średnio. */
export const PASUJE = { swietnie: 3, dobrze: 0, srednio: -3 } as const;

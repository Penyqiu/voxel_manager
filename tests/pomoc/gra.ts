import { testowaGra } from '../../scripts/automat.ts';
import type { StanGry } from '../../src/sim/model/typy.ts';
import { zakonczSezon } from '../../src/sim/season/koniec.ts';
import { klubyLigi, mojKlub } from '../../src/sim/stan.ts';

export const gra = testowaGra;

/** Wpisuje wyniki wszystkich meczów tak, żeby klub gracza skończył sezon na podanym miejscu. */
export function zakonczNaMiejscu(s: StanGry, miejsce: number): void {
  const ranking = new Map<number, number>();
  for (const poziom of [1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const ids = klubyLigi(s, poziom).map((k) => k.id).filter((id) => id !== s.klubGracza);
    if (poziom === mojKlub(s).poziom) ids.splice(miejsce - 1, 0, s.klubGracza);
    ids.forEach((id, i) => ranking.set(id, i));
  }
  for (const m of s.sezon.mecze) m.wynik = ranking.get(m.dom)! < ranking.get(m.gosc)! ? [1, 0] : [0, 1];
  s.sezon.tydzien = 25;
  zakonczSezon(s);
}

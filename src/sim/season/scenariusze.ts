import { SCENARIUSZE } from '../../config/kariera.ts';
import { SCENARIUSZE_TEKSTY } from '../../content/kariera.ts';
import type { CelZarzadu, Scenariusz, StanGry } from '../model/typy.ts';
import { mojKlub } from '../stan.ts';

/** W trakcie wyzwania cel zarządu to cel wyzwania. */
export function celScenariusza(s: StanGry): CelZarzadu | null {
  if (s.scenariusz?.stan !== 'trwa') return null;
  const t = s.scenariusz.typ;
  return { miejsce: SCENARIUSZE[t].miejsce, opis: SCENARIUSZE_TEKSTY[t].cel.replace(/\.$/, '') };
}

/** Koniec sezonu kończy wyzwanie. Potem gra toczy się jak zwykła kariera. */
export function rozliczScenariusz(s: StanGry, miejsce: number): { scenariusz: Scenariusz; udany: boolean } | null {
  const sc = s.scenariusz;
  if (sc?.stan !== 'trwa') return null;
  const udany = miejsce <= SCENARIUSZE[sc.typ].miejsce && (sc.typ !== 'bankrut' || mojKlub(s).saldo >= 0);
  sc.stan = udany ? 'udany' : 'nieudany';
  return { scenariusz: sc.typ, udany };
}

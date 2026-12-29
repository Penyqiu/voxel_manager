import { PYTANIA, type Okazja, type Pytanie } from '../../content/gazeta.ts';
import type { Skutek } from '../../content/zdarzenia.ts';
import { skrot } from '../rng/rng.ts';
import type { Mecz, StanGry } from '../model/typy.ts';
import { kolejkaTygodnia, wiadomosc } from '../stan.ts';
import { jestDerby } from '../season/derby.ts';
import { gazetaKlubu } from '../club/jezyk.ts';
import { zastosuj } from './zdarzenia.ts';

export const pytanie = (id: string): Pytanie | undefined => PYTANIA.find((p) => p.id === id);

/** Po każdym meczu gracza dziennikarz ma jedno pytanie. Nie losuje ze strumieni gry. */
export function zadajPytanie(s: StanGry, m: Mecz): void {
  const ja = m.dom === s.klubGracza ? 0 : 1;
  const w = m.wynik!;
  const roznica = w[ja]! - w[1 - ja]!;
  const okazja: Okazja = jestDerby(s, m) ? 'derby' : roznica >= 4 ? 'pogrom' : roznica <= -4 ? 'kleska' : roznica > 0 ? 'wygrana' : roznica < 0 ? 'porazka' : 'remis';
  const pula = PYTANIA.filter((p) => p.okazja === okazja);
  s.gazeta = pula[skrot(s.seed, 'gazeta', s.sezon.rok, m.id) % pula.length]!.id;
}

/** Zapowiedź siły liczy się tylko wtedy, gdy w tym tygodniu jest mecz ligowy. */
export const skutkiOdpowiedzi = (s: StanGry, skutki: readonly Skutek[]): Skutek[] =>
  skutki.filter((x) => x.typ !== 'sila' || kolejkaTygodnia(s.sezon.tydzien) > 0);

export function odpowiedzPrasie(s: StanGry, nr: number): string | null {
  const p = s.gazeta ? pytanie(s.gazeta) : undefined;
  const o = p?.odpowiedzi[nr];
  if (!o) return 'Dziennikarz już poszedł.';
  for (const x of skutkiOdpowiedzi(s, o.skutki)) zastosuj(s, x, null, 'Gazeta');
  s.gazeta = null;
  wiadomosc(s, `${gazetaKlubu(s)}: ${o.epilog}`);
  return null;
}

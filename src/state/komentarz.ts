import { KOMENTARZ } from '../content/komentarz.ts';
import { KOMENTARZ_LAWKI } from '../content/lawka.ts';
import { TEKSTY_MOMENTOW } from '../content/momenty.ts';
import { skrot } from '../sim/rng/rng.ts';
import type { StanGry, ZdarzenieMeczu } from '../sim/model/typy.ts';
import { klub } from '../sim/stan.ts';

function relacja(m: NonNullable<ZdarzenieMeczu['moment']>): string {
  const [dobrze, zle] = TEKSTY_MOMENTOW[m.typ].wybory[m.wybor]!.relacja;
  return m.udany === false && zle ? zle : dobrze;
}

/** Zdanie komentatora. Wybór wariantu zależy od meczu i zdarzenia, więc powtórka brzmi tak samo. */
export function komentarz(s: StanGry, kluby: readonly [number, number], z: ZdarzenieMeczu, nr: number): string {
  const warianty = z.moment ? [relacja(z.moment)] : z.co ? KOMENTARZ_LAWKI[z.co] : KOMENTARZ[z.typ as Exclude<typeof z.typ, 'moment'>];
  const nazwa = (id?: number) => (id !== undefined ? s.zawodnicy[id]?.nazwisko : undefined) ?? 'zawodnik';
  return warianty[skrot(s.seed, s.sezon.rok, s.sezon.tydzien, nr) % warianty.length]!
    .replaceAll('{z}', nazwa(z.zawodnik)).replaceAll('{z2}', nazwa(z.zawodnik2))
    .replaceAll('{d}', klub(s, kluby[z.druzyna]).nazwa)
    .replaceAll('{w}', z.wynik.join(':')).replaceAll('{k}', (z.karne ?? [0, 0]).join(':'));
}

import { KOMENTARZ_RZUTU } from '../content/rzuty.ts';
import { KOMENTARZ_AKCJI } from '../content/akcje.ts';
import { KOMENTARZ, KOMENTARZ_SLUPKA } from '../content/komentarz.ts';
import { KOMENTARZ_LAWKI } from '../content/lawka.ts';
import { KARTKA_TRENERA, KOMENTARZ_ROZMOWY } from '../content/zarzad.ts';
import { TEKSTY_MOMENTOW } from '../content/momenty.ts';
import { skrot } from '../sim/rng/rng.ts';
import type { StanGry, ZdarzenieMeczu } from '../sim/model/typy.ts';
import { klub } from '../sim/stan.ts';

function relacja(m: NonNullable<ZdarzenieMeczu['moment']>): string {
  const [dobrze, zle] = TEKSTY_MOMENTOW[m.typ].wybory[m.wybor]!.relacja;
  return m.udany === false && zle ? zle : dobrze;
}

function rzut(z: ZdarzenieMeczu, r: NonNullable<ZdarzenieMeczu['rzut']>): readonly string[] {
  const T = KOMENTARZ_RZUTU;
  const teksty = z.typ === 'gol' || z.typ === 'karnyGol' ? (r.miejsce === r.bramkarz ? T.mimo : r.sposob === 2 ? T.podcinka : T.zmylony) : r.miejsce === r.bramkarz && z.typ !== 'pudlo' && z.typ !== 'blok' ? T.obrona : z.typ === 'blok' ? T.mur : T.pudlo;
  return z.karne ? teksty.map((t) => `${t} Karne: {k}.`) : z.typ === 'gol' ? teksty.map((t) => `${t} {w}!`) : teksty;
}

/** Zdanie komentatora. Wybór wariantu zależy od meczu i zdarzenia, więc powtórka brzmi tak samo. */
export function komentarz(s: StanGry, kluby: readonly [number, number], z: ZdarzenieMeczu, nr: number): string {
  const warianty = z.slupek ? KOMENTARZ_SLUPKA[z.slupek] : z.akcja ? KOMENTARZ_AKCJI[z.akcja as keyof typeof KOMENTARZ_AKCJI] : z.lawka ? [KOMENTARZ_ROZMOWY[z.lawka.co][z.lawka.udana ? 0 : 1] + (z.lawka.kartka ? KARTKA_TRENERA[z.lawka.kartka] : '')] : z.rzut ? rzut(z, z.rzut) : z.moment ? [relacja(z.moment)] : z.co ? KOMENTARZ_LAWKI[z.co] : KOMENTARZ[z.typ as Exclude<typeof z.typ, 'moment' | 'akcja'>];
  const nazwa = (id?: number) => (id !== undefined ? s.zawodnicy[id]?.nazwisko : undefined) ?? 'zawodnik';
  return warianty[skrot(s.seed, s.sezon.rok, s.sezon.tydzien, nr) % warianty.length]!
    .replaceAll('{z}', nazwa(z.zawodnik)).replaceAll('{z2}', nazwa(z.zawodnik2))
    .replaceAll('{d}', klub(s, kluby[z.druzyna]).nazwa)
    .replaceAll('{w}', z.wynik.join(':')).replaceAll('{k}', (z.karne ?? [0, 0]).join(':'));
}

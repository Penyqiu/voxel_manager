import { SMACZKI } from '../content/nawiazaniaZagraniczne.ts';
import { tutejsze } from '../sim/club/miejscowe.ts';
import { KOMENTARZ_RZUTU } from '../content/rzuty.ts';
import { KOMENTARZ_AKCJI } from '../content/akcje.ts';
import { KOMENTARZ, KOMENTARZ_SLUPKA } from '../content/komentarz.ts';
import { KOMENTARZ_LAWKI } from '../content/lawka.ts';
import { KARTKA_TRENERA, KOMENTARZ_ROZMOWY } from '../content/zarzad.ts';
import { TEKSTY_MOMENTOW } from '../content/momenty.ts';
import { nowyRng, potasuj, skrot } from '../sim/rng/rng.ts';
import type { StanGry, ZdarzenieMeczu } from '../sim/model/typy.ts';
import { klub, mojKlub } from '../sim/stan.ts';

function relacja(m: NonNullable<ZdarzenieMeczu['moment']>): string {
  const [dobrze, zle] = TEKSTY_MOMENTOW[m.typ].wybory[m.wybor]!.relacja;
  return m.udany === false && zle ? zle : dobrze;
}

function rzut(z: ZdarzenieMeczu, r: NonNullable<ZdarzenieMeczu['rzut']>): readonly string[] {
  const T = KOMENTARZ_RZUTU;
  const teksty = z.typ === 'gol' || z.typ === 'karnyGol' ? (r.miejsce === r.bramkarz ? T.mimo : r.sposob === 2 ? T.podcinka : T.zmylony) : r.miejsce === r.bramkarz && z.typ !== 'pudlo' && z.typ !== 'blok' ? T.obrona : z.typ === 'blok' ? T.mur : T.pudlo;
  return z.karne ? teksty.map((t) => `${t} Karne: {k}.`) : z.typ === 'gol' ? teksty.map((t) => `${t} {w}!`) : teksty;
}

const pula = (z: ZdarzenieMeczu): readonly string[] => (z.slupek ? KOMENTARZ_SLUPKA[z.slupek] : z.akcja ? KOMENTARZ_AKCJI[z.akcja as keyof typeof KOMENTARZ_AKCJI]
  : z.lawka ? [KOMENTARZ_ROZMOWY[z.lawka.co][z.lawka.udana ? 0 : 1] + (z.lawka.kartka ? KARTKA_TRENERA[z.lawka.kartka] : '')] : z.rzut ? rzut(z, z.rzut) : z.moment ? [relacja(z.moment)]
    : z.co ? KOMENTARZ_LAWKI[z.co] : KOMENTARZ[z.typ as Exclude<typeof z.typ, 'moment' | 'akcja'>]);

/**
 * Zdania komentatora do kolejnych zdarzeń meczu. Każda pula jest potasowana z seeda i schodzi po kolei,
 * więc zdanie wraca dopiero, gdy padły wszystkie inne, a ten sam mecz zawsze brzmi tak samo.
 */
export function komentarze(s: StanGry, kluby: readonly [number, number], zdarzenia: readonly ZdarzenieMeczu[]): string[] {
  const kraj = mojKlub(s)?.zagranica;
  const pule = new Map<string, { teksty: string[]; nr: number }>();
  return zdarzenia.map((z) => {
    const zwykle = pula(z);
    const swoje = kraj && (zwykle === KOMENTARZ.pudlo ? SMACZKI[kraj].pudlo : zwykle === KOMENTARZ.gol ? SMACZKI[kraj].gol : null);
    const warianty = [...tutejsze(kraj, zwykle), ...(swoje || [])];
    const klucz = warianty[0]!;
    let p = pule.get(klucz);
    if (!p) pule.set(klucz, p = { teksty: potasuj(nowyRng(skrot(s.seed, s.sezon.rok, s.sezon.tydzien, kluby[0], klucz)), warianty), nr: 0 });
    const nazwa = (id?: number) => (id !== undefined ? s.zawodnicy[id]?.nazwisko : undefined) ?? 'zawodnik';
    return p.teksty[p.nr++ % p.teksty.length]!
      .replaceAll('{z}', nazwa(z.zawodnik)).replaceAll('{z2}', nazwa(z.zawodnik2))
      .replaceAll('{d}', klub(s, kluby[z.druzyna]).nazwa)
      .replaceAll('{w}', z.wynik.join(':')).replaceAll('{k}', (z.karne ?? [0, 0]).join(':'));
  });
}

/** Trzej gracze do pomiarów i testów: klika byle co, gra rozsądnie z ludzkim błędem i liczy wszystko dokładnie. */
import { AKCJE } from '../src/config/akcje.ts';
import { katDo, katStrzalu, ocenObrone, ocenStrzal, podanieDo, poUdanym, RUCHY_ATAKU, RUCHY_OBRONY, samStrzela, szansaDryblingu, szansaGola, szansaPodania, UDERZENIA, wolno } from '../src/sim/match/akcje.ts';
import { losNormalny, losZakres, wybierz, type Rng } from '../src/sim/rng/rng.ts';
import type { Akcja, RuchAkcji, Uklad } from '../src/sim/model/typy.ts';

export type StylAkcji = 'bez' | 'slepo' | 'zwykly' | 'mistrz';


function kandydaci(a: Akcja, uk: Uklad, nr: number, gesto: boolean): { r: RuchAkcji; w: number }[] {
  const w: { r: RuchAkcji; w: number }[] = [];
  const wzor = samStrzela(a.uklad).ocena.gol;
  const oczekiwany = (x: number) => szansaGola(a, wzor, x);
  if (a.strona === 'obrona') {
    for (const typ of RUCHY_OBRONY) if (wolno(a, uk, nr, typ)) for (const kat of gesto ? Array.from({ length: 25 }, (_, i) => (i - 12) * 0.13) : [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2]) for (const moc of gesto ? [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1] : [0.3, 0.6, 0.9]) {
      const r: RuchAkcji = { typ, kat, moc };
      const o = ocenObrone(a, r);
      w.push({ r, w: -((1 - o.odbior - o.faul) * o.gol + o.faul * (o.karny ? 0.75 : 0.07)) });
    }
    return w;
  }
  for (const uderzenie of UDERZENIA) for (const z of gesto ? [-3.1, -2.7, -2.2, -1.5, 0, 1.5, 2.2, 2.7, 3.1] : [-2.4, 0, 2.4]) for (const moc of gesto ? [0.35, 0.5, 0.65, 0.8, 0.95] : [0.5, 0.75]) {
    const r: RuchAkcji = { typ: 'strzal', kat: katStrzalu(uk.kto, z), moc, uderzenie };
    w.push({ r, w: oczekiwany(ocenStrzal(uk, r).gol) });
  }
  const dalej = (r: RuchAkcji, p: number) => w.push({ r, w: p * oczekiwany(samStrzela(poUdanym(uk, r)).ocena.gol) });
  for (const typ of ['podanie', 'dosrodkowanie'] as const) if (wolno(a, uk, nr, typ)) uk.koledzy.forEach((_, i) => {
    const b = podanieDo(uk, i, typ);
    for (const dk of gesto ? [-0.12, 0, 0.12] : [0]) for (const dm of gesto ? [-0.06, 0, 0.08] : [0]) { const r = { ...b, kat: b.kat + dk, moc: Math.min(1, Math.max(0.05, b.moc + dm)) }; dalej(r, szansaPodania(uk, r).p); }
  });
  if (wolno(a, uk, nr, 'drybling')) for (const kat of gesto ? Array.from({ length: 11 }, (_, i) => (i - 5) * 0.25) : [-0.6, 0, 0.6]) for (const moc of gesto ? [0.2, 0.6, 1] : [0.6]) { const r: RuchAkcji = { typ: 'drybling', kat, moc }; dalej(r, szansaDryblingu(uk, r).p); }
  return w;
}

/** Następne zagranie w danym stylu. */
export function wybierzRuch(styl: Exclude<StylAkcji, 'bez'>, a: Akcja, uk: Uklad, nr: number, r: Rng): RuchAkcji {
  if (styl === 'slepo') {
    const typ = wybierz(r, (a.strona === 'atak' ? RUCHY_ATAKU : RUCHY_OBRONY).filter((t) => wolno(a, uk, nr, t)));
    // Nawet na ślepo gracz celuje mniej więcej w bramkę, w kolegę albo w stronę piłki.
    const na = a.strona === 'atak' ? katDo(uk.kto, 52.5, 0) : 0;
    return { typ, kat: na + losZakres(r, -0.6, 0.6), moc: losZakres(r, 0.15, 1), uderzenie: wybierz(r, UDERZENIA) };
  }
  const k = kandydaci(a, uk, nr, styl === 'mistrz');
  if (styl === 'mistrz') return k.reduce((x, y) => (y.w > x.w ? y : x)).r;
  // Zwykły gracz widzi mniej więcej, co się opłaca, i trochę krzywo celuje.
  const naj = k.map((x) => ({ r: x.r, w: x.w * Math.exp(losNormalny(r, 0, 0.55)) })).reduce((x, y) => (y.w > x.w ? y : x)).r;
  const drzenie = naj.typ === 'strzal' ? 0.035 : 0.09;
  return { ...naj, kat: naj.kat + losNormalny(r, 0, drzenie), moc: Math.min(1, Math.max(0.05, naj.moc + losNormalny(r, 0, 0.08))) };
}
export const ILE_RUCHOW = AKCJE.ruchow;

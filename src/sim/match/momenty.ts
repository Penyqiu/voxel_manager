import { MOMENTY as M } from '../../config/kariera.ts';
import { los, losZakres, nowyRng, skrot, szansa, wybierz, wybierzWazony } from '../rng/rng.ts';
import type { DruzynaMeczu, Moment, StanMeczu, TypMomentu, ZawodnikMeczu } from '../model/typy.ts';

/** Ile wyborów ma każda chwila. Pierwszy jest ostrożny i obowiązuje, gdy nikt nie ogląda meczu. */
export const WYBOROW: Record<TypMomentu, 2 | 3> = {
  lider: 3, skurcze: 3, kartka: 3, sedzia: 2, prowadzimy: 3, przegrywamy: 2, karny: 2, bramkarz: 2,
};
/** W tych chwilach ostatni wybór oznacza zmianę zawodnika. */
export const ZE_ZMIANA: ReadonlySet<TypMomentu> = new Set(['lider', 'skurcze', 'kartka']);

/** Dwie albo trzy chwile w meczu, najwyżej jedna w każdym oknie czasu. Losy są osobne, więc nie ruszają reszty meczu. */
export function planMomentow(seed: number, strona: 0 | 1): NonNullable<StanMeczu['momenty']> {
  const rng = nowyRng(skrot(seed, 'momenty'));
  const plan = M.okna.map(([a, b]) => Math.round(losZakres(rng, a, b)));
  if (szansa(rng, 0.5)) plan.splice(Math.floor(los(rng) * 3), 1);
  return { strona, rng, plan, byly: [], morale: [] };
}

export const moznaZmienic = (d: DruzynaMeczu): boolean => d.zmiany > 0 && d.lawka.some((i) => d.zawodnicy[i]!.pozycja !== 'BR');

const wPolu = (d: DruzynaMeczu): ZawodnikMeczu[] => d.boisko.slice(1).filter((i) => i >= 0).map((i) => d.zawodnicy[i]!);

/** Czy po tej fazie gra ma stanąć i zapytać trenera. */
export function szukajMomentu(st: StanMeczu): Moment | null {
  const m = st.momenty;
  if (!m || st.koniec || st.seria) return null;
  const d = st.druzyny[m.strona];
  const nasza = st.nastepna.druzyna === m.strona;
  const gole = [d.staty.gole, st.druzyny[m.strona === 0 ? 1 : 0].staty.gole] as const;
  const bilans = gole[0] - gole[1];
  const byl = (t: TypMomentu) => m.byly.includes(t);
  const pole = wPolu(d);
  // Te dwie chwile tworzy sam mecz, więc nie czekają na swoje okno.
  if (nasza && st.nastepna.typ === 'karny' && !byl('karny')) {
    const strzelec = pole.find((z) => z.id === d.taktyka.karny)?.id ?? pole.reduce((a, z) => (z.cechy.strzal > a.cechy.strzal ? z : a)).id;
    const mlody = pole.filter((z) => z.wiek <= M.karny.wiek && z.id !== strzelec && z.pozycja !== 'OB').sort((a, b) => b.cechy.strzal - a.cechy.strzal)[0];
    if (mlody) return { typ: 'karny', zawodnik: mlody.id };
  }
  if (nasza && (st.nastepna.typ === 'rozny' || st.nastepna.typ === 'wolny') && bilans === -1 && st.sekunda >= M.bramkarz.od && d.boisko[0]! >= 0 && !byl('bramkarz')) {
    return { typ: 'bramkarz', zawodnik: d.zawodnicy[d.boisko[0]!]!.id };
  }
  if (m.byly.length >= M.najwyzej || !m.plan.length || st.sekunda < m.plan[0]! || st.nastepna.typ !== 'gra') return null;
  m.plan.shift();
  const pula: { moment: Moment; waga: number }[] = [];
  const dodaj = (moment: Moment, waga: number) => { if (!byl(moment.typ)) pula.push({ moment, waga }); };
  const naj = pole.reduce((a, z) => (z.ocena + (z.charakter === 'lider' ? 1 : 0) > a.ocena + (a.charakter === 'lider' ? 1 : 0) ? z : a));
  dodaj({ typ: 'lider', zawodnik: naj.id }, 2);
  dodaj({ typ: 'sedzia' }, 1.5);
  const zmeczeni = pole.filter((z) => z.kondycja < M.skurcze.ponizej);
  if (zmeczeni.length && st.sekunda >= M.okna[1][0]) dodaj({ typ: 'skurcze', zawodnik: wybierz(m.rng, zmeczeni).id }, 4);
  const zKartka = pole.filter((z) => z.zolte > 0).sort((a, b) => +(b.charakter === 'awanturnik') - +(a.charakter === 'awanturnik'))[0];
  if (zKartka) dodaj({ typ: 'kartka', zawodnik: zKartka.id }, 4);
  if (bilans === 1 && st.sekunda >= M.okna[1][0]) dodaj({ typ: 'prowadzimy' }, 6);
  if (bilans < 0 && st.sekunda >= 1500) dodaj({ typ: 'przegrywamy' }, 5);
  return wybierzWazony(m.rng, pula, (x) => x.waga)?.moment ?? null;
}

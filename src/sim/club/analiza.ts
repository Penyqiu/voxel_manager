import { PRZEPISY } from '../../config/epoka.ts';
import { ANALIZA as A } from '../../config/zarzad.ts';
import { DIAGNOZY, type Diagnoza, type RaportMeczu, type StanGry } from '../model/typy.ts';

/** Czy ostatni mecz to porażka z danymi do obejrzenia. */
export function przegrany(s: StanGry): RaportMeczu | null {
  const r = s.raport;
  if (!r?.przebieg || r.walkower) return null;
  const ja = r.dom === s.klubGracza ? 0 : 1;
  const [a, b] = r.karne ?? r.wynik;
  return (ja ? b - a : a - b) < 0 ? r : null;
}

/** Czy po porażce wciąż można postawić diagnozę. */
export const analizaCzeka = (s: StanGry): boolean => !s.analiza && przegrany(s) !== null;

/** Ile zaszkodziła nam każda rzecz, od największej. Liczy się tylko to, co widać w raporcie. */
export function diagnozy(r: RaportMeczu, ja: 0 | 1): { co: Diagnoza; ile: number }[] {
  const on = ja ? 0 : 1;
  const [my, oni] = [r.staty[ja], r.staty[on]];
  const pozne = r.gole.filter((g) => g.druzyna === on && g.minuta > 70).length;
  const posiadanie = my.posiadanie / (my.posiadanie + oni.posiadanie || 1);
  const udane = (x: typeof my) => x.udaneRozegrania / (x.rozegrania || 1);
  const ile: Record<Diagnoza, number> = {
    koncowka: pozne + Math.max(0, oni.strzalyPo70 / (oni.strzaly || 1) - 0.25) * 2,
    srodek: Math.max(0, 0.5 - posiadanie) * 7 + Math.max(0, udane(oni) - udane(my)) * 4,
    skutecznosc: Math.max(0, my.xg - my.gole),
    obrona: Math.max(0, oni.xg - 1),
    dyscyplina: my.czerwone * 1.6 + Math.max(0, my.zolte - 1) * 0.35,
    pech: Math.max(0, my.xg - oni.xg) * 1.3 + Math.max(0, oni.gole - oni.xg) * 0.45,
  };
  return DIAGNOZY.map((co) => ({ co, ile: ile[co] * A.wagi[co] })).sort((a, b) => b.ile - a.ile);
}

export function postawDiagnoze(s: StanGry, wybor: Diagnoza): string | null {
  const r = przegrany(s);
  if (!r) return 'Nie ma czego analizować.';
  if (s.analiza) return 'Diagnoza już zapadła.';
  if (!DIAGNOZY.includes(wybor)) return 'Nie ma takiej diagnozy.';
  const lista = diagnozy(r, r.dom === s.klubGracza ? 0 : 1);
  const moja = lista.findIndex((x) => x.co === wybor);
  s.analiza = { wybor, trafnosc: moja === 0 ? 2 : moja === 1 || lista[0]!.ile - lista[moja]!.ile < A.blisko ? 1 : 0 };
  return null;
}

/** Skutek diagnozy w najbliższym meczu. Z programem do analizy każda trafia mocniej, w obie strony. */
export const silaDiagnozy = (rok: number, trafnosc: 0 | 1 | 2): number => Math.round(A.sila[trafnosc] * (rok >= PRZEPISY.analiza.od ? PRZEPISY.analiza.mnoznik : 1) * 100) / 100;
export const silaAnalizy = (s: StanGry): number => (s.analiza ? silaDiagnozy(s.sezon.rok, s.analiza.trafnosc) : 0);

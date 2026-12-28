import { MECZ } from '../../config/mecz.ts';
import { TEKSTY_RAPORTU } from '../../content/raport.ts';
import type { DruzynaMeczu, PrzyczynaWyniku, StanMeczu, StrefaCzynnika } from '../model/typy.ts';
import { wynikMeczu } from './silnik.ts';

/** Poniżej tego wpływu na bilans goli czynnik nie zasługuje na zdanie w raporcie. */
const PROG = 0.12;

const kondycja = (d: DruzynaMeczu): number => {
  const z = d.zawodnicy.filter((x) => x.wszedl >= 0 && x.zszedl < 0);
  return z.reduce((a, x) => a + x.kondycja, 0) / Math.max(1, z.length);
};

/** 2-3 najważniejsze przyczyny wyniku z perspektywy drużyny `ja`, wszystkie policzone z danych meczu. */
export function przyczynyWyniku(st: StanMeczu, ja: 0 | 1): PrzyczynaWyniku[] {
  const m = st.druzyny[ja];
  const r = st.druzyny[ja === 0 ? 1 : 0];
  const w = wynikMeczu(st);
  if (st.walkower >= 0) {
    return [{ czynnik: 'oslabienie', wplyw: st.walkower === ja ? -3 : 3, tekst: TEKSTY_RAPORTU.walkower(st.walkower === ja, MECZ.minZawodnikow) }];
  }
  const roznica = (k: StrefaCzynnika) => m.wklad[k] - r.wklad[k];
  const dane = {
    ja: m, rywal: r, kondycjaJa: Math.round(kondycja(m)), kondycjaRywal: Math.round(kondycja(r)),
  };
  const czynniki = (['sila', 'taktyka', 'zmeczenie', 'oslabienie', 'boisko', 'skutecznosc', 'bramkarz'] as const)
    .map((czynnik) => ({ czynnik, wplyw: roznica(czynnik) }))
    .filter((c) => Math.abs(c.wplyw) >= PROG)
    .sort((a, b) => Math.abs(b.wplyw) - Math.abs(a.wplyw));
  const bilans = w[ja] - w[ja === 0 ? 1 : 0];
  // Najpierw czynniki zgodne z wynikiem: gracz pyta „dlaczego przegrałem”, a nie „co mimo to działało”.
  const zgodne = czynniki.filter((c) => bilans === 0 || Math.sign(c.wplyw) === Math.sign(bilans));
  const wybrane = [...zgodne, ...czynniki.filter((c) => !zgodne.includes(c))].slice(0, 3);
  const wynik: PrzyczynaWyniku[] = wybrane.map((c) => ({ ...c, tekst: TEKSTY_RAPORTU[c.czynnik](c.wplyw > 0, dane) }));
  const los = wybrane.filter((c) => c.czynnik === 'skutecznosc' || c.czynnik === 'bramkarz').reduce((a, c) => a + Math.abs(c.wplyw), 0);
  const trwale = wybrane.filter((c) => c.czynnik !== 'skutecznosc' && c.czynnik !== 'bramkarz').reduce((a, c) => a + Math.abs(c.wplyw), 0);
  if (los > trwale * 1.5) wynik.push({ czynnik: 'los', wplyw: 0, tekst: TEKSTY_RAPORTU.los(m.staty.xg, r.staty.xg) });
  while (wynik.length < 2) {
    wynik.push(wynik.length === 0
      ? { czynnik: 'los', wplyw: 0, tekst: TEKSTY_RAPORTU.wyrownany(m.staty.xg, r.staty.xg) }
      : { czynnik: 'sila', wplyw: 0, tekst: TEKSTY_RAPORTU.strzaly(m, r) });
  }
  return wynik.slice(0, 3);
}

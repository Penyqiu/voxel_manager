import { DERBY } from '../../config/klub.ts';
import { ogranicz } from '../liczby.ts';
import { skrot } from '../rng/rng.ts';
import type { Mecz, StanGry } from '../model/typy.ts';
import { klub, klubyLigi, mojaKadra, mojKlub, pelnaNazwa, taSamaLiga, wiadomosc, zmienMorale } from '../stan.ts';

/** Rywal zostaje, dopóki gra w tej samej lidze. Potem wraca najstarszy znajomy albo nowy klub zza miedzy. */
export function wyznaczRywala(s: StanGry): void {
  const moj = mojKlub(s);
  const d = s.derby;
  if (d.rywal && d.rywal !== moj.id && taSamaLiga(klub(s, d.rywal), moj)) return;
  const spotkania = (id: number) => (d.bilanse[id] ?? [0, 0, 0]).reduce((a, b) => a + b, 0);
  const odleglosc = (id: number) => skrot(s.seed, 'miedza', Math.min(id, moj.id), Math.max(id, moj.id));
  const [r] = klubyLigi(s, moj.poziom, moj.zagranica).filter((k) => k.id !== moj.id)
    .sort((a, b) => spotkania(b.id) - spotkania(a.id) || odleglosc(a.id) - odleglosc(b.id));
  d.rywal = r!.id;
  wiadomosc(s, `Rywal zza miedzy w tym sezonie: ${pelnaNazwa(r!)}. Na derby przyjdzie więcej ludzi.`);
}

export const jestDerby = (s: StanGry, m: { dom: number; gosc: number }): boolean =>
  s.klubGracza > 0 && s.derby.rywal > 0
  && ((m.dom === s.klubGracza && m.gosc === s.derby.rywal) || (m.gosc === s.klubGracza && m.dom === s.derby.rywal));

/** Kto przegrał ostatnie derby, wychodzi z zadrą: im dłuższa seria, tym mocniej. */
export function zadra(s: StanGry, id: number, m: { dom: number; gosc: number }): number {
  if (!jestDerby(s, m)) return 0;
  const seria = s.derby.serie[s.derby.rywal] ?? 0;
  const przegranych = id === s.klubGracza ? -seria : seria;
  return przegranych > 0 ? Math.min(DERBY.zadraMax, przegranych * DERBY.zadra) : 0;
}

/** Pamięć derbów, nastroje i reputacja. `bilans` to wynik z naszej strony, w pucharze razem z karnymi. */
export function poDerbach(s: StanGry, m: Mecz, bilans: number): void {
  if (!jestDerby(s, m)) return;
  const { rywal, bilanse, serie } = s.derby;
  const b = (bilanse[rywal] ??= [0, 0, 0]);
  b[bilans > 0 ? 0 : bilans === 0 ? 1 : 2]++;
  const seria = serie[rywal] ?? 0;
  serie[rywal] = bilans === 0 ? 0 : Math.sign(seria) === Math.sign(bilans) ? seria + Math.sign(bilans) : Math.sign(bilans);
  const k = mojKlub(s);
  k.reputacja = ogranicz(k.reputacja + Math.sign(bilans) * DERBY.reputacja, 0, 100);
  for (const z of mojaKadra(s)) zmienMorale(z, Math.sign(bilans) * 4 * DERBY.morale);
  const nazwa = pelnaNazwa(klub(s, rywal));
  if (bilans > 0) wiadomosc(s, `Derby wygrane! ${nazwa} zapamięta tę porażkę do rewanżu.`, 'dobra');
  if (bilans < 0) wiadomosc(s, `Derby przegrane. ${nazwa} śpiewa pod naszą remizą, a my mamy co odrabiać.`, 'zla');
}

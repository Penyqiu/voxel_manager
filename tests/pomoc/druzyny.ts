import { wybierzSklad } from '../../src/sim/ai/sklad.ts';
import { nowyMecz, rozegrajMecz, type StronaMeczu } from '../../src/sim/match/silnik.ts';
import { nowaKadra, pustaTaktyka } from '../../src/sim/model/generator.ts';
import type { DecyzjaMeczu, Klub, Poziom, StanMeczu, Taktyka, Zawodnik } from '../../src/sim/model/typy.ts';
import { nowyRng, skrot } from '../../src/sim/rng/rng.ts';

/** Klub testowy o dokładnie zadanej sile i wypoczętej kadrze. */
export function klubTestowy(seed: number, sila: number, poziom: Poziom = 8, taktyka: Partial<Taktyka> = {}, nrId = 1): { klub: Klub; zawodnicy: Record<number, Zawodnik> } {
  let id = nrId * 1000;
  const kadra = nowaKadra(nowyRng(skrot(seed, 'kadra')), () => ++id, sila, poziom, 1998);
  for (const z of kadra) { z.kondycja = 97; z.morale = 50; }
  const t = { ...pustaTaktyka(), ...taktyka };
  const klub: Klub = {
    id: nrId, nazwa: `Klub ${nrId}`, miejscowosc: 'Test', poziom, kadra: kadra.map((z) => z.id),
    barwy: { koszulka: '#ffffff', dodatek: '#000000', spodenki: '#000000', wzor: 'gladkie' },
    taktyka: { ...t, ...wybierzSklad(kadra, t.formacja) },
    saldo: 0, reputacja: 50, stadion: 0, budowa: null, cenaBiletu: 5, trening: 'luz', zgranie: 0, styl: 'wyrownany',
    ambicja: 0, ostatniWBKlasie: false, sponsor: 1, historia: [], tytuly: 0,
  };
  return { klub, zawodnicy: Object.fromEntries(kadra.map((z) => [z.id, z])) };
}

export const strona = (k: { klub: Klub; zawodnicy: Record<number, Zawodnik> }, gracz = false, bonus = 0): StronaMeczu => ({ ...k, gracz, bonus });

export function meczTestowy(seed: number, a: StronaMeczu, b: StronaMeczu, decyzje: DecyzjaMeczu[] = []): StanMeczu {
  return rozegrajMecz(nowyMecz(seed, a.klub.poziom, a, b), decyzje);
}

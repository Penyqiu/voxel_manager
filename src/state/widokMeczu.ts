import { OSWIETLENIE } from '../config/klub.ts';
import { pogodaMeczu, stadionMeczowy, type Pogoda } from '../sim/club/finanse.ts';
import { barwyKlubu } from '../sim/club/sponsorzy.ts';
import { strojeMeczowe } from '../sim/club/stroje.ts';
import { NA_DRUZYNE } from '../sim/match/os.ts';
import type { Barwy, Klub, Mecz, StanGry, StanMeczu } from '../sim/model/typy.ts';
import { klub, miesiac } from '../sim/stan.ts';

export type Pora = 'lato' | 'jesien' | 'zima' | 'wiosna';
export function poraRoku(tydzien: number): Pora {
  const m = miesiac(tydzien);
  if (m === 'lipiec' || m === 'sierpień' || m === 'czerwiec') return 'lato';
  if (m === 'wrzesień' || m === 'październik') return 'jesien';
  return m === 'styczeń' || m === 'luty' ? 'zima' : 'wiosna';
}

export interface OprawaMeczu {
  stadion: number;
  budowa: { cel: number; postep: number } | null;
  pora: Pora;
  pogoda: Pogoda;
  wieczor: boolean;
  barwy: [Barwy, Barwy];
  zapasowe: boolean;
}
export const budowaKlubu = (k: Klub): OprawaMeczu['budowa'] =>
  (k.budowa ? { cel: k.budowa.cel, postep: (k.budowa.razem - k.budowa.zostalo + 0.5) / k.budowa.razem } : null);

/** Obiekt, pogoda i stroje meczu. Stadion to zawsze ten, na którym gospodarz faktycznie gra. */
export function oprawaMeczu(s: StanGry, m: Mecz): OprawaMeczu {
  const dom = klub(s, m.dom);
  const poziom = stadionMeczowy(dom);
  // Na wynajętym obiekcie nie ma naszego placu budowy.
  const budowa = poziom === dom.stadion ? budowaKlubu(dom) : null;
  return {
    stadion: poziom, budowa, pora: poraRoku(s.sezon.tydzien), pogoda: pogodaMeczu(s, s.sezon.tydzien, m.dom),
    wieczor: poziom >= OSWIETLENIE && m.kolejka % 3 === 0, ...strojeMeczowe(barwyKlubu(s, dom), barwyKlubu(s, klub(s, m.gosc))),
  };
}

const BRAMKARZ: readonly Barwy[] = [
  { koszulka: '#8bc34a', dodatek: '#33691e', spodenki: '#33691e', wzor: 'gladkie' },
  { koszulka: '#ff9800', dodatek: '#5d3a00', spodenki: '#3e2723', wzor: 'gladkie' },
];

export function wygladLudzi(s: StanGry, st: StanMeczu, barwy: readonly [Barwy, Barwy]) {
  return ([0, 1] as const).flatMap((d) => Array.from({ length: NA_DRUZYNE }, (_, i) => {
    const zm = st.druzyny[d].zawodnicy[i];
    if (!zm) return null;
    const bramkarz = zm.pozycja === 'BR';
    return { barwy: bramkarz ? BRAMKARZ[d]! : barwy[d], ...s.zawodnicy[zm.id]!.wyglad, bramkarz };
  }));
}

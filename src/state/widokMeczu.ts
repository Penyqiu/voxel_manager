import { SMACZKI } from '../content/nawiazaniaZagraniczne.ts';
import { tutejsze } from '../sim/club/miejscowe.ts';
import type { Swiatlo } from '../config/widok3d.ts';
import { epoka, type Epoka } from '../config/epoka.ts';
import { REKLAMY } from '../content/turnieje.ts';
import { OSWIETLENIE } from '../config/klub.ts';
import { pogodaMeczu, stadionMeczowy, type Pogoda } from '../sim/club/finanse.ts';
import { barwyKlubu } from '../sim/club/sponsorzy.ts';
import { strojeMeczowe } from '../sim/club/stroje.ts';
import { NA_DRUZYNE } from '../sim/match/os.ts';
import type { Barwy, Klub, Kraj, Mecz, StanGry, StanMeczu, StanMurawy, Wies, Zawodnik } from '../sim/model/typy.ts';
import { TRANSPARENTY } from '../content/sezon.ts';
import { twarz } from '../sim/model/twarz.ts';
import { nazwaZawodnika } from '../sim/model/zawodnik.ts';
import { skrot } from '../sim/rng/rng.ts';
import { jestDerby } from '../sim/season/derby.ts';
import { zNemezisem } from '../sim/season/nemezis.ts';
import { miejsceKlubu } from '../sim/season/tabela.ts';
import { stanMurawy } from '../sim/season/warunki.ts';
import { mojKlub, klub, miesiac } from '../sim/stan.ts';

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
  swiatlo: Swiatlo;
  derby: boolean;
  barwy: [Barwy, Barwy];
  zapasowe: boolean;
  murawa: StanMurawy;
  transparenty: string[];
  wies: Wies | null;
  kraj?: Kraj | undefined;
  epoka: Epoka;
  /** Tablice przy boisku. */
  reklamy: readonly string[];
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
    swiatlo: poziom >= OSWIETLENIE && (m.europa || m.kolejka % 3 === 0) ? 'wieczor' : m.kolejka % 2 === 0 && pogodaMeczu(s, s.sezon.tydzien, m.dom) === 'slonce' ? 'zachod' : 'dzien',
    derby: jestDerby(s, m), ...strojeMeczowe(barwyKlubu(s, dom), barwyKlubu(s, klub(s, m.gosc))),
    murawa: stanMurawy(s, s.sezon.tydzien, m.dom), transparenty: hasla(s, m),
    epoka: epoka(s.sezon.rok), reklamy: REKLAMY[epoka(s.sezon.rok)]!,
    // Wynajęty stadion stoi w innej miejscowości.
    wies: m.dom === s.klubGracza && poziom === dom.stadion ? s.wies : null, kraj: dom.zagranica,
  };
}

/** Kibice malują to, o czym się mówi: ostatni wynik, tabelę, derby i powracającego rywala. */
export function hasla(s: StanGry, m: Mecz): string[] {
  const los = skrot(s.seed, 'hasla', s.sezon.rok, m.id);
  const uSiebie = m.dom === s.klubGracza;
  const kraj = m.europa ? undefined : mojKlub(s).zagranica;
  const ostatni = s.sezon.mecze.filter((x) => x.wynik && x.kolejka < m.kolejka && (x.dom === s.klubGracza || x.gosc === s.klubGracza)).sort((a, b) => b.kolejka - a.kolejka)[0];
  const [my, oni] = ostatni ? (ostatni.dom === s.klubGracza ? ostatni.wynik! : [ostatni.wynik![1], ostatni.wynik![0]]) : [0, 0];
  const miejsce = miejsceKlubu(s, s.klubGracza);
  const zeszly = (rok: number) => rok === s.sezon.rok - 1;
  const idol = s.zawodnicy[s.kibice.ulubieniec];
  const murawa = stanMurawy(s, s.sezon.tydzien, m.dom);
  const tematy: (keyof typeof TRANSPARENTY | false)[] = uSiebie ? [
    zNemezisem(s, m) && 'nemezis', jestDerby(s, m) && 'derby', s.kibice.nastroj < 25 && 'zle',
    !!ostatni && (my - oni >= 3 ? 'pogrom' : my - oni <= -3 ? 'kleska' : my > oni ? 'wygrana' : my < oni && 'porazka'),
    m.kolejka <= 3 && s.kariera.some((x) => zeszly(x.rok) && x.wydarzenie === 'awans') && 'awans',
    m.kolejka > 3 && (miejsce === 1 ? 'lider' : miejsce >= 9 && 'dol'), s.kronika.seria >= 5 && 'seria', s.afera.slady > 0 && 'afera',
    murawa === 'snieg' && 'zima', murawa === 'bloto' && 'bloto', s.puchary.some((x) => zeszly(x.rok)) && 'puchar', !!idol && idol.klubId === s.klubGracza && 'idol', 'zwykle',
  ] : [jestDerby(s, m) && 'derby', murawa === 'snieg' && 'zima', murawa === 'bloto' && 'bloto', 'zwykle'];
  return tematy.filter((x) => x !== false).slice(0, 3).map((x) => {
    const pula: readonly string[] = x === 'zwykle' && kraj ? SMACZKI[kraj].transparenty : tutejsze(kraj, TRANSPARENTY[x]);
    return pula[los % pula.length]!.replace('{n}', s.nemezis?.nazwa ?? '').replace('{w}', `${my}:${oni}`).replace('{ile}', String(s.kronika.seria)).replace('{z}', idol ? nazwaZawodnika(idol) : '').toUpperCase();
  });
}

const BRAMKARZ: readonly Barwy[] = [
  { koszulka: '#8bc34a', dodatek: '#33691e', spodenki: '#33691e', wzor: 'gladkie' },
  { koszulka: '#ff9800', dodatek: '#5d3a00', spodenki: '#3e2723', wzor: 'gladkie' },
];

export const wygladPilkarza = (z: Pick<Zawodnik, 'id' | 'wiek' | 'wyglad'>, barwy: Barwy, d: 0 | 1, bramkarz: boolean, rok: number) =>
  ({ barwy: bramkarz ? BRAMKARZ[d]! : barwy, twarz: twarz(z, epoka(rok)), bramkarz, epoka: epoka(rok), nr: z.id });

/** Nazwiska w kolejności osi czasu. */
export const nazwiskaLudzi = (s: StanGry, st: StanMeczu): (string | null)[] =>
  st.druzyny.flatMap((d) => Array.from({ length: NA_DRUZYNE }, (_, i) => { const z = d.zawodnicy[i]; return z ? s.zawodnicy[z.id]!.nazwisko : null; }));

export function wygladLudzi(s: StanGry, st: StanMeczu, barwy: readonly [Barwy, Barwy]) {
  return ([0, 1] as const).flatMap((d) => Array.from({ length: NA_DRUZYNE }, (_, i) => {
    const zm = st.druzyny[d].zawodnicy[i];
    if (!zm) return null;
    return wygladPilkarza(s.zawodnicy[zm.id]!, barwy[d], d, zm.pozycja === 'BR', s.sezon.rok);
  }));
}

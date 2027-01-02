import { SZTAB } from '../../config/otoczenie.ts';
import { POWROTY as P } from '../../config/powroty.ts';
import { PO_MECZU_DAWNI } from '../../content/powroty.ts';
import { ile, ogranicz } from '../liczby.ts';
import { skrot } from '../rng/rng.ts';
import { nazwaZawodnika } from '../model/zawodnik.ts';
import type { Dawny, LosDawnego, Mecz, Rola, StanGry, Uczucie, Zawodnik } from '../model/typy.ts';
import { klub, mojKlub, nazwaSezonu, pelnaNazwa, tydzienBezwzgledny, wiadomosc, zmienMorale } from '../stan.ts';
import { nowyAsystent } from './asystent.ts';
import { maWSztabie, zmienNastroj } from './otoczenie.ts';

/** Zapisuje odchodzącego w pamięci klubu. Trzeba wołać, zanim zawodnik straci opaskę i miejsce w kadrze. */
export function zapamietaj(s: StanGry, z: Zawodnik, powod: Dawny['powod'], dodatek = 0): void {
  const dorobek = s.kronika.ludzie[z.id];
  const mecze = dorobek?.mecze ?? 0;
  if (z.wypozyczenie || (mecze < P.odMeczow && !(z.wychowanek && mecze > 0))) return;
  const uczucie = (z.morale - 50) * P.morale + Math.min(P.stazNajwyzej, mecze / P.naMecze) + (z.wychowanek ? P.wychowanek : 0)
    + (s.kapitan === z.id ? P.kapitan : 0) + (s.kibice.ulubieniec === z.id ? P.ulubieniec : 0) + (z.obietnica ? P.zawiedziony : 0)
    // Kto sam prosił o transfer, ten dziękuje za zgodę.
    + (powod === 'sprzedany' && z.chceOdejsc ? P.puszczony : P.rozstanie[powod]) + dodatek;
  const d: Dawny = { id: z.id, nazwa: nazwaZawodnika(z), klub: pelnaNazwa(mojKlub(s)), rok: s.sezon.rok, wiek: z.wiek, pozycja: z.pozycja, mecze, gole: dorobek?.gole ?? 0, uczucie: Math.round(ogranicz(uczucie, -100, 100)), powod, ostatnio: 0 };
  const waga = (x: Dawny) => x.mecze + Math.abs(x.uczucie) / 2 + (x.prezent ? 100 : 0);
  s.dawni = [...s.dawni.filter((x) => x.id !== z.id), d].sort((a, b) => waga(b) - waga(a) || a.id - b.id).slice(0, P.najwyzej);
}

export const uczucieDawnego = (d: Dawny): Uczucie => (d.uczucie >= P.cieplo ? 'cieple' : d.uczucie <= P.zimno ? 'zimne' : 'obojetne');

/** Co teraz robi. Wynika z numeru zawodnika i wieku, więc nie trzeba tego zapisywać. */
export function losDawnego(s: StanGry, d: Dawny): LosDawnego {
  const z = s.zawodnicy[d.id];
  if (z && z.klubId !== null) return z.klubId === s.klubGracza ? 'unas' : 'gra';
  if (s.sztab.some((x) => x.nazwa === d.nazwa)) return 'sztab';
  if (z || s.sezon.rok === d.rok) return 'odpoczywa';
  const x = skrot(s.seed, 'los', d.id) % 100;
  return x < 40 && d.wiek + s.sezon.rok - d.rok >= P.trenerOd ? 'trener' : x < 72 ? 'firma' : 'kibic';
}

/** Dawni zawodnicy klubu, który teraz prowadzimy. */
export const naszeLegendy = (s: StanGry): Dawny[] => { const nazwa = pelnaNazwa(mojKlub(s)); return s.dawni.filter((d) => d.klub === nazwa); };

/** Kto z dawnych zagra przeciwko nam w tym meczu. */
export function dawniURywala(s: StanGry, m: { dom: number; gosc: number } | undefined): Dawny[] {
  if (!m) return [];
  const rywal = m.dom === s.klubGracza ? m.gosc : m.dom;
  return naszeLegendy(s).filter((d) => s.zawodnicy[d.id]?.klubId === rywal);
}

/** Kandydaci na bohatera powrotu. */
export function kandydaciPowrotu(s: StanGry, w: { los: LosDawnego | 'rywal' | 'dowolny'; uczucie: Uczucie }, m: Mecz | undefined): Dawny[] {
  const pula = w.los === 'rywal' ? dawniURywala(s, m) : naszeLegendy(s);
  const teraz = tydzienBezwzgledny(s);
  return pula.filter((d) => {
    if (uczucieDawnego(d) !== w.uczucie || (d.ostatnio && teraz - d.ostatnio < P.odstep)) return false;
    const los = losDawnego(s, d);
    return w.los === 'rywal' || (w.los === 'dowolny' ? los !== 'unas' && los !== 'sztab' && los !== 'odpoczywa' : los === w.los);
  });
}

export const dawny = (s: StanGry, id: number | undefined): Dawny | undefined => (id === undefined ? undefined : s.dawni.find((d) => d.id === id));

export function zmienUczucie(d: Dawny, ile: number): void {
  d.uczucie = Math.round(ogranicz(d.uczucie + ile, -100, 100));
}

export const opisDorobku = (d: Pick<Dawny, 'mecze' | 'gole'>): string => `${ile(d.mecze, 'mecz', 'mecze', 'meczów')}${d.gole ? ` i ${ile(d.gole, 'gol', 'gole', 'goli')}` : ''}`;

export const wypelnijDawnego = (s: StanGry, d: Dawny, tekst: string): string => {
  const gdzie = s.zawodnicy[d.id]?.klubId;
  return tekst.replaceAll('{d-rok}', nazwaSezonu(d.rok)).replaceAll('{d-mecze}', opisDorobku(d))
    .replaceAll('{d-klub}', gdzie ? pelnaNazwa(klub(s, gdzie)) : 'z sąsiedztwa').replaceAll('{d}', d.nazwa);
};

/** Wolne miejsce w sztabie, które dawny zawodnik może zająć. */
export function miejsceWSztabie(s: StanGry, d: Pick<Dawny, 'pozycja'> | undefined): Rola | null {
  if (s.sztab.length >= SZTAB.miejsc) return null;
  const kolejno: readonly Rola[] = d?.pozycja === 'BR' ? ['bramkarze', 'asystent', 'skaut'] : ['asystent', 'skaut', 'bramkarze'];
  return kolejno.find((r) => !maWSztabie(s, r)) ?? null;
}

export function doSztabu(s: StanGry, d: Pick<Dawny, 'pozycja' | 'nazwa'>): Rola | null {
  const rola = miejsceWSztabie(s, d);
  if (!rola) return null;
  s.sztab.push({ rola, nazwa: d.nazwa });
  if (rola === 'asystent') s.asystent = nowyAsystent();
  return rola;
}

/** Przed meczem: brawa dla lubianych, a rozżaleni wychodzą na boisko z zadrą. */
export function zapowiedzDawnych(s: StanGry, m: Mecz | undefined): void {
  const oni = dawniURywala(s, m).filter((d) => uczucieDawnego(d) !== 'obojetne');
  for (const d of oni) if (uczucieDawnego(d) === 'zimne') zmienMorale(s.zawodnicy[d.id]!, P.zadra);
  const naj = oni.sort((a, b) => Math.abs(b.uczucie) - Math.abs(a.uczucie))[0];
  if (!naj || s.zdarzenie?.dawny) return;
  wiadomosc(s, wypelnijDawnego(s, naj, PO_MECZU_DAWNI.przed[uczucieDawnego(naj) as 'cieple' | 'zimne']));
}

/** Gole dawnych zawodników bolą inaczej niż cudze. */
export function dawniPoMeczu(s: StanGry, m: Mecz): void {
  const onas = m.dom === s.klubGracza ? 1 : 0;
  for (const d of dawniURywala(s, m)) {
    const u = uczucieDawnego(d);
    if (u === 'obojetne' || !m.gole.some((g) => g.druzyna === onas && g.zawodnik === d.id)) continue;
    const pula = PO_MECZU_DAWNI[u === 'cieple' ? 'golCieply' : 'golZimny'];
    zmienNastroj(s, u === 'cieple' ? P.golCieply : P.golZimny);
    wiadomosc(s, wypelnijDawnego(s, d, pula[skrot(s.seed, 'golDawnego', s.sezon.rok, m.id) % pula.length]!), u === 'cieple' ? 'info' : 'zla');
  }
}

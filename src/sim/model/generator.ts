import { KADRA } from '../../config/zawodnicy.ts';
import { LIGI, PIERWSZY_ROK, POZIOM_KONTRAKTOW } from '../../config/ligi.ts';
import { BARWY, KLUBY } from '../../content/kluby.ts';
import { losInt, losNormalny, potasuj, wybierz, wybierzWazony, type Rng } from '../rng/rng.ts';
import { dopasujSile, nowyZawodnik, pensjaRynkowa, silaZawodnika } from './zawodnik.ts';
import { POZIOMY, POZYCJE, type Barwy, type Klub, type Poziom, type Pozycja, type StylAI, type Taktyka, type Zawodnik } from './typy.ts';

/** Średnia siła najlepszej jedenastki w ustawieniu 4-4-2, bez względu na kontuzje. */
export function silaKadry(z: readonly Zawodnik[]): number {
  const potrzeba: Record<Pozycja, number> = { BR: 1, OB: 4, PO: 4, NA: 2 };
  let suma = 0;
  for (const p of POZYCJE) {
    const s = z.filter((x) => x.pozycja === p).map(silaZawodnika).sort((a, b) => b - a);
    for (let i = 0; i < potrzeba[p]; i++) suma += s[i] ?? (s.at(-1) ?? 30) - 8;
  }
  return suma / 11;
}

export function nowaKadra(r: Rng, id: () => number, sila: number, poziom: Poziom, rok: number): Zawodnik[] {
  const kadra: Zawodnik[] = [];
  const dodaj = (p: Pozycja) => kadra.push(nowyZawodnik(r, id(), { pozycja: p, sila: losNormalny(r, sila - 2, 3.4), poziom, rok }));
  for (const p of POZYCJE) for (let i = 0; i < KADRA.uklad[p]; i++) dodaj(p);
  for (let i = losInt(r, -1, 2); i > 0; i--) dodaj(wybierz(r, ['OB', 'PO', 'NA'] as const));
  const d = sila - silaKadry(kadra);
  for (const z of kadra) {
    const nowa = silaZawodnika(z) + d;
    dopasujSile(z.cechy, z.pozycja, nowa);
    z.potencjal = Math.min(97, Math.max(z.potencjal + d, silaZawodnika(z)));
    z.kontrakt.pensja = pensjaRynkowa(silaZawodnika(z), poziom);
  }
  return kadra;
}

export const pustaTaktyka = (): Taktyka => ({
  formacja: '4-4-2', pressing: 0, tempo: 0, nastawienie: 0,
  sklad: Array<number>(11).fill(0), lawka: [], karny: 0, rozny: 0, wolny: 0, wariantRoznego: 'bliski', wariantWolnego: 'strzal', autoZmiany: true,
});

const STYLE: { s: StylAI; w: number }[] = [
  { s: 'wyrownany', w: 4 }, { s: 'ofensywny', w: 2 }, { s: 'defensywny', w: 2 }, { s: 'pressing', w: 2 },
];

export interface Swiat {
  kluby: Klub[];
  zawodnicy: Record<number, Zawodnik>;
  nastepnyId: number;
}

export function generujSwiat(r: Rng): Swiat {
  const kluby: Klub[] = [];
  const zawodnicy: Record<number, Zawodnik> = {};
  let nastepnyId = 1;
  for (const poziom of POZIOMY) {
    const liga = LIGI[poziom];
    // Równe odstępy od -4 do +4: liga jest wyrównana, ale ma faworytów i outsiderów.
    const przesuniecia = potasuj(r, Array.from({ length: 10 }, (_, i) => -4 + (i * 8) / 9));
    const barwy = potasuj(r, BARWY);
    KLUBY[poziom - 1]!.forEach((wpis, i) => {
      const [nazwa, miejscowosc] = wpis.split('|') as [string, string];
      const id = (poziom - 1) * 10 + i + 1;
      const ambicja = przesuniecia[i]!;
      const kadra = nowaKadra(r, () => nastepnyId++, liga.sila + ambicja, poziom, PIERWSZY_ROK);
      for (const z of kadra) {
        z.klubId = id;
        zawodnicy[z.id] = z;
      }
      kluby.push({
        id, nazwa, miejscowosc, poziom,
        barwy: barwy[i % barwy.length]!,
        kadra: kadra.map((z) => z.id),
        taktyka: pustaTaktyka(),
        saldo: Math.round(liga.przychod * (0.15 + 0.02 * (ambicja + 4))),
        reputacja: Math.round(50 + ambicja * 4),
        stadion: 8 - poziom,
        budowa: null,
        cenaBiletu: liga.bilet,
        trening: 'technika',
        zgranie: 0,
        styl: wybierzWazony(r, STYLE, (x) => x.w)!.s,
        ambicja,
        ostatniWBKlasie: false,
        sponsor: 1,
        historia: [],
        tytuly: 0,
      });
    });
  }
  return { kluby, zawodnicy, nastepnyId };
}

export interface NowyKlubGracza {
  nazwa: string;
  miejscowosc: string;
  barwy: Barwy;
  herb?: string;
}

export const jestZawodowa = (p: Poziom): boolean => p <= POZIOM_KONTRAKTOW;

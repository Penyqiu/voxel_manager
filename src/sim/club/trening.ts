import { CHARAKTER, ROZWOJ, STAN, TRENING, TRENING_OGOLNY, WAGI, ZGRANIE } from '../../config/zawodnicy.ts';
import { SZATNIA, TRENER } from '../../config/klub.ts';
import { SZTAB } from '../../config/otoczenie.ts';
import { WYPOZYCZENIA } from '../../config/kariera.ts';
import { INDYWIDUALNY } from '../../config/warsztat.ts';
import { maWSztabie } from './otoczenie.ts';
import { ZAWODY } from '../../content/ludzie.ts';
import { ogranicz } from '../liczby.ts';
import { los, type Rng } from '../rng/rng.ts';
import { silaZawodnika } from '../model/zawodnik.ts';
import { CECHY, type Cecha, type Klub, type RodzajTreningu, type StanGry, type Zawodnik } from '../model/typy.ts';
import { kadra, kolejkaTygodnia } from '../stan.ts';

const NA_ZMIANY = new Set(ZAWODY.filter((z) => z.zmiany).map((z) => z.nazwa));
export const pracujeNaZmiany = (z: Zawodnik): boolean => NA_ZMIANY.has(z.zawod);

const CECHY_TRENINGU = Object.fromEntries(
  Object.entries(TRENING).map(([k, t]) => [k, Object.entries(t.cechy) as [Cecha, number][]]),
) as Record<RodzajTreningu, [Cecha, number][]>;
const WAZNE = Object.fromEntries(Object.entries(WAGI).map(([p, w]) => [p, Object.keys(w)])) as unknown as Record<Zawodnik['pozycja'], Cecha[]>;

export const szansaObecnosci = (z: Zawodnik): number =>
  (pracujeNaZmiany(z) ? 0.75 : 0.96) - (z.charakter === 'len' ? CHARAKTER.len : 0) - (z.morale < 35 ? 0.25 : 0);

/** Zmiana cech zawodnika w jednym tygodniu. `minuty` pochodzą z ostatniego meczu, `tempo` to dodatkowy mnożnik. */
export function rozwinZawodnika(z: Zawodnik, trening: RodzajTreningu, minuty: number, obecny: boolean, tempo = 1): void {
  const zapas = ogranicz((z.potencjal - silaZawodnika(z)) / ROZWOJ.dystans, 0, 1);
  const wiek = ROZWOJ.wiek.find((w) => z.wiek <= w.do)!.x;
  if (obecny && zapas > 0) {
    const baza = tempo * (CHARAKTER.rozwoj[z.charakter] ?? 1) * ROZWOJ.tempo * wiek * zapas * (ROZWOJ.bezGry + (1 - ROZWOJ.bezGry) * Math.min(1, minuty / 90));
    for (const [c, w] of CECHY_TRENINGU[trening]) {
      if (c === 'bramkarstwo' && z.pozycja !== 'BR') continue;
      z.cechy[c] = Math.min(99, z.cechy[c] + baza * w);
    }
    for (const c of WAZNE[z.pozycja]) z.cechy[c] = Math.min(99, z.cechy[c] + baza * TRENING_OGOLNY);
  }
  if (z.wiek >= ROZWOJ.spadekOd) {
    const x = 1 + (z.wiek - ROZWOJ.spadekOd) * ROZWOJ.spadekNaRok;
    for (const c of CECHY) z.cechy[c] = Math.max(1, z.cechy[c] - x * (c === 'szybkosc' ? ROZWOJ.spadekSzybkosci : ROZWOJ.spadekReszty));
  }
}

/** Trening, regeneracja i powrót morale do środka dla całej kadry. */
export function tydzienTreningu(s: StanGry, k: Klub, minuty: Map<number, number>, r: Rng): void {
  const t = TRENING[k.trening];
  const moj = k.id === s.klubGracza;
  k.zgranie = (k.trening === 'taktyka' ? ZGRANIE * (moj && s.trener.umiejetnosci.includes('taktyk') ? TRENER.taktyk : 1) : 0)
    + (moj && maWSztabie(s, 'asystent') ? SZTAB.role.asystent.sila : 0);
  const masaz = moj && maWSztabie(s, 'masazysta') ? SZTAB.role.masazysta.regeneracja : 0;
  const bramkarze = moj && maWSztabie(s, 'bramkarze') ? SZTAB.role.bramkarze.rozwoj : 1;
  const szatnia = (['lider', 'dusza'] as const).filter((c) => k.kadra.some((id) => s.zawodnicy[id]!.charakter === c)).length * CHARAKTER.szatnia;
  for (const z of kadra(s, k)) {
    const obecny = los(r) < szansaObecnosci(z) && z.nieobecny === 0;
    const zdrowy = z.kontuzja === 0;
    // Klub, który wziął naszego na ogranie, obiecał mu grę i słowa dotrzymuje.
    const naOgraniu = !moj && z.wypozyczenie?.klub === s.klubGracza;
    rozwinZawodnika(z, k.trening, naOgraniu ? 90 : minuty.get(z.id) ?? 0, obecny && zdrowy, (naOgraniu ? WYPOZYCZENIA.rozwoj : z.pozycja === 'BR' ? bramkarze : 1) * (z.nauka ? INDYWIDUALNY.trening : 1));
    const reg = STAN.regeneracja + STAN.regeneracjaWytrzymalosc * z.cechy.wytrzymalosc + (k.stadion >= SZATNIA ? STAN.regeneracjaSzatnia : 0) + masaz;
    z.kondycja = ogranicz(z.kondycja + reg - (obecny && zdrowy ? t.koszt : t.koszt < 0 ? t.koszt : 0), 5, 100);
    z.morale = ogranicz(z.morale + (50 - z.morale) * STAN.powrot + t.morale + szatnia, 0, 100);
    if (moj) z.trend = [...(z.trend ?? []), silaZawodnika(z)].slice(-7);
    else delete z.trend;
  }
}

const CYKL_AI: RodzajTreningu[] = ['technika', 'obrona', 'atak', 'technika', 'obrona', 'kondycja'];
export const treningAI = (k: Klub, tydzien: number): RodzajTreningu =>
  kolejkaTygodnia(tydzien) > 0 && (tydzien + k.id) % 7 === 0 ? 'luz' : CYKL_AI[(tydzien + k.id) % CYKL_AI.length]!;

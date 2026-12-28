import { INDYWIDUALNY as I } from '../../config/warsztat.ts';
import { ZADANIA } from '../../config/zadania.ts';
import { OPIS_ZADANIA } from '../../content/zadaniaZawodnikow.ts';
import { ogranicz } from '../liczby.ts';
import { nazwaZawodnika } from '../model/zawodnik.ts';
import { TYPY_ZADAN, type Pozycja, type StanGry, type TypZadania, type Zawodnik } from '../model/typy.ts';
import { mojaKadra, wiadomosc, zmienMorale } from '../stan.ts';

const NAZWA: Record<Pozycja, string> = { BR: 'bramkarz', OB: 'obrońca', PO: 'pomocnik', NA: 'napastnik' };

export type CelNauki = { pozycja: Pozycja } | { zadanie: TypZadania };

/** Czego zawodnik może się jeszcze nauczyć. Bramkarz zostaje w bramce. */
export function moznaNauczyc(z: Zawodnik): { pozycje: Pozycja[]; zadania: TypZadania[] } {
  if (z.pozycja === 'BR') return { pozycje: [], zadania: [] };
  return {
    pozycje: (['OB', 'PO', 'NA'] as const).filter((p) => p !== z.pozycja && !z.poboczne.includes(p)),
    zadania: TYPY_ZADAN.filter((t) => [z.pozycja, ...z.poboczne].includes(ZADANIA[t].pozycja) && !z.wyuczone?.includes(t)),
  };
}

export const tempoNauki = (z: Zawodnik): number =>
  (z.wiek <= I.mlody.do ? I.mlody.x : z.wiek >= I.stary.od ? I.stary.x : 1) * (z.charakter === 'ambitny' ? I.ambitny : z.charakter === 'len' ? I.len : 1);
export const tygodniNauki = (z: Zawodnik, cel: CelNauki): number => Math.ceil(('pozycja' in cel ? I.pozycja : I.zadanie) / tempoNauki(z));
export const uczacySie = (s: StanGry): Zawodnik[] => mojaKadra(s).filter((z) => z.nauka);

export function powodBezNauki(s: StanGry, z: Zawodnik): string | null {
  if (z.klubId !== s.klubGracza) return 'To nie jest zawodnik klubu.';
  if (z.pozycja === 'BR') return 'Bramkarz ma dość roboty w bramce.';
  if (z.nauka) return 'Już się czegoś uczy.';
  if (uczacySie(s).length >= I.miejsc) return `Naraz możesz prowadzić ${I.miejsc} zawodników.`;
  return null;
}

export function zacznijNauke(s: StanGry, id: number, cel: CelNauki): string | null {
  const z = s.zawodnicy[id];
  if (!z) return 'Nie ma takiego zawodnika.';
  const powod = powodBezNauki(s, z);
  if (powod) return powod;
  const mozna = moznaNauczyc(z);
  if ('pozycja' in cel ? !mozna.pozycje.includes(cel.pozycja) : !mozna.zadania.includes(cel.zadanie)) return 'Tego się nie nauczy.';
  z.nauka = { ...cel, postep: 0, razem: 'pozycja' in cel ? I.pozycja : I.zadanie };
  return null;
}

export function przerwijNauke(s: StanGry, id: number): string | null {
  const z = s.zawodnicy[id];
  if (!z?.nauka || z.klubId !== s.klubGracza) return 'Ten zawodnik niczego się nie uczy.';
  delete z.nauka;
  return null;
}

export const czegoSieUczy = (n: NonNullable<Zawodnik['nauka']>): string => (n.pozycja ? `gra jako ${NAZWA[n.pozycja]}` : `zadanie „${OPIS_ZADANIA[n.zadanie!].nazwa}”`);

export function tydzienNauki(s: StanGry): void {
  for (const z of uczacySie(s)) {
    if (z.kontuzja > 0 || z.nieobecny > 0) continue;
    const n = z.nauka!;
    n.postep += tempoNauki(z);
    z.kondycja = ogranicz(z.kondycja + I.kondycja, 5, 100);
    zmienMorale(z, I.morale);
    if (n.postep < n.razem) continue;
    delete z.nauka;
    if (n.pozycja) z.poboczne = [...z.poboczne, n.pozycja];
    else {
      z.wyuczone = [...(z.wyuczone ?? []), n.zadanie!];
      for (const c of ZADANIA[n.zadanie!].cechy) z.cechy[c] = Math.min(99, z.cechy[c] + I.cecha);
    }
    wiadomosc(s, `${nazwaZawodnika(z)} skończył naukę: ${czegoSieUczy(n)}.`, 'dobra');
  }
}

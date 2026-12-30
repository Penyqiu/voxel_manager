import { TRENER } from '../../config/klub.ts';
import { PORTFEL } from '../../config/otoczenie.ts';
import { LIGI } from '../../config/ligi.ts';
import { REZERWY } from '../../config/zarzad.ts';
import { JUNIORZY, KADRA } from '../../config/zawodnicy.ts';
import { okraglaKwota } from '../liczby.ts';
import { losInt, losNormalny, nowyRng, skrot, wybierz, type Rng } from '../rng/rng.ts';
import { miejscowy, nazwaZawodnika, nowyZawodnik, pensjaRynkowa, silaZawodnika } from '../model/zawodnik.ts';
import type { Klub, Pozycja, RodzajTreningu, StanGry, Zawodnik } from '../model/typy.ts';
import { dodajDoKadry, ksieguj, mojKlub, pelnaNazwa, wiadomosc, zmienMorale } from '../stan.ts';
import { premiaWsi } from './wies.ts';
import { rozwinZawodnika } from './trening.ts';
import { wartosc } from './transfery.ts';

/** Tworzy juniora, ale nigdzie go nie zapisuje: trafia do kadry klubu AI albo do akademii gracza. */
export function nowyJunior(s: StanGry, k: Klub, r: Rng, pozycja?: Pozycja): Zawodnik {
  const sila = LIGI[k.poziom].sila - JUNIORZY.slabszy + (k.reputacja - 50) / 25 + losNormalny(r, 0, JUNIORZY.rozrzut);
  const z = nowyZawodnik(r, s.nastepnyId++, {
    pozycja: pozycja ?? wybierz(r, ['BR', 'OB', 'OB', 'OB', 'PO', 'PO', 'PO', 'NA', 'NA'] as const),
    sila, potencjal: sila + Math.max(2, losNormalny(r, JUNIORZY.zapas, JUNIORZY.rozrzutZapasu)),
    wiek: losInt(r, JUNIORZY.wiekMin, JUNIORZY.wiekMax), poziom: k.poziom, rok: s.sezon.rok,
  });
  z.kontrakt = { pensja: Math.round(pensjaRynkowa(silaZawodnika(z), k.poziom) * 0.6), doSezonu: s.sezon.rok + 3 };
  return miejscowy(k, z);
}

/** Pierwsza akademia w klubie, który gracz właśnie objął. */
export function pierwszaAkademia(s: StanGry): void {
  const r = nowyRng(skrot(s.seed, 'akademia', s.klubGracza, s.sezon.rok));
  s.akademia = Array.from({ length: JUNIORZY.naStart }, () => nowyJunior(s, mojKlub(s), r));
  s.podOpieka = [];
}

const PLAN: Record<Pozycja, RodzajTreningu> = { BR: 'obrona', OB: 'obrona', PO: 'technika', NA: 'atak' };

export function tydzienAkademii(s: StanGry): void {
  const tempo = (s.trener.umiejetnosci.includes('wychowawca') ? TRENER.wychowawca : 1) * (s.portfel.zakupy.includes('dom') ? PORTFEL.juniorzy : 1) * premiaWsi(s, 'juniorzy');
  for (const z of s.akademia) {
    rozwinZawodnika(z, PLAN[z.pozycja], s.podOpieka.includes(z.id) ? 90 : s.rezerwy.aktywne && z.wiek >= REZERWY.juniorOd ? REZERWY.junior : 0, true, tempo);
    z.trend = [...(z.trend ?? []), silaZawodnika(z)].slice(-7);
  }
}

/** Nabór i pożegnania latem. Najstarsi odchodzą, gdy nie dostali szansy. */
export function latoAkademii(s: StanGry, k: Klub, r: Rng): { odeszli: string[]; juniorzy: string[] } {
  const odeszli: string[] = [];
  for (const z of s.akademia) z.wiek++;
  s.akademia = s.akademia.filter((z) => {
    if (z.wiek < JUNIORZY.odchodziOd) return true;
    odeszli.push(`${nazwaZawodnika(z)} (junior bez szansy w kadrze)`);
    return false;
  });
  const juniorzy: string[] = [];
  const ile = losInt(r, JUNIORZY.min, JUNIORZY.max);
  for (let i = 0; i < ile; i++) {
    const z = nowyJunior(s, k, r);
    s.akademia.push(z);
    juniorzy.push(`${nazwaZawodnika(z)}, ${z.wiek} lat`);
  }
  // Gdy brakuje miejsc, odpada najmniej zdolny z dotychczasowych.
  for (const z of zrobMiejsce(s, ile)) odeszli.push(`${nazwaZawodnika(z)} (brak miejsca w drużynie juniorów)`);
  s.podOpieka = s.podOpieka.filter((id) => s.akademia.some((z) => z.id === id));
  return { odeszli, juniorzy };
}

/** Nadmiarowi juniorzy odchodzą. `nowych` ostatnich na liście dopiero przyszło, więc oni zostają. */
export function zrobMiejsce(s: StanGry, nowych: number): Zawodnik[] {
  const odeszli: Zawodnik[] = [];
  while (s.akademia.length > Math.max(JUNIORZY.miejsc, nowych)) {
    const z = s.akademia.slice(0, -nowych).reduce((a, b) => (b.potencjal < a.potencjal ? b : a));
    usunJuniora(s, z.id);
    odeszli.push(z);
  }
  return odeszli;
}

const BRAK = 'Nie ma takiego juniora.';

export function wezDoKadry(s: StanGry, id: number): string | null {
  const z = s.akademia.find((x) => x.id === id);
  const k = mojKlub(s);
  if (!z) return BRAK;
  if (k.kadra.length >= KADRA.maksimum) return `Kadra jest pełna (${KADRA.maksimum}).`;
  usunJuniora(s, id);
  z.wychowanek = true;
  z.kontrakt = { pensja: Math.round(pensjaRynkowa(silaZawodnika(z), k.poziom) * 0.6), doSezonu: s.sezon.rok + 3 };
  s.zawodnicy[z.id] = z;
  dodajDoKadry(s, z, k);
  zmienMorale(z, 70 - z.morale);
  wiadomosc(s, `${nazwaZawodnika(z)} przechodzi z juniorów do pierwszej drużyny.`, 'dobra');
  return null;
}

function usunJuniora(s: StanGry, id: number): void {
  s.akademia = s.akademia.filter((x) => x.id !== id);
  s.podOpieka = s.podOpieka.filter((x) => x !== id);
}

/** Większe kluby płacą za talent, ale połowę tego, ile byłby wart w kadrze. */
export const cenaJuniora = (s: StanGry, z: Zawodnik): number =>
  okraglaKwota(wartosc(z, mojKlub(s).poziom, s.sezon.rok) * JUNIORZY.cenaSprzedazy);

export function kupiecJuniora(s: StanGry, z: Zawodnik): Klub {
  const p = mojKlub(s).poziom;
  const chetni = s.kluby.filter((k) => k.id !== s.klubGracza && k.poziom <= p && k.poziom >= p - 2);
  return chetni[skrot(s.seed, 'kupiec', z.id) % chetni.length]!;
}

export function sprzedajJuniora(s: StanGry, id: number): string | null {
  const z = s.akademia.find((x) => x.id === id);
  if (!z) return BRAK;
  const kupiec = kupiecJuniora(s, z);
  ksieguj(s, mojKlub(s), cenaJuniora(s, z), 'transfer', `Sprzedaż juniora: ${nazwaZawodnika(z)}`);
  usunJuniora(s, id);
  wiadomosc(s, `${nazwaZawodnika(z)} odchodzi z juniorów. Nowy klub: ${pelnaNazwa(kupiec)}.`);
  return null;
}

export function opiekaNadJuniorem(s: StanGry, id: number, wlacz: boolean): string | null {
  if (!s.akademia.some((x) => x.id === id)) return BRAK;
  const bez = s.podOpieka.filter((x) => x !== id);
  if (wlacz && bez.length >= JUNIORZY.podOpieka) return `Możesz prowadzić najwyżej ${JUNIORZY.podOpieka} juniorów naraz.`;
  s.podOpieka = wlacz ? [...bez, id] : bez;
  return null;
}

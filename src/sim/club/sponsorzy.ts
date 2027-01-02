import { SMACZKI } from '../../content/nawiazaniaZagraniczne.ts';
import { LATO, LIGI } from '../../config/ligi.ts';
import { ROZOWY, SPONSOR, WARUNKI } from '../../config/warsztat.ts';
import { FIRMY } from '../../content/warsztat.ts';
import { premiaWsi } from './wies.ts';
import { ogranicz } from '../liczby.ts';
import { nowyRng, potasuj, skrot, wybierz } from '../rng/rng.ts';
import { TYPY_UMOW, WARUNKI_FIRM, type Barwy, type FirmaWarunek, type Klub, type StanGry, type UmowaSponsora } from '../model/typy.ts';
import { mojaKadra, mojKlub, wiadomosc } from '../stan.ts';
import { mnoznikSponsora, zmienNastroj } from './otoczenie.ts';

/** Trzy firmy przed każdym sezonem: stała kwota, premia za wyniki i dziwny warunek. */
export function nowiSponsorzy(s: StanGry): void {
  const r = nowyRng(skrot(s.seed, 'sponsorzy', s.klubGracza, s.sezon.rok));
  const kraj = mojKlub(s).zagranica;
  const firmy = potasuj(r, kraj ? SMACZKI[kraj].firmy : FIRMY);
  const warunek = wybierz(r, WARUNKI_FIRM);
  s.umowaSponsora = null;
  s.ofertySponsorow = TYPY_UMOW.map((typ, i) => ({ typ, firma: firmy[i]!, ...(typ === 'dziwna' && { warunek }) }));
}

const warunekUmowy = (s: StanGry): FirmaWarunek | undefined => s.umowaSponsora?.warunek;

/** Roczna kwota od sponsora przy danej umowie, bez premii za wygrane. */
export const rocznaRata = (s: StanGry, u: Pick<UmowaSponsora, 'typ'> | null = s.umowaSponsora): number => {
  const k = mojKlub(s);
  return LIGI[k.poziom].sponsor * k.sponsor * mnoznikSponsora(s) * premiaWsi(s, 'sponsor') * SPONSOR[u?.typ ?? 'stala'].rata;
};
export const premiaZaWygrana = (s: StanGry, u: Pick<UmowaSponsora, 'typ'> | null = s.umowaSponsora): number => {
  const k = mojKlub(s);
  return Math.round(LIGI[k.poziom].sponsor * k.sponsor * mnoznikSponsora(s) * SPONSOR[u?.typ ?? 'stala'].wygrana);
};
export const udzialWKielbaskach = (s: StanGry): number => (warunekUmowy(s) === 'catering' ? WARUNKI.catering.kielbaski! : 1);

export function podpiszSponsora(s: StanGry, nr: number): string | null {
  const o = s.ofertySponsorow[nr];
  if (!o) return 'Tej oferty już nie ma.';
  s.umowaSponsora = o;
  s.ofertySponsorow = [];
  if (o.warunek) zmienNastroj(s, WARUNKI[o.warunek].kibice ?? 0);
  wiadomosc(s, `Nowy sponsor na ten sezon: ${o.firma}.`, 'dobra');
  return null;
}

export function tydzienSponsora(s: StanGry): void {
  // Kto nie wybierze do końca lipca, dostaje zwykłą umowę.
  if (s.ofertySponsorow.length && s.sezon.tydzien >= LATO.do) podpiszSponsora(s, 0);
  if (warunekUmowy(s) === 'reklama' && s.sezon.tydzien % WARUNKI.reklama.coTygodni! === 0 && s.sezon.tydzien > 0) {
    for (const z of mojaKadra(s)) z.kondycja = ogranicz(z.kondycja + WARUNKI.reklama.kondycja!, 5, 100);
    wiadomosc(s, `Dzień zdjęciowy dla firmy ${s.umowaSponsora!.firma}. Drużyna biegała z produktem przez osiem godzin i jest zmęczona.`);
  }
}

/** Stroje na mecz. Sponsor potrafi je przemalować. */
export const barwyKlubu = (s: StanGry, k: Klub): Barwy => (k.id === s.klubGracza && warunekUmowy(s) === 'rozowe' ? { ...k.barwy, ...ROZOWY } : k.barwy);

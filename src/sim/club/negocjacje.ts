import { AWANSUJE, LIGI } from '../../config/ligi.ts';
import { ZARZAD } from '../../config/klub.ts';
import { NEGOCJACJE as N } from '../../config/zagranica.ts';
import { ogranicz, okraglaKwota } from '../liczby.ts';
import { losZakres, nowyRng, skrot } from '../rng/rng.ts';
import type { CelZarzadu, Kraj, Poziom, RozmowaOPracy, StanGry, WarunkiPracy } from '../model/typy.ts';
import { klub, klubyLigi, ksieguj, mojKlub, najnizszaLiga, najwyzszaLiga, pelnaNazwa, wiadomosc } from '../stan.ts';
import { klubyWTle, krajGracza, poziomWTle, silaZagraniczna } from '../season/zagranica.ts';
import { silaKlubu } from './transfery.ts';

/** Cel zarządu słowami. */
export function opiszCel(poziom: Poziom, kraj: Kraj | undefined, miejsce: number): CelZarzadu {
  const opis = miejsce <= AWANSUJE ? (najwyzszaLiga({ poziom, zagranica: kraj }) ? 'Walka o mistrzostwo: miejsce 1-2' : 'Awans: miejsce 1-2')
    : miejsce === 8 ? (najnizszaLiga({ poziom, zagranica: kraj }) ? 'Nie być ogonem ligi: miejsce 8 lub wyższe' : 'Utrzymanie: miejsce 8 lub wyższe')
      : `Miejsce ${miejsce} lub wyższe`;
  return { miejsce, opis };
}
/** Miejsce, którego zarząd wymaga od kadry o tej pozycji w rankingu siły. */
export const celZRankingu = (ranking: number): number => ZARZAD.cele.find((c) => ranking <= c.ranking)!.miejsce;

export interface Propozycja { klub: number; kraj?: Kraj; poziom: Poziom; mnoznik: number; rozmowa?: RozmowaOPracy }

/** Propozycja, o której mowa: jedna z letnich albo zimowy telefon (`null`). */
export function propozycja(s: StanGry, nr: number | null): Propozycja | null {
  const e = s.ekrany[0];
  if (nr !== null) return (e?.typ === 'propozycje' && e.oferty[nr]) || null;
  if (!s.ofertaPracy) return null;
  const k = klub(s, s.ofertaPracy.klub);
  return { ...s.ofertaPracy, poziom: k.poziom, ...(k.zagranica && { kraj: k.zagranica }) };
}

/** Cel, który zarząd postawiłby nam bez rozmów. */
export function zwyklyCel(s: StanGry, p: Propozycja): number {
  // Klubu z kraju, w którym jeszcze nie pracujemy, nie ma w świecie gry, więc liczy się jego siła z tła.
  const sily = p.kraj && p.kraj !== krajGracza(s)
    ? klubyWTle(s, p.kraj, s.sezon.rok, poziomWTle(s, p.kraj, p.klub, s.sezon.rok)).map((id) => ({ id, sila: silaZagraniczna(s, p.kraj!, id, s.sezon.rok) }))
    : klubyLigi(s, p.poziom, p.kraj).map((k) => ({ id: k.id, sila: silaKlubu(s, k) }));
  const jego = sily.find((x) => x.id === p.klub)?.sila ?? 0;
  return celZRankingu(1 + sily.filter((x) => x.id !== p.klub && x.sila > jego).length);
}
export const celPo = (zwykly: number, cel: WarunkiPracy['cel']): number => (cel ? ogranicz(zwykly + cel * N.cel, N.celOd, N.celDo) : zwykly);
/** Mnożnik pensji i budżet na start przy danych warunkach. */
export const pensjaPo = (p: Propozycja, w: WarunkiPracy): number => Math.round((p.mnoznik + N.pensja[w.pensja]!) * 100) / 100;
export const budzetPo = (p: Propozycja, w: WarunkiPracy): number => (w.budzet ? okraglaKwota(LIGI[p.poziom].przychod * N.budzet[w.budzet]!) : 0);

/** Mnożnik pensji, który trener dostanie, gdy podpisze umowę teraz. */
export const umowionaPensja = (p: Propozycja): number => (p.rozmowa?.odpowiedz === 'zgoda' ? pensjaPo(p, p.rozmowa.warunki) : p.mnoznik);

const cena = (w: WarunkiPracy): number => N.cena[w.pensja]! + N.cena[w.budzet]! + (w.cel > 0 ? N.latwiej : w.cel < 0 ? -N.trudniej : 0);
/** Ile życzeń zniesie prezes. Gra pokazuje to tylko przez jego odpowiedzi. */
export const granicaPrezesa = (s: StanGry, p: Propozycja): number =>
  N.granica.podstawa + (N.granica.renoma * s.renoma) / 100 + losZakres(nowyRng(skrot(s.seed, 'granica', s.sezon.rok, p.kraj ?? 'kraj', p.klub)), 0, N.granica.chec);

const poprawne = (w: WarunkiPracy): boolean => w.pensja in N.pensja && w.budzet in N.budzet && [-1, 0, 1].includes(w.cel);

/** Jedna próba. Prezes zgadza się na całość albo mówi, jak daleko jesteśmy. Za dużo prób albo życzeń i odkłada słuchawkę. */
export function negocjujPrace(s: StanGry, nr: number | null, w: WarunkiPracy): string | null {
  const p = propozycja(s, nr);
  if (!p) return 'Nie ma takiej propozycji.';
  if (!poprawne(w)) return 'Tak się nie rozmawia.';
  if (p.rozmowa?.odpowiedz === 'zgoda') return 'Wszystko już ustalone.';
  if (p.rozmowa?.odpowiedz === 'koniec') return 'Prezes nie odbiera już telefonu.';
  if (!w.pensja && !w.budzet && w.cel <= 0) return 'Najpierw wybierz, o co prosisz.';
  const zwykly = zwyklyCel(s, p);
  if (w.cel && celPo(zwykly, w.cel) === zwykly) return 'Tego celu nie da się już przesunąć.';
  const brak = cena(w) - granicaPrezesa(s, p);
  const proby = (p.rozmowa?.proby ?? 0) + 1;
  const odpowiedz = brak <= 0 ? 'zgoda' : brak > N.obraza || proby >= N.prob ? 'koniec' : brak <= 1 ? 'blisko' : 'daleko';
  const rozmowa: RozmowaOPracy = { proby, odpowiedz, warunki: { pensja: w.pensja, budzet: w.budzet, cel: w.cel } };
  const e = s.ekrany[0];
  if (nr !== null && e?.typ === 'propozycje') e.oferty[nr]!.rozmowa = rozmowa;
  else if (odpowiedz === 'koniec') {
    wiadomosc(s, `${pelnaNazwa(klub(s, p.klub))}: prezes odłożył słuchawkę. Zostajesz, gdzie jesteś.`, 'zla');
    s.ofertaPracy = null;
  } else s.ofertaPracy!.rozmowa = rozmowa;
  return null;
}

/** Wprowadza w życie to, co ustalono. Wołane zaraz po objęciu klubu, a cel liczy się od tego, który znał trener. */
export function dotrzymajUmowy(s: StanGry, p: Propozycja, zwykly: number): void {
  s.portfel.mnoznik = umowionaPensja(p);
  if (p.rozmowa?.odpowiedz !== 'zgoda') return;
  const k = mojKlub(s);
  const w = p.rozmowa.warunki;
  const budzet = budzetPo(p, w);
  if (budzet) ksieguj(s, k, budzet, 'dotacja', 'Budżet obiecany przez prezesa');
  if (w.cel) {
    s.cel = opiszCel(k.poziom, k.zagranica, celPo(zwykly, w.cel));
    wiadomosc(s, `Prezes dotrzymał słowa. Uzgodniony cel: ${s.cel.opis}.`, 'dobra');
  }
}

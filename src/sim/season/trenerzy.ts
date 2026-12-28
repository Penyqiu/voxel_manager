import { LIGI } from '../../config/ligi.ts';
import { KADENCJA, PODGLAD, TRENER_RYWALA } from '../../config/otoczenie.ts';
import { NAUKA } from '../../config/warsztat.ts';
import { IMIONA, NAZWISKA } from '../../content/ludzie.ts';
import { okraglaKwota } from '../liczby.ts';
import { nowyRng, skrot, wybierz, wybierzWazony } from '../rng/rng.ts';
import { TYPY_TRENEROW, type Klub, type Poziom, type StanGry, type Taktyka, type TypTrenera } from '../model/typy.ts';
import { klub, ksieguj, mojKlub } from '../stan.ts';

const kadencja = (id: number, rok: number): number => Math.floor((rok + (id % KADENCJA)) / KADENCJA);

/** Trener rywala wynika z numeru klubu i roku, więc nie trzeba go zapisywać. Charakter ma znaczenie tylko w meczach z graczem. */
export function trenerRywala(s: Pick<StanGry, 'seed' | 'sezon' | 'nemezis'>, id: number): { nazwa: string; typ: TypTrenera } {
  if (s.nemezis?.klub === id) return { nazwa: s.nemezis.nazwa, typ: s.nemezis.typ };
  const r = nowyRng(skrot(s.seed, 'trener', id, kadencja(id, s.sezon.rok)));
  return { nazwa: `${wybierz(r, IMIONA)} ${wybierz(r, NAZWISKA)}`, typ: wybierzWazony(r, TYPY_TRENEROW, (t) => TRENER_RYWALA[t].waga)! };
}

export const kluczTaktyki = (t: Pick<Taktyka, 'pressing' | 'tempo' | 'nastawienie'>): string => `${t.pressing},${t.tempo},${t.nastawienie}`;

export const kluczUstawienia = (t: Pick<Taktyka, 'formacja' | 'pressing' | 'tempo' | 'nastawienie'>): string => `${t.formacja}|${kluczTaktyki(t)}`;

/** Jak pilnie trenerzy danej ligi odrabiają lekcje, od 0 do 1. */
export const pilnosc = (p: Poziom): number => NAUKA.pilnosc.najnizej + ((NAUKA.pilnosc.najwyzej - NAUKA.pilnosc.najnizej) * (8 - p)) / 7;

/** Ile razy ponad miarę powtórzyliśmy to ustawienie. Zero to żadnej kary. */
export const znane = (pamiec: readonly string[], klucz: string): number =>
  Math.max(0, pamiec.filter((x) => x === klucz).length - NAUKA.odPowtorzen + 1);

/** Czy ustawienie uderza w słabość trenera: 1 tak, -1 trener właśnie na nie czekał, 0 bez znaczenia. */
export function trafienie(p: { trener: TypTrenera; ostatnia: string }, t: Taktyka): -1 | 0 | 1 {
  switch (p.trener) {
    case 'murarz': return t.tempo === -1 ? 1 : 0;
    case 'ostry': return t.tempo === 1 ? 1 : 0;
    case 'hazardzista': return t.nastawienie === -1 ? 1 : 0;
    case 'kameleon': return !p.ostatnia ? 0 : p.ostatnia === kluczTaktyki(t) ? -1 : 1;
    case 'rzemieslnik': return 0;
  }
}

/** Ustawienie, które trener wymusza na swojej drużynie w meczu z graczem. */
export const STYL_TRENERA: Record<TypTrenera, Partial<Pick<Taktyka, 'formacja' | 'pressing' | 'tempo' | 'nastawienie'>>> = {
  rzemieslnik: {}, kameleon: {},
  murarz: { formacja: '5-3-2', nastawienie: -1 },
  ostry: { pressing: 1 },
  hazardzista: { formacja: '4-3-3', nastawienie: 1 },
};

export const znamyTrenera = (s: StanGry, id: number): boolean => s.znaniTrenerzy.includes(id);
export function rozpoznaj(s: StanGry, k: Klub): void {
  if (!znamyTrenera(s, k.id)) s.znaniTrenerzy.push(k.id);
  for (const id of k.kadra) s.wiedza[id] = Math.max(1, s.wiedza[id] ?? 0);
}

export const kosztPodgladu = (s: StanGry): number =>
  s.portfel.zakupy.includes('maluch') ? 0 : okraglaKwota(LIGI[mojKlub(s).poziom].wyjazd * PODGLAD);

export function podejrzyj(s: StanGry, id: number): string | null {
  if (id === s.klubGracza || !(klub(s, id) as Klub | undefined)) return 'Nie ma kogo podglądać.';
  if (znamyTrenera(s, id)) return 'Tego trenera już znamy.';
  const koszt = kosztPodgladu(s);
  if (koszt > mojKlub(s).saldo) return 'Klubu nie stać na wyjazd.';
  ksieguj(s, mojKlub(s), -koszt, 'wyjazd', 'Podgląd rywala');
  rozpoznaj(s, klub(s, id));
  return null;
}

/** Latem część klubów zmienia trenerów, więc stara wiedza przepada. */
export function zapomnijZwolnionych(s: StanGry): void {
  s.znaniTrenerzy = s.znaniTrenerzy.filter((id) => kadencja(id, s.sezon.rok) === kadencja(id, s.sezon.rok - 1));
}

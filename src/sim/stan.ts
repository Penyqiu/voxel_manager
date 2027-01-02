import { POZIOM_KRAJU } from '../config/zagranica.ts';
import { zadanieZawodnika } from './match/zadania.ts';
import { RELACJE } from '../config/zawodnicy.ts';
import { TYGODNI, ZIMA, LATO, JESIEN, WIOSNA } from '../config/ligi.ts';
import { LIGI } from '../config/ligi.ts';
import { KRAJE } from '../content/zagranica.ts';
import { poMiejscowemu } from './club/miejscowe.ts';
import type { Kraj, Europa, KategoriaTransakcji, Klub, Poziom, StanGry, Wiadomosc, Zawodnik } from './model/typy.ts';

/** Kluby o wyższych numerach grają w lidze zagranicznej, w której pracuje gracz. */
export const KLUBOW_W_POLSCE = 80;
/** Dwie ligi po dziesięć klubów. */
export const KLUBOW_ZA_GRANICA = 20;

/** Klub krajowy o danym id leży zawsze na pozycji id - 1. Zagraniczni rywale mają numery od 1000 i żyją tylko w pucharze. */
export const klub = (s: Pick<StanGry, 'kluby'> & { europa?: Europa | null }, id: number): Klub => s.kluby[id - 1] ?? (s.europa?.kluby.find((k) => k.id === id) as Klub);
export const mojKlub = (s: StanGry): Klub => klub(s, s.klubGracza);
export const kadra = (s: Pick<StanGry, 'zawodnicy'>, k: Klub): Zawodnik[] => k.kadra.map((id) => s.zawodnicy[id]!);
export const mojaKadra = (s: StanGry): Zawodnik[] => kadra(s, mojKlub(s));
export const klubyLigi = (s: Pick<StanGry, 'kluby'>, p: Poziom, kraj?: Kraj): Klub[] => s.kluby.filter((k) => k.poziom === p && k.zagranica === kraj);
/** Liga bez wyższej nad sobą: Ekstraklasa albo najwyższa liga innego kraju. Jej zwycięzca jest mistrzem. */
export const najwyzszaLiga = (k: { poziom: Poziom; zagranica?: Kraj | undefined }): boolean => k.poziom === (k.zagranica ? POZIOM_KRAJU[k.zagranica] : 1);
/** Liga, z której nie ma już dokąd spaść. */
export const najnizszaLiga = (k: { poziom: Poziom; zagranica?: Kraj | undefined }): boolean => k.poziom === (k.zagranica ? POZIOM_KRAJU[k.zagranica] + 1 : 8);
/** Mecze jednej ligi. W świecie jest najwyżej jeden obcy kraj, więc wystarczy numer gospodarza. */
export const zLigi = (m: { poziom: Poziom; dom: number }, p: Poziom, kraj?: Kraj): boolean => m.poziom === p && m.dom > KLUBOW_W_POLSCE === !!kraj;
export const taSamaLiga = (a: Klub, b: Klub): boolean => a.poziom === b.poziom && a.zagranica === b.zagranica;
export const nazwaLigi = (k: { poziom: Poziom; zagranica?: Kraj | undefined }): string => (k.zagranica ? KRAJE[k.zagranica][najwyzszaLiga(k) ? 'liga' : 'druga'] : LIGI[k.poziom].nazwa);
export const pelnaNazwa = (k: Pick<Klub, 'nazwa' | 'miejscowosc'>): string => `${k.nazwa} ${k.miejscowosc}`;

/** Kolejka 1-18 rozgrywana w danym tygodniu albo 0. */
export function kolejkaTygodnia(t: number): number {
  if (t >= JESIEN.od && t <= JESIEN.do) return t - JESIEN.od + 1;
  if (t >= WIOSNA.od && t <= WIOSNA.do) return t - WIOSNA.od + 10;
  return 0;
}
export const oknoTransferowe = (t: number): boolean => t <= LATO.do || (t >= ZIMA.od && t <= ZIMA.do);
export const tydzienBezwzgledny = (s: StanGry): number => s.sezon.rok * TYGODNI + s.sezon.tydzien;
export const nazwaSezonu = (rok: number): string => `${rok}/${String((rok + 1) % 100).padStart(2, '0')}`;

const MIESIACE = ['lipiec', 'sierpień', 'wrzesień', 'październik', 'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec'] as const;
export function miesiac(t: number): (typeof MIESIACE)[number] {
  if (t <= LATO.do) return 'lipiec';
  if (t <= JESIEN.do) return MIESIACE[1 + Math.floor((t - JESIEN.od) / 3)]!;
  if (t <= ZIMA.do) return MIESIACE[4 + Math.min(2, Math.floor((t - ZIMA.od) / 2))]!;
  return MIESIACE[7 + Math.floor((t - WIOSNA.od) / 3)]!;
}

/** Sezon zaczyna się latem, więc od zimy trwa już następny rok. */
export const rokKalendarzowy = (rok: number, tydzien: number): number => rok + (tydzien >= ZIMA.od ? 1 : 0);

/** Jedyna droga do zmiany salda klubu gracza: każda kwota zostawia transakcję. */
export function ksieguj(s: StanGry, k: Klub, kwota: number, kategoria: KategoriaTransakcji, opis: string): void {
  const x = Math.round(kwota);
  if (x === 0) return;
  k.saldo += x;
  if (k.id === s.klubGracza) s.transakcje.push({ rok: s.sezon.rok, tydzien: s.sezon.tydzien, kwota: x, kategoria, opis: poMiejscowemu(k.zagranica, opis) });
}

export function wiadomosc(s: StanGry, tekst: string, typ: Wiadomosc['typ'] = 'info'): void {
  s.wiadomosci.unshift({ rok: s.sezon.rok, tydzien: s.sezon.tydzien, typ, tekst: poMiejscowemu(s.kluby[s.klubGracza - 1]?.zagranica, tekst) });
  if (s.wiadomosci.length > 60) s.wiadomosci.length = 60;
}

export const zmienMorale = (z: Zawodnik, ile: number): void => {
  z.morale = Math.max(0, Math.min(100, z.morale + ile));
};

/** Odchodzący zabiera swoje więzi: przyjaciel tęskni, wróg oddycha z ulgą. */
function zerwijRelacje(s: StanGry, z: Zawodnik): void {
  for (const r of s.relacje) {
    if (r.a !== z.id && r.b !== z.id) continue;
    const drugi = s.zawodnicy[r.a === z.id ? r.b : r.a];
    if (drugi) zmienMorale(drugi, r.typ === 'przyjazn' ? RELACJE.odejsciePrzyjaciela : RELACJE.odejscieWroga);
  }
  s.relacje = s.relacje.filter((r) => r.a !== z.id && r.b !== z.id);
}

export function usunZKadry(s: StanGry, z: Zawodnik): void {
  if (z.klubId === null) return;
  const k = klub(s, z.klubId);
  k.kadra = k.kadra.filter((id) => id !== z.id);
  k.taktyka.sklad = k.taktyka.sklad.map((id) => (id === z.id ? 0 : id));
  k.taktyka.lawka = k.taktyka.lawka.filter((id) => id !== z.id);
  for (const co of ['karny', 'rozny', 'wolny'] as const) if (k.taktyka[co] === z.id) k.taktyka[co] = 0;
  const zadanie = zadanieZawodnika(k.taktyka, z.id);
  if (zadanie) delete k.taktyka.zadania![zadanie];
  zerwijRelacje(s, z);
  if (s.kapitan === z.id) s.kapitan = 0;
  if (s.kibice.ulubieniec === z.id) s.kibice.ulubieniec = 0;
  if (s.prosba?.zawodnik === z.id) s.prosba = null;
  if (s.pozegnanie?.zawodnik === z.id) s.pozegnanie = null;
  // Sprawa kogoś, kto odszedł, nikogo już nie czeka.
  if (s.zdarzenie && [s.zdarzenie.zawodnik, s.zdarzenie.zawodnik2].includes(z.id)) s.zdarzenie = null;
  delete z.nauka;
  z.klubId = null;
  z.naSprzedaz = false;
  z.chceOdejsc = false;
  delete z.obietnica;
  delete z.trend;
  delete z.cechyStart;
}

export function dodajDoKadry(s: StanGry, z: Zawodnik, k: Klub): void {
  z.klubId = k.id;
  k.kadra.push(z.id);
  if (k.id === s.klubGracza) z.cechyStart = { ...z.cechy };
}

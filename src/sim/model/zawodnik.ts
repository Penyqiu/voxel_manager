import { CHARAKTER, PROFIL, STAN, WAGI } from '../../config/zawodnicy.ts';
import { LIGI, POZIOM_KONTRAKTOW } from '../../config/ligi.ts';
import { IMIONA, NAZWISKA, ZAWODY, ZAWOD_UCZEN, ZAWOD_ZAWODOWIEC } from '../../content/ludzie.ts';
import { KRAJE } from '../../content/zagranica.ts';
import { ogranicz } from '../liczby.ts';
import { los, losInt, losNormalny, skrot, szansa, wybierz, type Rng } from '../rng/rng.ts';
import { CECHY, CHARAKTERY, type Cecha, type Charakter, type Cechy, type Kraj, type Poziom, type Pozycja, type StanGry, type StatySezonu, type Zawodnik } from './typy.ts';

/** Pełne wiersze wag. Suma jest rozpisana ręcznie, bo to najczęściej liczone wyrażenie w grze. */
const WAGI_PELNE = Object.fromEntries(
  Object.entries(WAGI).map(([p, w]) => [p, Object.fromEntries(CECHY.map((c) => [c, w[c] ?? 0]))]),
) as Record<Pozycja, Record<Cecha, number>>;

export function silaZCech(c: Cechy, p: Pozycja): number {
  const w = WAGI_PELNE[p];
  return c.szybkosc * w.szybkosc + c.technika * w.technika + c.podania * w.podania + c.strzal * w.strzal
    + c.obrona * w.obrona + c.bramkarstwo * w.bramkarstwo + c.wytrzymalosc * w.wytrzymalosc;
}

/** Ogólna siła na głównej pozycji, bez kondycji, morale i formy. */
export const silaZawodnika = (z: Zawodnik): number => silaZCech(z.cechy, z.pozycja);

export const nazwaZawodnika = (z: Zawodnik): string => `${z.imie} ${z.nazwisko}`;
export const dostepny = (z: Zawodnik): boolean => z.kontuzja === 0 && z.zawieszenie === 0 && z.nieobecny === 0;
export function forma(z: Zawodnik): number {
  if (!z.oceny.length) return STAN.sredniaOcena;
  let s = 0;
  for (const o of z.oceny) s += o;
  return s / z.oceny.length;
}

/** Mnożnik cech wynikający z morale i formy, od 0,9 do 1,1. */
export function mnoznikStanu(z: Zawodnik): number {
  const m = ((z.morale - 50) / 50) * STAN.wplywMorale;
  const f = ogranicz((forma(z) - STAN.sredniaOcena) / 1.5, -1, 1) * STAN.wplywFormy;
  return 1 + m + f;
}

/** Zawodnik wychowany za granicą dostaje tamtejsze imię i nazwisko. Wynika z numeru, więc nie rusza innych losów. */
export function miejscowy(k: { zagranica?: Kraj }, z: Zawodnik): Zawodnik {
  if (!k.zagranica) return z;
  const { imiona, nazwiska } = KRAJE[k.zagranica];
  z.imie = imiona[skrot('imie', z.id) % imiona.length]!;
  z.nazwisko = nazwiska[skrot('nazwisko', z.id) % nazwiska.length]!;
  return z;
}

export const pusteStaty = (): StatySezonu => ({ mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, sumaOcen: 0 });

/** Przesuwa cechy tak, żeby siła na pozycji wyniosła dokładnie `cel`. */
export function dopasujSile(c: Cechy, p: Pozycja, cel: number): void {
  for (let i = 0; i < 3; i++) {
    const d = cel - silaZCech(c, p);
    if (Math.abs(d) < 0.05) return;
    for (const k of CECHY) c[k] = ogranicz(c[k] + d, 1, 99);
  }
}

const SUMA_CHARAKTEROW = CHARAKTERY.reduce((a, c) => a + CHARAKTER.wagi[c], 0);
/** Charakter wynika z numeru zawodnika, więc nie zużywa losów świata, a stare zapisy dostają go tak samo. */
export function charakterZId(id: number): Charakter {
  let x = skrot('charakter', id) % SUMA_CHARAKTEROW;
  for (const c of CHARAKTERY) if ((x -= CHARAKTER.wagi[c]) < 0) return c;
  return 'zwykly';
}

export interface OpcjeZawodnika {
  pozycja: Pozycja;
  sila: number;
  wiek?: number;
  potencjal?: number;
  poziom: Poziom;
  rok: number;
}

export function nowyZawodnik(r: Rng, id: number, o: OpcjeZawodnika): Zawodnik {
  const wiek = o.wiek ?? Math.round(ogranicz(losNormalny(r, 25.5, 4.6), 17, 36));
  const cechy = Object.fromEntries(
    CECHY.map((k) => [k, ogranicz(o.sila + PROFIL[o.pozycja][k] + losNormalny(r, 0, 4), 1, 99)]),
  ) as Cechy;
  dopasujSile(cechy, o.pozycja, ogranicz(o.sila, 12, 96));
  const zapas = wiek >= 29 ? 0 : Math.max(0, losNormalny(r, (29 - wiek) * 0.75, 2));
  const poboczne: Pozycja[] = [];
  if (o.pozycja !== 'BR' && szansa(r, 0.45)) {
    poboczne.push(o.pozycja === 'PO' ? wybierz(r, ['OB', 'NA'] as const) : 'PO');
  }
  const zawodowiec = o.poziom <= POZIOM_KONTRAKTOW;
  return {
    id,
    imie: wybierz(r, IMIONA),
    nazwisko: wybierz(r, NAZWISKA),
    wiek,
    pozycja: o.pozycja,
    poboczne,
    cechy,
    potencjal: Math.min(97, o.potencjal ?? o.sila + zapas),
    kondycja: losInt(r, 88, 100),
    morale: losInt(r, 45, 60),
    oceny: [],
    kontuzja: 0,
    zawieszenie: 0,
    nieobecny: 0,
    zolte: 0,
    zawod: wiek < 19 ? ZAWOD_UCZEN : zawodowiec ? ZAWOD_ZAWODOWIEC : wybierz(r, ZAWODY).nazwa,
    charakter: charakterZId(id),
    kontrakt: { pensja: 0, doSezonu: o.rok + losInt(r, 0, 2) },
    wyglad: { skora: Math.floor(los(r) * 4), wlosy: Math.floor(los(r) * 6), fryzura: Math.floor(los(r) * 5) },
    stat: pusteStaty(),
    goleKariera: 0,
    meczeKariera: 0,
    klubId: null,
    naSprzedaz: false,
    chceOdejsc: false,
  };
}

/** Rynkowa pensja za sezon: rośnie z siłą zawodnika i trochę z poziomem ligi. */
export function pensjaRynkowa(sila: number, poziom: Poziom): number {
  if (poziom > POZIOM_KONTRAKTOW) return 0;
  const w = przychodDlaSily(sila) ** 0.35 * LIGI[poziom].przychod ** 0.65;
  return Math.round((w * PENSJE.udzial) / PENSJE.dzielnik);
}
const PENSJE = { udzial: 0.52, dzielnik: 18 };

/** Przychód klubu, dla którego dana siła jest przeciętna. Wykładnicza interpolacja tabeli lig. */
export function przychodDlaSily(sila: number): number {
  const x = ogranicz((82 - sila) / 6 + 1, 0.2, 9.5);
  const d = ogranicz(Math.floor(x), 1, 7);
  const a = Math.log(LIGI[d as Poziom].przychod);
  const b = Math.log(LIGI[(d + 1) as Poziom].przychod);
  return Math.exp(a + (b - a) * (x - d));
}

export const zawodnicyKlubu = (stan: Pick<StanGry, 'zawodnicy'>, kadra: readonly number[]): Zawodnik[] =>
  kadra.map((id) => stan.zawodnicy[id]!);

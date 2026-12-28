import type { Rng, Strumienie } from '../rng/rng.ts';

export type Pozycja = 'BR' | 'OB' | 'PO' | 'NA';
export const POZYCJE: readonly Pozycja[] = ['BR', 'OB', 'PO', 'NA'];

export const CECHY = ['szybkosc', 'technika', 'podania', 'strzal', 'obrona', 'bramkarstwo', 'wytrzymalosc'] as const;
export type Cecha = (typeof CECHY)[number];
export type Cechy = Record<Cecha, number>;

/** 8 = B-klasa, 1 = Ekstraklasa. */
export type Poziom = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const POZIOMY: readonly Poziom[] = [1, 2, 3, 4, 5, 6, 7, 8];

export interface StatySezonu {
  mecze: number;
  gole: number;
  asysty: number;
  zolte: number;
  czerwone: number;
  minuty: number;
  sumaOcen: number;
}

export interface Kontrakt {
  /** Pensja za cały sezon; 0 w ligach amatorskich. */
  pensja: number;
  /** Rok rozpoczęcia ostatniego sezonu, w którym umowa obowiązuje. */
  doSezonu: number;
}

export interface Obietnica {
  typ: 'sklad';
  /** Ile meczów klubu już minęło i w ilu zawodnik wyszedł od początku. */
  mecze: number;
  wystepy: number;
}

export interface Zawodnik {
  id: number;
  imie: string;
  nazwisko: string;
  wiek: number;
  pozycja: Pozycja;
  poboczne: Pozycja[];
  cechy: Cechy;
  /** Najwyższa siła, do jakiej może dojść dzięki treningowi. */
  potencjal: number;
  kondycja: number;
  morale: number;
  /** Oceny z ostatnich pięciu meczów. */
  oceny: number[];
  /** Tygodnie do powrotu po kontuzji. */
  kontuzja: number;
  /** Mecze pauzy za kartki. */
  zawieszenie: number;
  /** Tygodnie nieobecności z powodów życiowych. */
  nieobecny: number;
  /** Żółte kartki od ostatniej pauzy. */
  zolte: number;
  zawod: string;
  kontrakt: Kontrakt;
  wyglad: { skora: number; wlosy: number; fryzura: number };
  stat: StatySezonu;
  goleKariera: number;
  meczeKariera: number;
  klubId: number | null;
  naSprzedaz: boolean;
  chceOdejsc: boolean;
  obietnica?: Obietnica;
  /** Siła z ostatnich tygodni, tylko w klubie gracza. Służy strzałkom trendu. */
  trend?: number[];
  /** Cechy na początku sezonu, tylko w klubie gracza. */
  cechyStart?: Cechy;
}

export type Formacja = '4-4-2' | '4-3-3' | '5-3-2';
export const FORMACJE: readonly Formacja[] = ['4-4-2', '4-3-3', '5-3-2'];
/** Suwaki mają trzy poziomy: -1, 0, 1. */
export type Suwak = -1 | 0 | 1;

export interface Taktyka {
  formacja: Formacja;
  pressing: Suwak;
  tempo: Suwak;
  nastawienie: Suwak;
  /** 11 zawodników w kolejności miejsc formacji; 0 to puste miejsce. */
  sklad: number[];
  lawka: number[];
  karny: number;
  /** Asystent sam robi zmiany w trakcie meczu. */
  autoZmiany: boolean;
}

export type StylAI = 'wyrownany' | 'ofensywny' | 'defensywny' | 'pressing';
export type Wzor = 'gladkie' | 'pasy' | 'polowki' | 'szarfa';
export interface Barwy {
  koszulka: string;
  dodatek: string;
  spodenki: string;
  wzor: Wzor;
}

export type RodzajTreningu = 'kondycja' | 'technika' | 'atak' | 'obrona' | 'taktyka' | 'luz';

export interface Budowa {
  /** Numer rozbudowy 1-7. */
  cel: number;
  zostalo: number;
  razem: number;
}

export interface MiejsceWHistorii {
  rok: number;
  poziom: Poziom;
  miejsce: number;
  punkty: number;
}

export interface Klub {
  id: number;
  nazwa: string;
  miejscowosc: string;
  poziom: Poziom;
  barwy: Barwy;
  kadra: number[];
  taktyka: Taktyka;
  saldo: number;
  /** 0-100, środek 50. */
  reputacja: number;
  /** Liczba ukończonych rozbudów, 0-7. */
  stadion: number;
  budowa: Budowa | null;
  cenaBiletu: number;
  trening: RodzajTreningu;
  /** Premia punktów siły z treningu taktycznego na najbliższy mecz. */
  zgranie: number;
  styl: StylAI;
  /** O ile punktów klub AI celuje powyżej średniej ligi. */
  ambicja: number;
  /** Ostatnie miejsce w B-klasie w poprzednim sezonie. */
  ostatniWBKlasie: boolean;
  /** Mnożnik umowy sponsorskiej na ten sezon. */
  sponsor: number;
  historia: MiejsceWHistorii[];
  tytuly: number;
}

export interface GolMeczu {
  minuta: number;
  zawodnik: number;
  druzyna: 0 | 1;
}

/** Zapis meczu w sezonie. Pełny przebieg istnieje tylko w pamięci, dla meczu gracza. */
export interface Mecz {
  id: number;
  poziom: Poziom;
  kolejka: number;
  dom: number;
  gosc: number;
  wynik: [number, number] | null;
  walkower?: boolean;
  gole: GolMeczu[];
  strzaly: [number, number];
  kartki: { zawodnik: number; czerwona: boolean }[];
  kontuzje: { zawodnik: number; tygodnie: number }[];
  widzow: number;
}

export interface Sezon {
  /** Rok rozpoczęcia, np. 1998 dla sezonu 1998/99. */
  rok: number;
  tydzien: number;
  mecze: Mecz[];
}

export type KategoriaTransakcji =
  | 'saldo' | 'bilety' | 'kielbaski' | 'sponsor' | 'dotacja' | 'telewizja' | 'nagroda'
  | 'sedziowie' | 'wyjazd' | 'utrzymanie' | 'sprzet' | 'premie' | 'pensje' | 'czynsz'
  | 'transfer' | 'stadion' | 'zdarzenie' | 'pozyczka';

export interface Transakcja {
  rok: number;
  tydzien: number;
  kwota: number;
  kategoria: KategoriaTransakcji;
  opis: string;
}

export interface OfertaZaZawodnika {
  id: number;
  zawodnik: number;
  klub: number;
  kwota: number;
}

export interface WpisHistoriiTransferow {
  rok: number;
  tydzien: number;
  zawodnik: string;
  z: string;
  do: string;
  kwota: number;
}

export interface Wiadomosc {
  rok: number;
  tydzien: number;
  typ: 'info' | 'dobra' | 'zla';
  tekst: string;
}

export interface CelZarzadu {
  /** Najgorsze miejsce, które zarząd uzna za spełnienie celu. */
  miejsce: number;
  opis: string;
}

export type EkranPrzelomowy =
  | { typ: 'koniecSezonu'; dane: PodsumowanieSezonu }
  | { typ: 'awans' | 'spadek' | 'mistrzostwo'; rok: number; klub: string; poziom: Poziom; miejsce: number; punkty: number }
  | { typ: 'zwolnienie'; rok: number; klub: string; poziom: Poziom; propozycje: number[] }
  | { typ: 'bankructwo' | 'rozwiazanie'; rok: number; klub: string; poziom: Poziom; saldo: number };

export interface PodsumowanieSezonu {
  rok: number;
  poziom: Poziom;
  miejsce: number;
  punkty: number;
  cel: CelZarzadu;
  ocenaZarzadu: 'spelniony' | 'niespelniony' | 'wyraznieNiespelniony';
  bilans: number;
  krolStrzelcow: { nazwa: string; klub: string; gole: number } | null;
  najlepszy: { nazwa: string; ocena: number } | null;
  odeszli: string[];
  juniorzy: string[];
}

/** Streszczenie sezonu jednej ligi: tylko to, co warto pamiętać po latach. */
export interface ArchiwumLigi {
  poziom: Poziom;
  tabela: [klub: number, punkty: number, goleZa: number, golePrzeciw: number][];
  krol: { nazwa: string; klub: number; gole: number } | null;
}
export interface ArchiwumSezonu {
  rok: number;
  ligi: ArchiwumLigi[];
}

export interface WpisKariery {
  rok: number;
  klub: string;
  poziom: Poziom;
  miejsce: number;
  punkty: number;
  wydarzenie: '' | 'awans' | 'spadek' | 'mistrzostwo' | 'zwolnienie' | 'bankructwo' | 'rozwiazanie';
}

export interface AktywneZdarzenie {
  id: string;
  zawodnik?: number;
  zawodnik2?: number;
}

export interface Pozyczka {
  kwota: number;
  /** Rok sezonu, w którym jest spłacana. */
  splataW: number;
}

export interface StanGry {
  wersja: number;
  seed: string;
  strumienie: Strumienie;
  sezon: Sezon;
  kluby: Klub[];
  zawodnicy: Record<number, Zawodnik>;
  nastepnyId: number;
  klubGracza: number;
  cel: CelZarzadu;
  /** Ile razy z rzędu cel był wyraźnie niespełniony. */
  niespelnione: number;
  transakcje: Transakcja[];
  wiadomosci: Wiadomosc[];
  /** Zawodnicy widoczni na liście transferowej. */
  lista: number[];
  oferty: OfertaZaZawodnika[];
  historiaTransferow: WpisHistoriiTransferow[];
  /** Jak dobrze znamy obcego zawodnika: 1 po meczu przeciwko niemu, 2 po kolejnym. */
  wiedza: Record<number, number>;
  zdarzenie: AktywneZdarzenie | null;
  /** Tydzień bezwzględny, w którym zdarzenie wystąpiło ostatnio. */
  ostatnieZdarzenia: Record<string, number>;
  /** Tymczasowe skutki zdarzeń na najbliższy tydzień. */
  efekty: { frekwencja: number; sila: number; bezDomu: boolean };
  tygodniePodProgiem: number;
  pozyczka: Pozyczka | null;
  pozyczkaUzyta: boolean;
  ekrany: EkranPrzelomowy[];
  /** Mecz gracza z ostatniej kolejki. */
  raport: RaportMeczu | null;
  koniecGry: 'bankructwo' | 'rozwiazanie' | null;
  archiwum: ArchiwumSezonu[];
  kariera: WpisKariery[];
  samouczek: number;
}

/* ---------- Mecz ---------- */

export type StrefaCzynnika = 'sila' | 'taktyka' | 'zmeczenie' | 'oslabienie' | 'boisko' | 'skutecznosc' | 'bramkarz';

export type TypZdarzeniaMeczu =
  | 'poczatek' | 'przerwa' | 'koniec' | 'gol' | 'obrona' | 'pudlo' | 'blok' | 'faul'
  | 'zolta' | 'czerwona' | 'kontuzja' | 'zmiana' | 'karny' | 'rozny' | 'wolny' | 'taktyka' | 'walkower';

export interface ZdarzenieMeczu {
  faza: number;
  sekunda: number;
  typ: TypZdarzeniaMeczu;
  druzyna: 0 | 1;
  zawodnik?: number;
  /** Asystent, zmieniany, faulowany albo bramkarz, zależnie od typu. */
  zawodnik2?: number;
  /** Wynik po tym zdarzeniu. */
  wynik: [number, number];
}

export interface StatyDruzyny {
  gole: number;
  strzaly: number;
  celne: number;
  posiadanie: number;
  rozne: number;
  faule: number;
  zolte: number;
  czerwone: number;
  /** Suma szans na gola ze wszystkich strzałów. */
  xg: number;
  rozegrania: number;
  udaneRozegrania: number;
  ataki: number;
  odbiory: number;
  strzalyPo70: number;
}

export interface ZawodnikMeczu {
  id: number;
  pozycja: Pozycja;
  poboczne: Pozycja[];
  cechy: Cechy;
  kondycja: number;
  /** Łączny mnożnik morale i formy. */
  mnoznik: number;
  ocena: number;
  gole: number;
  asysty: number;
  zolte: number;
  czerwona: boolean;
  /** Tygodnie przerwy, jeśli doznał kontuzji w tym meczu. */
  kontuzja: number;
  /** Sekunda wejścia i zejścia; -1 oznacza, że nie nastąpiło. */
  wszedl: number;
  zszedl: number;
}

export interface DruzynaMeczu {
  klubId: number;
  nazwa: string;
  gracz: boolean;
  taktyka: Taktyka;
  zawodnicy: ZawodnikMeczu[];
  /** Indeksy w `zawodnicy` dla 11 miejsc formacji; -1 to brak zawodnika. */
  boisko: number[];
  /** Indeksy dostępnych rezerwowych. */
  lawka: number[];
  zmiany: number;
  bonus: number;
  staty: StatyDruzyny;
  /** Wkład czynników w oczekiwane gole bilansu tej drużyny. */
  wklad: Record<StrefaCzynnika, number>;
  /** Średnia kondycja pomocy w 70. minucie. */
  pomoc70: number;
}

export type TypFazy = 'gra' | 'karny' | 'rozny' | 'wolny';

export interface OpisFazy {
  nr: number;
  odSekundy: number;
  doSekundy: number;
  typ: TypFazy;
  druzyna: 0 | 1;
  kontra: boolean;
  /** Gdzie zakończyła się faza. */
  wynik: 'strataRozegranie' | 'strataAtak' | 'faul' | 'gol' | 'obrona' | 'pudlo' | 'blok' | 'brak';
  strzelec?: number;
  asysta?: number;
  faulujacy?: number;
  faulowany?: number;
  /** Kto był na boisku w tej fazie: indeksy w `zawodnicy` dla miejsc formacji. */
  boisko: [number[], number[]];
  /** Czy drużyny grają już drugą połowę, po zmianie stron. */
  drugaPolowa: boolean;
}

export interface StanMeczu {
  poziom: Poziom;
  rng: Rng;
  faza: number;
  sekunda: number;
  druzyny: [DruzynaMeczu, DruzynaMeczu];
  dom: number;
  nastepna: { typ: TypFazy; druzyna: 0 | 1 | -1; kontra: number };
  zdarzenia: ZdarzenieMeczu[];
  poPrzerwie: boolean;
  koniec: boolean;
  walkower: -1 | 0 | 1;
  ostatnia: OpisFazy | null;
}

/** Decyzja gracza w meczu: działa od początku podanej fazy. */
export interface DecyzjaMeczu {
  faza: number;
  zmiana?: { schodzi: number; wchodzi: number };
  taktyka?: Partial<Pick<Taktyka, 'formacja' | 'pressing' | 'tempo' | 'nastawienie' | 'autoZmiany'>>;
}

export interface PrzyczynaWyniku {
  czynnik: StrefaCzynnika | 'los';
  tekst: string;
  /** Wpływ na bilans goli z perspektywy gracza. */
  wplyw: number;
}

export interface RaportMeczu {
  meczId: number;
  rok: number;
  kolejka: number;
  dom: number;
  gosc: number;
  wynik: [number, number];
  walkower: boolean;
  widzow: number;
  staty: [StatyDruzyny, StatyDruzyny];
  oceny: { druzyna: 0 | 1; zawodnik: number; nazwa: string; pozycja: Pozycja; ocena: number; gole: number; asysty: number; minuty: number }[];
  gole: { minuta: number; druzyna: 0 | 1; nazwa: string }[];
  przyczyny: PrzyczynaWyniku[];
  finanse: { opis: string; kwota: number }[];
}

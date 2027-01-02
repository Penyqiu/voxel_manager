import type { Rng, Strumienie } from '../rng/rng.ts';

export type Pozycja = 'BR' | 'OB' | 'PO' | 'NA';
export const POZYCJE: readonly Pozycja[] = ['BR', 'OB', 'PO', 'NA'];

export const CECHY = ['szybkosc', 'technika', 'podania', 'strzal', 'obrona', 'bramkarstwo', 'wytrzymalosc'] as const;
export type Cecha = (typeof CECHY)[number];
export type Cechy = Record<Cecha, number>;

/** 8 = B-klasa, 1 = Ekstraklasa. */
export type Poziom = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const POZIOMY: readonly Poziom[] = [1, 2, 3, 4, 5, 6, 7, 8];

export const CHARAKTERY = ['zwykly', 'lider', 'len', 'awanturnik', 'wrazliwy', 'dusza', 'ambitny'] as const;
export type Charakter = (typeof CHARAKTERY)[number];

/** Więź dwóch zawodników klubu gracza. Działa, gdy obaj są na boisku. */
export interface Relacja {
  a: number;
  b: number;
  typ: 'klotnia' | 'przyjazn';
  bracia?: boolean;
}

/** Ton rozmowy w przerwie meczu. */
export const TONY = ['spokojna', 'ostra', 'zart'] as const;
export type Ton = (typeof TONY)[number];
/** Okrzyki z ławki działające przez kilka minut. */
export const OKRZYKI = ['naprzod', 'faulowac', 'czas'] as const;
export type Okrzyk = (typeof OKRZYKI)[number];

export const UMIEJETNOSCI = ['motywator', 'krzykacz', 'taktyk', 'fizjo', 'wychowawca', 'oko', 'negocjator', 'mediator'] as const;
export type Umiejetnosc = (typeof UMIEJETNOSCI)[number];

export const TRUDNOSCI = ['spokojny', 'zwykly', 'twardy'] as const;
export type Trudnosc = (typeof TRUDNOSCI)[number];
/** Charakter trenera rywala. Każdy oprócz rzemieślnika ma słabość, którą da się wykorzystać. */
/** Sędziowie znani z nazwiska. Każdy gwiżdże po swojemu. */
export const SEDZIOWIE_ID = ['aptekarz', 'drzemka', 'kartonik', 'swojak', 'wapno', 'rowniak'] as const;
export type Sedzia = (typeof SEDZIOWIE_ID)[number];
export const STANY_MURAWY = ['sucha', 'mokra', 'bloto', 'snieg'] as const;
export type StanMurawy = (typeof STANY_MURAWY)[number];
export interface WarunkiMeczu { sedzia: Sedzia; murawa: StanMurawy }
/** Przepisy danego sezonu: limit zmian, pianka sędziego i powtórki wideo. */
export interface ZasadyMeczu { zmian: number; pianka: boolean; wideo: boolean }

export const MIEJSCA_OBOZU = ['remiza', 'jezioro', 'gory', 'zagranica'] as const;
export type MiejsceObozu = (typeof MIEJSCA_OBOZU)[number];
export const NACISKI_OBOZU = ['bieganie', 'pilka', 'ognisko'] as const;
export type NaciskObozu = (typeof NACISKI_OBOZU)[number];
export const SPARINGI = ['brak', 'slabszy', 'rowny', 'mocniejszy'] as const;
export type Sparing = (typeof SPARINGI)[number];
export interface PlanObozu { miejsce: MiejsceObozu; nacisk: NaciskObozu; sparing: Sparing }
export interface Oboz extends PlanObozu {
  rok: number;
  pora: 'lato' | 'zima';
  /** Drużyna już wróciła. */
  byl: boolean;
  /** Premia do siły i dodatkowa regeneracja przez `zostalo` kolejek. */
  sila: number;
  regeneracja: number;
  zostalo: number;
  relacja: string[];
}

export const TYPY_TRENEROW = ['rzemieslnik', 'murarz', 'ostry', 'hazardzista', 'kameleon'] as const;
export type TypTrenera = (typeof TYPY_TRENEROW)[number];
export const ROLE = ['asystent', 'bramkarze', 'masazysta', 'skaut'] as const;
export type Rola = (typeof ROLE)[number];
/** Czym drużyna jedzie na wyjazd. */
export const TRANSPORTY = ['autokar', 'busy', 'auta'] as const;
export type Transport = (typeof TRANSPORTY)[number];
export const POWODY_PROSB = ['zniwa', 'wykopki', 'nocka', 'wesele', 'egzamin', 'prawko', 'chrzciny', 'swiniobicie', 'remiza', 'krowa'] as const;
export type PowodProsby = (typeof POWODY_PROSB)[number];
export type OdpowiedzNaProsbe = 'zgoda' | 'uklad' | 'odmowa';
export const WADY_ASYSTENTA = ['koledzy', 'weterani', 'mlodziez', 'twardziel', 'pamiec'] as const;
export type WadaAsystenta = (typeof WADY_ASYSTENTA)[number];
/** Zmiana w składzie, którą poleca asystent. */
export interface RadaAsystenta { miejsce: number; schodzi: number; wchodzi: number; slowa: string }
export interface PracaAsystenta {
  /** Wspólne mecze, wszystkie rady i te, które okazały się słuszne. */
  mecze: number;
  razem: number;
  trafne: number;
  /** Rady, których posłuchaliśmy przed najbliższym meczem. */
  posluchane: RadaAsystenta[];
  dziennik: { wchodzi: string; schodzi: string; trafna: boolean; posluchana: boolean }[];
}
export const WARIANTY_ROZNEGO = ['bliski', 'daleki', 'krotki'] as const;
export type WariantRoznego = (typeof WARIANTY_ROZNEGO)[number];
export const WARIANTY_WOLNEGO = ['strzal', 'wrzutka'] as const;
export type WariantWolnego = (typeof WARIANTY_WOLNEGO)[number];
/** Plan na jeden mecz, wybierany przed wyjściem na boisko. */
export const TYPY_ODPRAW = ['skrzydla', 'srodek', 'strzaly', 'mur', 'kontra'] as const;
export type TypOdprawy = (typeof TYPY_ODPRAW)[number];
export const REGIONY = ['wsie', 'miasto', 'zagranica'] as const;
export type Region = (typeof REGIONY)[number];
export const TYPY_UMOW = ['stala', 'wyniki', 'dziwna'] as const;
export type TypUmowySponsora = (typeof TYPY_UMOW)[number];
export const WARUNKI_FIRM = ['rozowe', 'catering', 'reklama'] as const;
export type FirmaWarunek = (typeof WARUNKI_FIRM)[number];
export interface UmowaSponsora {
  typ: TypUmowySponsora;
  firma: string;
  warunek?: FirmaWarunek;
}
export const ZAKUPY = ['garnitur', 'maluch', 'licencja2', 'telefon', 'licencja1', 'mieszkanie', 'licencjaPro', 'dom', 'willa'] as const;
export type Zakup = (typeof ZAKUPY)[number];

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
  charakter: Charakter;
  /** Wyszedł z naszej drużyny juniorów. */
  wychowanek?: boolean;
  /** Nauka indywidualna: nowa pozycja albo zadanie. */
  nauka?: { pozycja?: Pozycja; zadanie?: TypZadania; postep: number; razem: number };
  /** Zadania wyćwiczone na treningach indywidualnych. */
  wyuczone?: TypZadania[];
  kontrakt: Kontrakt;
  wyglad: { skora: number; wlosy: number; fryzura: number };
  stat: StatySezonu;
  goleKariera: number;
  meczeKariera: number;
  klubId: number | null;
  naSprzedaz: boolean;
  chceOdejsc: boolean;
  obietnica?: Obietnica;
  /** Liczba powołań do kadry. Podnoszą wartość. */
  powolania?: number;
  /** Klub macierzysty i bezwzględny tydzień powrotu z wypożyczenia. */
  wypozyczenie?: { klub: number; powrot: number; junior?: boolean };
  /** Procent od następnej sprzedaży należny dawnemu klubowi. */
  klauzula?: { klub: number; procent: number };
  /** Siła z ostatnich tygodni, tylko w klubie gracza. Służy strzałkom trendu. */
  trend?: number[];
  /** Cechy na początku sezonu, tylko w klubie gracza. */
  cechyStart?: Cechy;
}

export type Formacja = '4-4-2' | '4-3-3' | '5-3-2';
export const FORMACJE: readonly Formacja[] = ['4-4-2', '4-3-3', '5-3-2'];
/** Suwaki mają trzy poziomy: -1, 0, 1. */
export type Suwak = -1 | 0 | 1;

/** Zadania dla pojedynczych zawodników, po dwa na formację. */
export const TYPY_ZADAN = ['plaster', 'wahadlo', 'rozgrywajacy', 'schodzacy', 'lis', 'falszywa'] as const;
export type TypZadania = (typeof TYPY_ZADAN)[number];

export interface Taktyka {
  formacja: Formacja;
  pressing: Suwak;
  tempo: Suwak;
  nastawienie: Suwak;
  /** Jak ostro wchodzimy w nogi. Brak oznacza zwykłą grę. */
  ostrosc?: Suwak;
  /** Jak wysoko stoi obrona. Brak oznacza zwykłą linię. */
  linia?: Suwak;
  /** 11 zawodników w kolejności miejsc formacji; 0 to puste miejsce. */
  sklad: number[];
  lawka: number[];
  karny: number;
  /** Wykonawcy stałych fragmentów; 0 to wybór asystenta. */
  rozny: number;
  wolny: number;
  wariantRoznego: WariantRoznego;
  wariantWolnego: WariantWolnego;
  /** Asystent sam robi zmiany w trakcie meczu. */
  autoZmiany: boolean;
  /** Kto ma które zadanie. Działa, gdy zawodnik gra na właściwej pozycji, i kończy się z jego zejściem. */
  zadania?: Partial<Record<TypZadania, number>>;
}

export type StylAI = 'wyrownany' | 'ofensywny' | 'defensywny' | 'pressing';
export type Wzor = 'gladkie' | 'pasy' | 'polowki' | 'szarfa';
export interface Barwy {
  koszulka: string;
  dodatek: string;
  spodenki: string;
  wzor: Wzor;
}

export type RodzajTreningu = 'kondycja' | 'technika' | 'atak' | 'obrona' | 'taktyka' | 'stale' | 'luz';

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

/** Kraje, w których można dostać pracę. */
export const KRAJE_ID = ['slowacja', 'czechy', 'norwegia', 'szkocja', 'niemcy', 'turcja', 'wlochy', 'hiszpania'] as const;
export type Kraj = (typeof KRAJE_ID)[number];

export interface Klub {
  id: number;
  nazwa: string;
  miejscowosc: string;
  poziom: Poziom;
  /** Kraj, jeśli klub gra w lidze zagranicznej. Poziom mówi wtedy, której polskiej lidze odpowiada. */
  zagranica?: Kraj;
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
  /** Znak na herbie wybrany przez gracza. Pozostałe kluby mają go z listy. */
  herb?: string;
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
  puchar?: boolean;
  /** Mecz z klubem zagranicznym. Ma też znacznik `puchar`. */
  europa?: boolean;
  /** Wynik serii rzutów karnych, tylko w pucharze. */
  karne?: [number, number];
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
  /** Punkty odjęte klubowi gracza w tym sezonie. */
  kara: number;
  /** Ukarany klub, jeśli gracz zdążył go zmienić. */
  karaKlub?: number;
}

export type KategoriaTransakcji =
  | 'saldo' | 'bilety' | 'kielbaski' | 'sponsor' | 'dotacja' | 'telewizja' | 'nagroda'
  | 'sedziowie' | 'wyjazd' | 'utrzymanie' | 'sprzet' | 'premie' | 'pensje' | 'czynsz'
  | 'transfer' | 'stadion' | 'zdarzenie' | 'pozyczka' | 'trener' | 'sztab';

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
  /** Klub chce nam dopiec: odmowa boli zawodnika bardziej. */
  odwet?: boolean;
  /** Kupuje trener, który wciąż wraca. */
  nemezis?: boolean;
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
  | { typ: 'awans' | 'spadek' | 'mistrzostwo'; rok: number; klub: string; poziom: Poziom; miejsce: number; punkty: number; kraj?: Kraj }
  | { typ: 'propozycje'; rok: number; klub: string; poziom: Poziom; oferty: OfertaPoSezonie[] }
  | { typ: 'puchar'; rok: number; klub: string; poziom: Poziom; rywal: string; wynik: string; kraj?: Kraj }
  | { typ: 'europa'; rok: number; klub: string; poziom: Poziom; rywal: string; wynik: string; rozgrywki: TypEuropy }
  | {
    typ: 'pozegnanie'; rok: number; klub: string; poziom: Poziom; zawodnik: number; nazwa: string; mecze: number; gole: number; gosc: GoscPozegnania; prezent: PrezentPozegnania;
    rywal: string; oni: string[]; wynik: string; strzelcy: string[]; widzow: number; przychod: number; koszt: number; przebieg: string[];
  }
  | { typ: 'scenariusz'; rok: number; klub: string; poziom: Poziom; scenariusz: Scenariusz; udany: boolean }
  | { typ: 'zwolnienie'; rok: number; klub: string; poziom: Poziom; propozycje: number[] }
  | { typ: 'bankructwo' | 'rozwiazanie'; rok: number; klub: string; poziom: Poziom; saldo: number };

/** Propozycja pracy na nowy sezon. Dane klubu są zapisane, bo zagraniczny może jeszcze nie istnieć w świecie. */
export interface OfertaPoSezonie {
  klub: number;
  kraj?: Kraj;
  nazwa: string;
  poziom: Poziom;
  sila: number;
  /** Miejsce w ostatnim sezonie. */
  miejsce: number;
  mnoznik: number;
  rozmowa?: RozmowaOPracy;
}

/** O co prosi trener: stopień pensji i budżetu (0-3) oraz łatwiejszy albo trudniejszy cel. */
export interface WarunkiPracy { pensja: number; budzet: number; cel: -1 | 0 | 1 }
export interface RozmowaOPracy {
  proby: number;
  /** Ostatnia odpowiedź prezesa. Po `zgoda` obowiązują `warunki`, a po `koniec` klub wycofał propozycję. */
  odpowiedz: 'zgoda' | 'blisko' | 'daleko' | 'koniec';
  warunki: WarunkiPracy;
}

/** Zmiany z ostatniego tygodnia. Pary to stan przed i po. */
export interface SkrotTygodnia {
  rok: number;
  tydzien: number;
  kasa: number;
  /** Największe pozycje z kasy. */
  pozycje: [KategoriaTransakcji, number][];
  miejsce: [number, number];
  kibice: [number, number];
  zaufanie: [number, number];
  cechy: { nazwa: string; cecha: Cecha; z: number; na: number }[];
  forma: { nazwa: string; z: number; na: number }[];
  morale: { nazwa: string; z: number; na: number }[];
  urazy: string[];
  wrocili: string[];
}

export interface PodsumowanieSezonu {
  rok: number;
  poziom: Poziom;
  kraj?: Kraj;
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
  kraj?: Kraj;
  miejsce: number;
  punkty: number;
  wydarzenie: '' | 'awans' | 'spadek' | 'mistrzostwo' | 'zwolnienie' | 'bankructwo' | 'rozwiazanie';
}

export interface AktywneZdarzenie {
  id: string;
  zawodnik?: number;
  zawodnik2?: number;
  /** Dawny zawodnik, który wraca w tym zdarzeniu. */
  dawny?: number;
}

/* ---------- Dawni zawodnicy i pożegnania ---------- */

export type LosDawnego = 'gra' | 'trener' | 'firma' | 'kibic' | 'odpoczywa' | 'sztab' | 'unas';
export type Uczucie = 'cieple' | 'zimne' | 'obojetne';
export const POWODY_ROZSTANIA = ['zwolniony', 'sprzedany', 'umowa', 'koniec', 'odszedl', 'pozegnany'] as const;
export const GOSCIE = ['dawni', 'rywal', 'gwiazdy'] as const;
export type GoscPozegnania = (typeof GOSCIE)[number];
export const PREZENTY = ['zegarek', 'numer', 'posada'] as const;
export type PrezentPozegnania = (typeof PREZENTY)[number];

/** Kto grał u nas i odszedł. `uczucie` od -100 do 100 mówi, jak nas wspomina. */
export interface Dawny {
  id: number;
  nazwa: string;
  klub: string;
  rok: number;
  /** Wiek w chwili odejścia. */
  wiek: number;
  pozycja: Pozycja;
  mecze: number;
  gole: number;
  uczucie: number;
  powod: (typeof POWODY_ROZSTANIA)[number];
  /** Bezwzględny tydzień ostatniego powrotu w zdarzeniu albo 0. */
  ostatnio: number;
  prezent?: PrezentPozegnania;
}

/** Weteran, który ogłosił koniec kariery. `zostaje` oznacza, że dał się namówić na jeszcze jeden sezon. */
export interface Pozegnanie {
  zawodnik: number;
  stan: 'czeka' | 'skromnie' | 'bylo' | 'zostaje';
  namawiany: boolean;
  prezent?: PrezentPozegnania;
}

export const PIECZATKI = ['wjazd', 'sezon', 'jezyk', 'awans', 'puchar', 'mistrz'] as const;
export type Pieczatka = (typeof PIECZATKI)[number];

export interface Pozyczka {
  kwota: number;
  /** Rok sezonu, w którym jest spłacana. */
  splataW: number;
}

/** Puchar gminny: 16 klubów, cztery rundy w przerwie zimowej. Za granicą puchar krajowy: 10 klubów, sześć zaczyna od drugiej rundy. */
export interface Puchar {
  /** Runda do rozegrania, 1-4; 5 po finale. */
  runda: number;
  mecze: Mecz[];
  zwyciezca: number | null;
}

export const TYPY_EUROPY = ['mistrzow', 'kontynentu'] as const;
export type TypEuropy = (typeof TYPY_EUROPY)[number];
/** Puchar zagraniczny. Istnieją tylko nasi rywale, z prawdziwymi kadrami. */
export interface Europa {
  typ: TypEuropy;
  /** Runda do rozegrania, 1-7; 8 po finale. */
  runda: number;
  punkty: number;
  stan: 'trwa' | 'odpadl' | 'wygrany';
  mecze: Mecz[];
  kluby: (Klub & { kraj: string })[];
}

/** Trener, który idzie przez ligi równolegle z nami. */
export interface Nemezis {
  nazwa: string;
  typ: TypTrenera;
  klub: number;
  /** Od 0 do 3. Podnosi stawkę następnego spotkania. */
  napiecie: number;
  /** Nasze wygrane, remisy i porażki z nim. */
  bilans: [number, number, number];
  /** Ostatnia wypowiedź w gazecie. */
  slowa: string;
  /** Rok ostatniej próby podkupienia zawodnika. */
  podkupil: number;
  historia: { rok: number; klub: string; poziom: Poziom; miejsce: number }[];
}

export const POWODY_ODWETU = ['pogrom', 'transfer', 'gazeta', 'odejscie'] as const;
export type PowodOdwetu = (typeof POWODY_ODWETU)[number];

export const SCENARIUSZE_ID = ['bankrut', 'kara', 'wychowankowie'] as const;
export type Scenariusz = (typeof SCENARIUSZE_ID)[number];

export interface Derby {
  /** Klub zza miedzy w tym sezonie; 0, gdy jeszcze nie wyznaczony. */
  rywal: number;
  bilanse: Record<number, [wygrane: number, remisy: number, porazki: number]>;
  /** Dodatnia: tyle derbów z rzędu wygraliśmy. Ujemna: tyle przegraliśmy. */
  serie: Record<number, number>;
}

/** Obietnica złożona prezesowi albo sponsorowi. Rozlicza się w meczach ligowych. */
export interface Umowa {
  typ: 'siostrzeniec' | 'derby' | 'gole';
  zawodnik?: number;
  cel: number;
  licznik: number;
  /** Ile meczów zostało do rozliczenia. */
  zostalo: number;
}

export interface RekordMeczu {
  rok: number;
  klub: string;
  rywal: string;
  wynik: string;
  liczba: number;
}

export interface Kronika {
  zwyciestwo: RekordMeczu | null;
  porazka: RekordMeczu | null;
  widownia: RekordMeczu | null;
  /** Mecze ligowe bez porażki: obecna i najdłuższa seria. */
  seria: number;
  najSeria: number;
  /** Dotrzymane obietnice dla prezesa i sponsora. */
  slowa: number;
  /** Dorobek zawodników w klubach prowadzonych przez gracza. */
  ludzie: Record<number, { nazwa: string; klub: string; mecze: number; gole: number }>;
}

/* ---------- Szatnia, wieś i hala ---------- */

export const GADZETY_ID = ['grill', 'glosnik', 'ekspres', 'stol', 'autokar'] as const;
export type Gadzet = (typeof GADZETY_ID)[number];
export interface PosiadanyGadzet { co: Gadzet; zepsuty: boolean }

/** Miejsca pojawiają się w tej kolejności, a znikają w odwrotnej. */
export const MIEJSCA_WSI = ['przystanek', 'sklep', 'plac', 'droga', 'mural'] as const;
export type MiejsceWsi = (typeof MIEJSCA_WSI)[number];
/** `gasnie`: ostatnie z miejsc niszczeje i za pół roku może zniknąć. */
export interface Wies { stopien: number; gasnie: boolean }

export const STYLE_HALI = ['klepka', 'kontra', 'pressing'] as const;
export type StylHali = (typeof STYLE_HALI)[number];
export const TYPY_ZAGRAN = ['poczatek', 'podanie', 'strata', 'gol', 'obrona', 'banda', 'zmiana', 'przerwa', 'karny', 'koniec'] as const;
/** Jedno zagranie w hali. `kto` i `do` to miejsca na parkiecie: 0 to bramkarz, 1-4 reszta. */
export interface Zagranie {
  typ: (typeof TYPY_ZAGRAN)[number];
  s: number;
  d: 0 | 1;
  kto: number;
  do?: number;
  /** Id zawodnika: strzelca, wykonawcy karnego albo wchodzącego. */
  z?: number;
  udany?: boolean;
}
export interface MeczHali {
  /** Kolejki 1-3 to grupy, 4 to półfinały, 5 to finał. */
  runda: number;
  grupa: 0 | 1 | null;
  a: number;
  b: number;
  wynik: [number, number] | null;
  karne?: [number, number];
}
export interface TurniejHali {
  rok: number;
  runda: number;
  stan: 'trwa' | 'koniec';
  grupy: [number[], number[]];
  style: Record<number, StylHali>;
  mecze: MeczHali[];
  /** Ostatnia piątka i styl gracza. */
  piatka: number[];
  styl: StylHali;
  /** Gole naszych w turnieju. */
  strzelcy: Record<number, number>;
  /** 0 to odpadnięcie w grupie, 3 to zwycięstwo. */
  osiagniete: number;
  /** Przebieg naszego ostatniego meczu, do odtworzenia. `ludzie` to składy na pierwszy gwizdek. */
  ostatni: { mecz: number; ludzie: [number[], number[]]; zagrania: Zagranie[] } | null;
}

/* ---------- Prezes, stół, rezerwy, organizacja, ławka, analiza ---------- */

export const TYPY_PREZESOW = ['wujek', 'skapy', 'wizjoner', 'kibic', 'handlowiec'] as const;
export type TypPrezesa = (typeof TYPY_PREZESOW)[number];
export interface Prezes { nazwa: string; typ: TypPrezesa; /** Rok pierwszego sezonu kadencji. */ od: number }
export interface Wybory { kandydaci: { nazwa: string; typ: TypPrezesa }[]; poparcie: number | null }

export type TypRozmowcy = 'twardy' | 'sentymentalny' | 'niecierpliwy' | 'chytry';
export const RUCHY = ['konkret', 'blef', 'dodatek'] as const;
export type RuchPrzyStole = (typeof RUCHY)[number];
/** Rozmowa o zawodniku. Ustalony mnożnik ceny obowiązuje do końca sezonu. */
export interface Stol { mnoznik: number; cierpliwosc: number; stan: 'trwa' | 'koniec' | 'zerwany'; log: { ruch: RuchPrzyStole | 'wstan'; udany: boolean }[] }

export const KTO_W_REZERWACH = ['mlodzi', 'rezerwowi', 'wracajacy'] as const;
export type KtoWRezerwach = (typeof KTO_W_REZERWACH)[number];
export interface Rezerwy {
  aktywne: boolean;
  kto: KtoWRezerwach;
  /** Mecze, punkty, gole strzelone i stracone. Pierwsza pozycja to my. */
  tabela: [number, number, number, number][];
  ostatni: { rywal: number; wynik: [number, number]; strzelcy: string[] } | null;
  /** Miejscowy, który dobija się do pierwszej kadry. */
  objawienie: Zawodnik | null;
}

export const ATRAKCJE = ['brak', 'loteria', 'gosc', 'orkiestra'] as const;
export type Atrakcja = (typeof ATRAKCJE)[number];
export type Obsluga = 0 | 1 | 2;
export interface Organizacja { catering: Obsluga; ochrona: Obsluga; atrakcja: Atrakcja; ostatnia: Atrakcja }

export type RozmowaLawki = 'protest' | 'spokoj' | 'prowokacja';

export const DIAGNOZY = ['koncowka', 'srodek', 'skutecznosc', 'obrona', 'dyscyplina', 'pech'] as const;
export type Diagnoza = (typeof DIAGNOZY)[number];

export const OKAZJE_KONFERENCJI = ['europa', 'derby', 'nemezis', 'puchar', 'szczyt', 'utrzymanie', 'inauguracja'] as const;
export type OkazjaKonferencji = (typeof OKAZJE_KONFERENCJI)[number];
export const TONY_KONFERENCJI = ['obietnica', 'skromnie', 'zaczepka', 'zart'] as const;
export type TonKonferencji = (typeof TONY_KONFERENCJI)[number];

export interface StanGry {
  /** Konferencja prasowa przed ważnym meczem. Odpowiedzi czekają na wynik. */
  konferencja: { mecz: number; okazja: OkazjaKonferencji; pytania: string[]; odpowiedzi: number[] } | null;
  /** Kiedy prasa była ostatnio (tydzień bezwzględny) i o co już pytała. */
  prasa: { tydzien: number; pytania: string[] };
  /** Zawodnik, który prosi o wolne w tygodniu meczu, i ostatnie powody. */
  prosba: { zawodnik: number; powod: PowodProsby } | null;
  prosbyByly: PowodProsby[];
  transport: Transport;
  asystent: PracaAsystenta;
  prezes: Prezes;
  /** Letnie wybory w klubie. Trener może kogoś poprzeć albo milczeć. */
  wybory: Wybory | null;
  /** Rozmowy o zawodnikach w tym sezonie. */
  stoly: Record<number, Stol>;
  rezerwy: Rezerwy;
  organizacja: Organizacja;
  /** Diagnoza ostatniej porażki. Działa w następnym meczu. */
  analiza: { wybor: Diagnoza; trafnosc: 0 | 1 | 2 } | null;
  /** Szatniane zakupy według numeru klubu. */
  gadzety: Record<number, PosiadanyGadzet[]>;
  /** Bezwzględny tydzień ostatniego zakupu do szatni. */
  ostatniGadzet: number;
  wies: Wies;
  hala: TurniejHali | null;
  pucharyHali: { rok: number; klub: string }[];
  europa: Europa | null;
  pucharyEuropy: { rok: number; klub: string; typ: TypEuropy }[];
  /** Renoma trenera, 0-100. Od niej zależą telefony z innych klubów. */
  renoma: number;
  /** Propozycja pracy ważna do końca tygodnia. `mnoznik` dotyczy pensji trenera. */
  ofertaPracy: { klub: number; mnoznik: number; rozmowa?: RozmowaOPracy } | null;
  /** Jak dobrze trener mówi w językach krajów, w których pracował, 0-100. */
  jezyki: Partial<Record<Kraj, number>>;
  /** Czy trener płaci za lekcje języka z własnego portfela. */
  lekcje: boolean;
  /** Mistrzowie lig zagranicznych z sezonów, które rozegrał tam gracz. */
  mistrzowieZagranicy: { rok: number; kraj: Kraj; klub: string }[];
  /** Skład najwyższych lig zagranicznych w chwili, gdy gracz stamtąd wyjechał. Od tego roku liczy się dalsze losy ligi w tle. */
  skladyLig: { kraj: Kraj; rok: number; gora: number[] }[];
  /** Wbite pieczątki w paszporcie trenera. */
  pieczatki: { kraj: Kraj; za: Pieczatka; rok: number }[];
  /** Dawni zawodnicy naszych klubów, od najbardziej zasłużonych. */
  dawni: Dawny[];
  pozegnanie: Pozegnanie | null;
  skrot: SkrotTygodnia | null;
  /** Kluby, które gracz prowadził wcześniej. */
  dawneKluby: number[];
  /** Kto ma z nami rachunki do wyrównania. */
  odwet: Record<number, { zlosc: number; za: PowodOdwetu }>;
  scenariusz: { typ: Scenariusz; stan: 'trwa' | 'udany' | 'nieudany' } | null;
  trudnosc: Trudnosc;
  /** Prywatne pieniądze trenera, oddzielne od kasy klubu. */
  portfel: { gotowka: number; mnoznik: number; zakupy: Zakup[]; grill: number; prosbaRok: number };
  /** Zaufanie zarządu, 0-100. */
  zaufanie: number;
  umowa: Umowa | null;
  sztab: { rola: Rola; nazwa: string }[];
  /** Wyćwiczenie stałych fragmentów, 0-100. */
  stale: number;
  kibice: { nastroj: number; ulubieniec: number };
  /** Pytanie dziennikarza po ostatnim meczu. Bez odpowiedzi przepada. */
  gazeta: string | null;
  /** Kluby, których trenera już rozpoznaliśmy. */
  znaniTrenerzy: number[];
  /** Ustawienia suwaków z ostatniego meczu. Kameleon się na nie przygotowuje. */
  ostatniaTaktyka: string;
  /** Nasze ostatnie mecze oczami trenerów rywali. */
  pamiecRywali: { ustawienie: string; zadania?: Partial<Record<TypZadania, number>> }[];
  /** Plan na najbliższy mecz. */
  odprawa: TypOdprawy | null;
  /** Kto nosi opaskę; 0, gdy nikt. */
  kapitan: number;
  /** Trwająca historia zawodnika. `kiedy` to bezwzględny tydzień następnego rozdziału. */
  watek: { id: string; zawodnik?: number; zawodnik2?: number; kiedy: number } | null;
  wyprawa: { region: Region; zostalo: number } | null;
  /** Powracający rywal. Pojawia się w pierwszym tygodniu gry. */
  nemezis: Nemezis | null;
  /** Ostatni obóz przygotowawczy. */
  oboz: Oboz | null;
  umowaSponsora: UmowaSponsora | null;
  ofertySponsorow: UmowaSponsora[];
  /** Nadchodzący turniej reprezentacji: kupon szatni i nasz zawodnik w kadrze (0, gdy nikt). */
  turniej: { rok: number; typy: [number, number, number] | null; kadrowicz: number; szatnia: ZakladSzatni } | null;
  turnieje: { rok: number; trafione: number | null; kadrowicz: string | null }[];
  osiagniecia: { id: string; rok: number }[];
  kronika: Kronika;
  /** Ślady po łapówkach i liczba zgłoszonych prób przekupstwa. Idą za trenerem do nowego klubu. */
  afera: { slady: number; zgloszenia: number };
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
  puchar: Puchar | null;
  /** Zdobyte puchary gminne. */
  puchary: { rok: number; klub: string; kraj?: Kraj }[];
  derby: Derby;
  relacje: Relacja[];
  /** Czy trener wykorzystał już rozmowę w cztery oczy w tym tygodniu. */
  poRozmowie: boolean;
  /** Tony dwóch ostatnich rozmów w przerwie. */
  tony: Ton[];
  /** Juniorzy czekający na miejsce w kadrze. */
  akademia: Zawodnik[];
  /** Juniorzy pod szczególną opieką trenera. */
  podOpieka: number[];
  trener: { punkty: number; umiejetnosci: Umiejetnosc[] };
  samouczek: number;
  /** Czy gracz widzi od razu wszystkie ekrany. Bez tego odsłaniają się przez pierwszy sezon. */
  odsloniete: boolean;
}

/** Pytania z kuponu, na które odpowiedź zna tylko szatnia: typerzy, najlepszy z nich i wynik trzeciego pytania. */
export interface ZakladSzatni { typerzy: string[]; najlepszy: number; trzecie: number }

/* ---------- Mecz ---------- */

export type StrefaCzynnika = 'sila' | 'taktyka' | 'zmeczenie' | 'oslabienie' | 'boisko' | 'skutecznosc' | 'bramkarz';

export type TypZdarzeniaMeczu =
  | 'poczatek' | 'przerwa' | 'koniec' | 'gol' | 'obrona' | 'pudlo' | 'blok' | 'faul'
  | 'zolta' | 'czerwona' | 'kontuzja' | 'zmiana' | 'karny' | 'rozny' | 'wolny' | 'taktyka' | 'walkower'
  | 'okrzyk' | 'rozmowa' | 'lawka' | 'moment' | 'seria' | 'karnyGol' | 'karnyPudlo' | 'akcja' | 'spalony'
  /** Powtórka wideo: gol, którego nie ma, i ręka w polu karnym. */
  | 'cofniety' | 'reka';

/** Zagranie wybrane przez gracza w kluczowej sytuacji: trzy ostatnie dotyczą obrony. */
export type TypRuchu = 'strzal' | 'podanie' | 'drybling' | 'dosrodkowanie' | 'wslizg' | 'krycie' | 'bramkarz';
export type Uderzenie = 'plasko' | 'gora' | 'rotacja';
export interface RuchAkcji {
  typ: TypRuchu;
  /** Kąt w radianach: zero to na wprost bramki rywala (w obronie: od własnej bramki), dodatni w prawo. */
  kat: number;
  /** Od 0 do 1. */
  moc: number;
  uderzenie?: Uderzenie;
}
export type RodzajAkcji = 'sam' | 'przewaga' | 'szesnastka' | 'skrzydlo';
/** Cechy w danej chwili, po zmęczeniu i formie, liczone od poziomu ligi. */
export type CechyAkcji = Pick<Cechy, 'strzal' | 'technika' | 'podania' | 'szybkosc' | 'obrona' | 'bramkarstwo'>;
export interface OsobaAkcji { id: number; u: number; v: number; c: CechyAkcji }
/** Kto gdzie stoi, w metrach od środka boiska w stronę atakowanej bramki (u) i w prawo (v). */
export interface Uklad {
  kto: OsobaAkcji;
  bieg: [u: number, v: number];
  koledzy: OsobaAkcji[];
  obroncy: OsobaAkcji[];
  bramkarz: OsobaAkcji | null;
  /** Piłka spada z dośrodkowania: zostaje strzał głową. */
  zPowietrza: boolean;
}
export interface Akcja {
  /** Czy drużyna gracza atakuje, czy broni. */
  strona: 'atak' | 'obrona';
  rodzaj: RodzajAkcji;
  /** Szansa gola wyliczona przez silnik, gdy gracz nic nie wybierze. */
  p: number;
  seed: number;
  uklad: Uklad;
  /** Kto jest na boisku po zmianach z tej fazy. */
  boisko?: [number[], number[]];
}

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
  /** Który okrzyk albo ton rozmowy. */
  co?: Okrzyk | Ton;
  /** Rozmowa trenera z sędzią albo z ławką rywala i kartka, jeśli przesadził. */
  lawka?: { co: RozmowaLawki; udana: boolean; kartka?: 'zolta' | 'czerwona' };
  /** Stan serii rzutów karnych. */
  karne?: [number, number];
  /** Rozstrzygnięta kluczowa chwila: wybór trenera i czy się opłacił. */
  moment?: { typ: TypMomentu; wybor: number; udany?: boolean };
  /** Pudło, które obiło bramkę. */
  slupek?: 'slupek' | 'poprzeczka';
  /** Strony wybrane przy karnym albo wolnym. */
  rzut?: { miejsce: MiejsceRzutu; bramkarz: MiejsceRzutu; sposob: SposobRzutu };
  /** Akcja z wyborem gracza skończyła się bez strzału: które zagranie ją zamknęło. */
  akcja?: TypRuchu;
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
  /** Brakuje w raportach sprzed wprowadzenia spalonych. */
  spalone?: number;
}

export interface ZawodnikMeczu {
  id: number;
  /** Mnożnik cech, gdy ktoś chodzi za nim krok w krok. */
  kryty?: number;
  wyuczone?: TypZadania[];
  wiek: number;
  pozycja: Pozycja;
  poboczne: Pozycja[];
  cechy: Cechy;
  kondycja: number;
  /** Łączny mnożnik morale, formy i rozmowy w przerwie. */
  mnoznik: number;
  morale: number;
  charakter: Charakter;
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
  /** Pary indeksów w `zawodnicy` i wpływ na obu, gdy grają razem. */
  relacje: [number, number, number][];
  okrzyk: { typ: Okrzyk; do: number } | null;
  okrzykow: number;
  /** Od której sekundy wolno krzyknąć znowu. */
  okrzykOd: number;
  uzyteOkrzyki: Okrzyk[];
  /** Skutek rozmowy przy ławce: mnożnik fauli i kartek oraz siła wliczona na ten czas w `bonus`. */
  gwizdki?: { x: number; sila: number; do: number };
  /** Tony wcześniejszych meczów: ten sam ton trzeci raz z rzędu słabnie. */
  tony: Ton[];
  rozmowa: { ton: Ton; wGore: number; wDol: number } | null;
  umiejetnosci: Umiejetnosc[];
  /** Jaka część dobrych słów trenera dociera do drużyny. Brak oznacza wszystko. */
  zrozumienie?: number;
  /** Charakter trenera rywala. Drużyna gracza widzi go jako przeciwnika. */
  trener?: TypTrenera;
  /** Po drugiej stronie: trener, nasze ostatnie suwaki, zapamiętane ustawienia i pilność rywala. */
  przeciw?: { trener: TypTrenera; ostatnia: string; pamiec?: string[]; pilnosc?: number };
  odprawa?: { typ: TypOdprawy; trafiona: boolean };
  /** Stan boiska, tylko w meczach gracza. */
  murawa?: StanMurawy;
  /** Ile twardej gry przepuszcza dzisiejszy sędzia. */
  pozwala?: number;
  /** Kogo ma kryć plaster, jeśli trener już rozpracował przeciwnika. */
  cel?: number;
  /** Wyćwiczenie stałych fragmentów, 0-1. */
  stale?: number;
  trenerBramkarzy?: boolean;
  staty: StatyDruzyny;
  /** Wkład czynników w oczekiwane gole bilansu tej drużyny. */
  wklad: Record<StrefaCzynnika, number>;
  /** Średnia kondycja pomocy w 70. minucie. */
  pomoc70: number;
}

export type TypFazy = 'gra' | 'karny' | 'rozny' | 'wolny';

export const TYPY_MOMENTOW = ['lider', 'skurcze', 'kartka', 'sedzia', 'prowadzimy', 'przegrywamy', 'karny', 'bramkarz'] as const;
export type TypMomentu = (typeof TYPY_MOMENTOW)[number];
/** Chwila, w której gra staje i pyta trenera o decyzję. */
export interface Moment {
  typ: TypMomentu;
  zawodnik?: number;
}

/** Lewo, środek albo prawo, patrząc od strzelca. */
export type MiejsceRzutu = 0 | 1 | 2;
/** Pewnie, mocno albo podcinka. */
export type SposobRzutu = 0 | 1 | 2;

export interface OpisFazy {
  /** Bramkarz atakujących pobiegł w pole karne rywala. */
  bramkarzWPolu?: boolean;
  /** Broniący nie zdążyli wrócić: bramka stoi pusta. */
  pustaBramka?: boolean;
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
  /** Rożny i wolny: kto podchodzi do piłki i jak ją rozgrywa. */
  wykonawca?: number;
  wariant?: WariantRoznego | WariantWolnego;
  faulujacy?: number;
  faulowany?: number;
  /** Kto był na boisku w tej fazie: indeksy w `zawodnicy` dla miejsc formacji. */
  boisko: [number[], number[]];
  /** Czy drużyny grają już drugą połowę, po zmianie stron. */
  drugaPolowa: boolean;
  /** Karny albo wolny z wyborem gracza: gdzie poszła piłka i gdzie rzucił się bramkarz, patrząc od strzelca. */
  rzut?: { miejsce: MiejsceRzutu; bramkarz: MiejsceRzutu; sposob: SposobRzutu };
  /** Niecelny strzał, który odbił się od bramki. */
  slupek?: 'slupek' | 'poprzeczka';
  /** Piłka wpadła, ale powtórka wideo cofnęła gola. */
  cofniety?: boolean;
  /** Strzał w serii rzutów karnych po meczu pucharowym. */
  seria?: boolean;
  /** Akcja rozegrana według wyborów gracza. */
  akcja?: { akcja: Akcja; ruchy: RuchAkcji[] };
}

/** Przewaga w odcinkach po pięć minut (dodatnia: gospodarze) i wszystkie strzały. */
export interface PrzebiegMeczu {
  przewaga: number[];
  strzaly: { minuta: number; druzyna: 0 | 1; zawodnik: number; xg: number; wynik: 'gol' | 'obrona' | 'pudlo' | 'blok'; karny?: boolean }[];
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
  warunki?: WarunkiMeczu;
  zasady?: ZasadyMeczu;
  /** Mecz pucharowy: po remisie decydują rzuty karne. */
  puchar: boolean;
  seria: { pierwsza: 0 | 1; strzaly: [number, number]; gole: [number, number] } | null;
  /** Kluczowe chwile drużyny gracza. Mają własne losy. */
  momenty?: { strona: 0 | 1; rng: Rng; plan: number[]; byly: TypMomentu[]; morale: [zawodnik: number, ile: number][]; mlody?: { id: number; stary: number }; szturm?: boolean };
  /** Czeka na decyzję przed następną fazą. Bez niej rozstrzyga ostrożny asystent. */
  moment: Moment | null;
  /** Rozmowy trenera gracza z sędzią i ławką rywala. Mają własne losy. */
  lawka?: { strona: 0 | 1; rng: Rng; zostalo: number; od: number; uwagi: number; wyrzucony: boolean };
  /** Karne i wolne drużyny gracza. Mają własne losy, a `kod` to wybór na bieżącą fazę. */
  rzuty?: { strona: 0 | 1; rng: Rng; kod: number };
  /** Akcje z wyborem na boisku: ile już było, od której sekundy może być następna i wybory na bieżącą fazę. */
  akcje?: { strona: 0 | 1; seed: number; atak: number; obrona: number; od: number; ruchy: RuchAkcji[] | null; podglad?: Akcja | true };
  /** Dane do wykresów po meczu. Niczego nie rozstrzygają. */
  przebieg: PrzebiegMeczu;
  /** Drużyna, której bramka stoi pusta w następnej fazie. */
  pustaBramka?: 0 | 1;
}

/** Decyzja gracza w meczu: działa od początku podanej fazy. */
export interface DecyzjaMeczu {
  faza: number;
  zmiana?: { schodzi: number; wchodzi: number };
  okrzyk?: Okrzyk;
  lawka?: RozmowaLawki;
  /** Numer wyboru w kluczowej chwili, która czeka na tę fazę. */
  moment?: number;
  /** Karny albo wolny w tej fazie: miejsce i sposób strzału albo strona bramkarza. */
  rzut?: number;
  /** Zagrania w kluczowej akcji tej fazy. Pusta lista zostawia ją zawodnikom. */
  akcja?: RuchAkcji[];
  /** Działa tylko w fazie, która zaczyna drugą połowę. */
  rozmowa?: Ton;
  taktyka?: Partial<Pick<Taktyka, 'formacja' | 'pressing' | 'tempo' | 'nastawienie' | 'ostrosc' | 'linia' | 'autoZmiany'>>;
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
  puchar?: boolean;
  europa?: boolean;
  karne?: [number, number];
  widzow: number;
  staty: [StatyDruzyny, StatyDruzyny];
  oceny: { druzyna: 0 | 1; zawodnik: number; nazwa: string; pozycja: Pozycja; ocena: number; gole: number; asysty: number; minuty: number }[];
  gole: { minuta: number; druzyna: 0 | 1; nazwa: string }[];
  przyczyny: PrzyczynaWyniku[];
  odprawa?: { typ: TypOdprawy; trafiona: boolean };
  /** Co gazeta wyciągnęła z konferencji sprzed meczu. */
  konferencja?: { naglowek: string; ton: TonKonferencji; skutki?: { kibice?: number; zaufanie?: number; morale?: number } };
  warunki?: WarunkiMeczu;
  finanse: { opis: string; kwota: number }[];
  przebieg?: PrzebiegMeczu;
}

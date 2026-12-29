/** Turnieje reprezentacji. Wyniki do 2026 roku są prawdziwe, późniejsze losuje gra. */
export type Dokad = 0 | 1 | 2 | 3 | 4;
export interface Turniej {
  rok: number;
  typ: 'MS' | 'ME';
  /** Mistrz i pokonany w finale. */
  final: readonly [string, string];
  wynik: string;
  /** Gole w finale bez rzutów karnych. */
  gole: number;
  polfinal: readonly [string, string];
  /** Jak daleko zaszła Polska: 0 bez awansu, 1 grupa, 2 jedna ósma, 3 ćwierćfinał, 4 półfinał albo dalej. */
  polska: Dokad;
}

export const NAZWA_TURNIEJU = { MS: 'Mistrzostwa świata', ME: 'Mistrzostwa Europy' } as const;
export const DOKAD: readonly string[] = ['Bez awansu', 'Odpadnie w grupie', '1/8 finału', 'Ćwierćfinał', 'Półfinał albo dalej'];
export const GOLE_W_FINALE = ['Najwyżej jeden', 'Dwa albo trzy', 'Cztery i więcej'] as const;

export const TURNIEJE: readonly Turniej[] = [
  { rok: 2000, typ: 'ME', final: ['Francja', 'Włochy'], wynik: '2:1 po złotym golu', gole: 3, polfinal: ['Holandia', 'Portugalia'], polska: 0 },
  { rok: 2002, typ: 'MS', final: ['Brazylia', 'Niemcy'], wynik: '2:0', gole: 2, polfinal: ['Turcja', 'Korea Południowa'], polska: 1 },
  { rok: 2004, typ: 'ME', final: ['Grecja', 'Portugalia'], wynik: '1:0', gole: 1, polfinal: ['Holandia', 'Czechy'], polska: 0 },
  { rok: 2006, typ: 'MS', final: ['Włochy', 'Francja'], wynik: '1:1, w karnych 5:3', gole: 2, polfinal: ['Niemcy', 'Portugalia'], polska: 1 },
  { rok: 2008, typ: 'ME', final: ['Hiszpania', 'Niemcy'], wynik: '1:0', gole: 1, polfinal: ['Rosja', 'Turcja'], polska: 1 },
  { rok: 2010, typ: 'MS', final: ['Hiszpania', 'Holandia'], wynik: '1:0 po dogrywce', gole: 1, polfinal: ['Niemcy', 'Urugwaj'], polska: 0 },
  { rok: 2012, typ: 'ME', final: ['Hiszpania', 'Włochy'], wynik: '4:0', gole: 4, polfinal: ['Niemcy', 'Portugalia'], polska: 1 },
  { rok: 2014, typ: 'MS', final: ['Niemcy', 'Argentyna'], wynik: '1:0 po dogrywce', gole: 1, polfinal: ['Brazylia', 'Holandia'], polska: 0 },
  { rok: 2016, typ: 'ME', final: ['Portugalia', 'Francja'], wynik: '1:0 po dogrywce', gole: 1, polfinal: ['Niemcy', 'Walia'], polska: 3 },
  { rok: 2018, typ: 'MS', final: ['Francja', 'Chorwacja'], wynik: '4:2', gole: 6, polfinal: ['Belgia', 'Anglia'], polska: 1 },
  { rok: 2021, typ: 'ME', final: ['Włochy', 'Anglia'], wynik: '1:1, w karnych 3:2', gole: 2, polfinal: ['Hiszpania', 'Dania'], polska: 1 },
  { rok: 2022, typ: 'MS', final: ['Argentyna', 'Francja'], wynik: '3:3, w karnych 4:2', gole: 6, polfinal: ['Chorwacja', 'Maroko'], polska: 2 },
  { rok: 2024, typ: 'ME', final: ['Hiszpania', 'Anglia'], wynik: '2:1', gole: 3, polfinal: ['Holandia', 'Francja'], polska: 1 },
  { rok: 2026, typ: 'MS', final: ['Hiszpania', 'Argentyna'], wynik: '1:0 po dogrywce', gole: 1, polfinal: ['Francja', 'Anglia'], polska: 0 },
];

export const EUROPA_TURNIEJU = ['Hiszpania', 'Francja', 'Anglia', 'Niemcy', 'Portugalia', 'Holandia', 'Włochy', 'Belgia', 'Chorwacja', 'Dania', 'Szwajcaria', 'Austria'] as const;
export const SWIAT_TURNIEJU = ['Argentyna', 'Brazylia', 'Urugwaj', 'Kolumbia', 'Maroko', 'Japonia', 'Meksyk', 'Senegal'] as const;

/** Komentarz szatni do kuponu, według liczby trafień. */
export const PO_KUPONIE = [
  'Ani jednego trafienia. Kierownik oprawi ten kupon w ramkę.', 'Jedno trafienie. Pies sołtysa miał dwa.',
  'Dwa trafienia! Szatnia patrzy na Ciebie z uznaniem.', 'Komplet! Szatnia pyta o numery na sobotnie losowanie.',
] as const;

/** Zapowiedzi na początku sezonu, w którym zmienia się gra. */
export const NOWOSCI: readonly { rok: number; tekst: string }[] = [
  { rok: 2010, tekst: 'Komputer w klubie umie już rozebrać mecz na części. Trafna diagnoza po porażce daje więcej, a chybiona bardziej szkodzi.' },
  { rok: 2014, tekst: 'Sędziowie dostali piankę w sprayu. Mur stoi od teraz tam, gdzie powinien, więc rzuty wolne są groźniejsze.' },
  { rok: 2017, tekst: 'W Ekstraklasie i w pucharach zagranicznych działają powtórki wideo. Sędzia może cofnąć gola albo dopatrzyć się ręki w polu karnym.' },
  { rok: 2020, tekst: 'Od tego sezonu w meczu wolno zrobić pięć zmian zamiast trzech. Długa ławka wreszcie na coś się przyda.' },
];

/** Reklamy przy boisku, osobno na każdą epokę. Firmy są zmyślone. */
export const REKLAMY: readonly (readonly string[])[] = [
  ['WYPOŻYCZALNIA KASET ZENEK', 'ANTENY SATELITARNE', 'PAGERY NA RATY', 'ORANŻADA W WORECZKU', 'KASETY, BATERIE, ZAPAŁKI', 'TARTAK DĘBOWY LAS'],
  ['DZWONKI NA TELEFON', 'KAFEJKA INTERNETOWA U ZOSI', 'KREDYT BEZ BIKU', 'PŁYTY I DYSKIETKI', 'GABINET SOLARIUM', 'OKNA PLASTIKOWE'],
  ['SKUP ZŁOTA', 'SMARTFONY U STASIA', 'FOTOWOLTAIKA GMINNA', 'BURGER Z PRZYCZEPY', 'SIŁOWNIA ŻELAZNA', 'E-PAPIEROS I E-HERBATA'],
  ['KURIER POD PŁOT', 'SUSHI U SOŁTYSA', 'HULAJNOGI NA MINUTY', 'POMPY CIEPŁA', 'PALETKI PROTEINOWE', 'KAWA NA WYNOS'],
];

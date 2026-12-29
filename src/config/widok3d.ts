/** Wygląd sceny 3D. Nic tutaj nie wpływa na wynik meczu. */
export const WIDOK = {
  /** Zawodnicy są więksi niż naprawdę, żeby było ich widać z kamery telewizyjnej. */
  skalaLudzi: 1.6,
  /** Promień piłki, też trochę powiększonej, i obwódka zawodników. */
  pilka: 0.36, obwodka: 0.026,
  /** Liniowi: metry za linią boczną i na sekundę. */
  liniowy: { bok: 1.5, bieg: 9 },
  /** Najwięcej kibiców rysowanych na scenie; frekwencja powyżej tylko zagęszcza trybuny. */
  kibicow: 2400,
  /** Kąty powtórek: z boku pola karnego, zza bramki i z wysoka. */
  ujec: 3,
  kamera: {
    /** W polu karnym obiektyw się zwęża i kamera idzie za piłką. `pole`: od której i do której odległości od środka. */
    tv: { y: 33, z: 62, kat: 28, sledzenie: 0.68, blisko: 18, pole: [24, 40], poleKat: 20 },
    /** Drgnięcie po golu i po strzale w słupek, w metrach, i jak szybko mija. */
    wstrzas: { gol: 0.5, slupek: 0.8, mija: 3.2 },
    taktyka: { y: 98, z: 4, kat: 45 },
    powtorka: { odleglosc: 15, y: 5.5, kat: 42 },
    zblizenie: { y: 11, z: 27, kat: 24 },
    /** Przelot nad okolicą przed meczem za granicą: ile sekund i skąd. */
    okolica: { czas: 3.2, x: -34, y: 27, z: 52, kat: 40, przejazd: 5 },
    /** Gdy trener jeszcze wybiera, kamera stoi dalej, żeby panel na dole nie zasłonił strzelca. */
    wybor: { zaPilka: 11.5, y: 6, kat: 36, wDol: 1.5 },
    /** Za strzelcem karnego: odległość za piłką i lekkie przesunięcie w bok, żeby nie zasłaniał bramki. */
    /** Kluczowa akcja: zza pleców zawodnika z piłką albo zza naszej bramki. `wDol` robi miejsce na panel wyboru, a `odcina` usuwa z kadru trybunę stojącą tuż przed kamerą. */
    akcja: { atak: { za: 17, y: 12, kat: 50, wDol: 3.6 }, obrona: { za: 8, y: 12.5, kat: 46, wDol: 3.6, odcina: 9.5 } },
    karny: { zaPilka: 9, obok: 2.6, y: 4.4, kat: 40 },
  },
  cien: 2048,
  deszcz: 1400,
  snieg: 1200,
};

/** Barwy otoczenia zależnie od miesiąca. */
export const PORY = {
  lato: { trawa: '#5f8f3c', pole: ['#c9a94e', '#8fa64a', '#b98f45', '#6f8f3e'], drzewa: ['#3f7a35', '#4d8a3b', '#376b30'] },
  jesien: { trawa: '#6d8440', pole: ['#8a6a42', '#a08a52', '#7a5c3a', '#75803f'], drzewa: ['#b5702a', '#c9962f', '#94512a'] },
  zima: { trawa: '#7d8464', pole: ['#8c7a60', '#9a927e', '#7d6c55', '#868a70'], drzewa: ['#6b5a48', '#5d6a4a', '#75634f'] },
  wiosna: { trawa: '#69a045', pole: ['#8fb04f', '#d9c84a', '#7ba046', '#9a7a4c'], drzewa: ['#7fae4b', '#e3b9c4', '#6a9c42'] },
} as const;

export const NIEBO = {
  slonce: { gora: '#5fa8e0', dol: '#dcecee', slonce: 3.15, tlo: 1.4, mgla: 420 },
  chmury: { gora: '#a9b9c4', dol: '#d5dcdc', slonce: 1.5, tlo: 1.9, mgla: 340 },
  deszcz: { gora: '#7f8c96', dol: '#aab4b6', slonce: 0.9, tlo: 1.7, mgla: 230 },
  mgla: { gora: '#c4cbcb', dol: '#ccd2d0', slonce: 0.8, tlo: 1.9, mgla: 130 },
  snieg: { gora: '#b9c4cd', dol: '#dfe5e8', slonce: 1.2, tlo: 2.1, mgla: 230 },
  zachod: { gora: '#5a76b4', dol: '#f3bd8c', slonce: 3.1, tlo: 1.45, mgla: 420 },
  wieczor: { gora: '#0c1330', dol: '#36406a', slonce: 1.75, tlo: 0.55, mgla: 215 },
} as const;

/** Barwa i położenie słońca. O zachodzie stoi nisko, więc cienie są kilka razy dłuższe. */
export const SLONCE = {
  dzien: { barwa: '#ffe6ba', poz: [-60, 72, 46] },
  zachod: { barwa: '#ffb16b', poz: [-96, 34, 34] },
  wieczor: { barwa: '#eef3ff', poz: [-40, 90, 45] },
} as const;
export type Swiatlo = keyof typeof SLONCE;

/** Ozdoby sceny. Liczby trzymają obraz w granicach płynności na zintegrowanej karcie. */
export const EFEKTY = {
  sladow: 160,
  czastek: 640,
  /** Smuga za mocno kopniętą piłką: od jakiej prędkości i ile punktów wstecz. */
  smugaOd: 23, smuga: 12,
  /** Grudki spod butów i ślady stóp, które widać naraz. */
  grudek: 160, stop: 420,
  chmur: 9,
  klebowMgly: 34,
  /** Co ile sekund każdy wypuszcza parę z ust. */
  oddech: 2.6,
  /** Jedna flaga na tylu widzów i najwięcej na całym stadionie. */
  flagaNa: 28, flag: 16,
  race: 5, dymu: 16,
} as const;

/** Kury i pies przy wiejskim boisku. Pies biega `zaLinia` metrów za linią boczną. */
export const ZWIERZETA = { kur: 6, pies: 8.5, zaLinia: 2.6 } as const;

/** Jak bardzo stroje brudzą się do końca meczu i ile dokłada każdy upadek, zależnie od murawy. */
export const BRUD = { stopni: 5, upadek: 0.16, mecz: { sucha: 0.18, mokra: 0.5, bloto: 0.85, snieg: 0.15 }, barwa: '#5a4227' } as const;

/** Ciała ludzi na boisku: tylko obraz, silnik meczu nic o nich nie wie. Odległości w metrach, czas w sekundach meczu. */
export const CIALA = {
  krok: 1 / 60,
  /** Najmniejsza odległość między środkami dwóch osób. */
  odstep: 1.05,
  /** Jak szybko odepchnięty wraca na swoje miejsce: część odległości na sekundę i górna granica. */
  powrot: 3,
  /** Zawodnik z piłką dogania ją szybciej. */
  powrotPrzyPilce: 8,
  najPowrot: 6,
  najPredkosc: 16,
  /** Podatność na pchnięcie. Zawodnik z piłką prawie się nie przesuwa, żeby piłka została przy nodze. */
  podatnosc: { zwykly: 1, bramkarz: 0.15, wslizg: 0.1, przyPilce: 0.04, lezacy: 0 },
  /** Od jakiej prędkości zderzenia zawodnik się chwieje i jak długo. */
  zderzenie: 5,
  chwianie: 0.45,
} as const;

export const RAGDOLL = {
  krok: 1 / 120,
  iteracje: 10,
  /** Ludzie są powiększeni, więc grawitacja też, inaczej spadaliby jak w zwolnionym filmie. */
  grawitacja: 9.81 * WIDOK.skalaLudzi,
  tarcie: 0.86,
  tlumienie: 0.998,
  /** Ile prędkości biegu zostaje po podcięciu. */
  rozped: 0.6,
  /** Pchnięcie przy faulu, metry na sekundę: podcięte nogi i tułów, który zostaje z tyłu. */
  nogi: 5.5,
  wGore: 2,
  tulow: 1.2,
  lezy: 1.45,
  wstaje: 0.6,
} as const;

/** Scena hali: parkiet w metrach, czas zagrania w sekundach przy zwykłym tempie. */
export const HALA_3D = {
  dl: 34, szer: 18, bramka: 3.4, wysBramki: 2.4, banda: 1.1,
  /** Najszybszy bieg w m/s czasu pokazu. */
  bieg: 9,
  czas: { poczatek: 1.2, podanie: 0.36, strata: 0.42, gol: 2.2, obrona: 0.95, banda: 0.75, zmiana: 0.12, przerwa: 1.6, karny: 1.9, koniec: 1.8 },
  kamera: { x: 0.45, waski: 0.85, y: 15, z: 22, kat: 38 },
  kibicow: 260,
} as const;

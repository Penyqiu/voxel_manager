import type { Akcja, RodzajAkcji, TypRuchu, Uderzenie } from '../sim/model/typy.ts';

/** {z} ma piłkę. */
export const TYTUL_AKCJI: Record<Akcja['strona'], Record<RodzajAkcji, string>> = {
  atak: { sam: '{z} wychodzi sam na sam!', przewaga: '{z} rusza z przewagą!', szesnastka: '{z} przy polu karnym!', skrzydlo: '{z} urywa się skrzydłem!' },
  obrona: { sam: '{z} ucieka naszym!', przewaga: '{z} pędzi z kolegą na naszą bramkę!', szesnastka: '{z} szykuje się do strzału!', skrzydlo: '{z} wpada ze skrzydła!' },
};

export const OPIS_RUCHU: Record<TypRuchu, { nazwa: string; opis: string; zrob: string }> = {
  strzal: { nazwa: 'Strzał', opis: 'Wskaż miejsce w bramce. Mocny strzał trudniej obronić, ale łatwiej spudłować.', zrob: 'Strzelaj' },
  podanie: { nazwa: 'Podanie', opis: 'Zagraj trochę przed kolegę i omiń obrońców. Potem decydujesz za niego.', zrob: 'Podaj' },
  drybling: { nazwa: 'Drybling', opis: 'Wybierz, dokąd biec z piłką. Obok obrońcy jest wąsko.', zrob: 'Biegnij' },
  dosrodkowanie: { nazwa: 'Dośrodkowanie', opis: 'Piłka leci górą nad obrońcami, a kolega kończy głową.', zrob: 'Wrzuć' },
  wslizg: { nazwa: 'Wślizg', opis: 'Celuj tam, gdzie piłka zaraz będzie. Spóźniony wślizg to faul.', zrob: 'Wejdź' },
  krycie: { nazwa: 'Krycie', opis: 'Ustaw obrońcę na drodze strzału albo podania. Bez ryzyka faulu.', zrob: 'Zasłoń' },
  bramkarz: { nazwa: 'Bramkarz', opis: 'Wyjście skraca kąt. Zbyt daleko grozi lobem.', zrob: 'Wychodź' },
};
export const OPIS_UDERZENIA: Record<Uderzenie, { nazwa: string; opis: string }> = {
  plasko: { nazwa: 'Dołem', opis: 'Najcelniej, ale obrońca może zablokować.' },
  gora: { nazwa: 'Górą', opis: 'Nad nogami i nad wysuniętym bramkarzem. Czasem nad bramką.' },
  rotacja: { nazwa: 'Podkręcona', opis: 'Omija obrońcę łukiem. Dobra dla technika.' },
};

/** Akcja zakończona bez strzału. {z} to ktoś od gracza, {z2} rywal. */
export const KOMENTARZ_AKCJI: Record<Exclude<TypRuchu, 'strzal' | 'krycie'>, readonly string[]> = {
  podanie: ['{z} podaje, a {z2} czytał to od tygodnia. Strata.', 'Podanie zamiast do kolegi trafia do rywala. {z} rozkłada ręce.'],
  drybling: ['{z} kiwa jednego, siebie i traci piłkę.', '{z2} wyłuskuje piłkę. {z} jeszcze przez chwilę biegnie bez niej.'],
  dosrodkowanie: ['{z} wrzuca, {z2} wybija. Pole karne oddycha.', 'Dośrodkowanie zdjęte z głowy przez obrońcę: {z2} był wyżej.'],
  wslizg: ['Czysty wślizg! {z} zabiera piłkę, trawa zostaje na spodenkach.', '{z} wchodzi w punkt. {z2} szuka piłki tam, gdzie była.'],
  bramkarz: ['{z} wychodzi z bramki i łapie piłkę pod nogami rywala!', 'Bramkarz był szybszy! {z} nakrywa piłkę jak gołębia.'],
};

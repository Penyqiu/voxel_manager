/** Liczby balansu klubu: finanse, stadion, transfery, zarząd, świat AI. */

export const FINANSE = {
  saldoStartowe: 3000,
  /** Zakres ceny biletu względem stawki ligi. W B-klasie daje to 3-10 zł. */
  cenaMin: 0.6,
  cenaMax: 2,
  /** Frekwencja przy cenie r razy wyższej od stawki: a - b * r^c. */
  popyt: { a: 1.5, b: 0.5, c: 1.5, min: 0.1 },
  miejsce: { pierwsze: 1.35, ostatnie: 0.65 },
  reputacja: { od: 0.8, do: 1.2 },
  rywalCzolowy: 1.12,
  rywalZwykly: 0.95,
  pogoda: { slonce: 1.08, chmury: 1, mgla: 0.95, deszcz: 0.82, snieg: 0.75 },
  szum: 0.07,
  premiowanych: 14,
  prog: -3000,
  tygodniDoBankructwa: 4,
  pozyczka: 3000,
  /** Nagroda za miejsce na koniec sezonu, część przychodu ligi. */
  nagrody: [0.05, 0.03, 0.015],
  /** Sponsor zależy od miejsca w poprzednim sezonie. */
  sponsorPierwszy: 1.12,
  sponsorOstatni: 0.88,
  /** Roczny czynsz za wynajęty stadion, część przychodu ligi. */
  czynsz: 0.05,
  frekwencjaNaWynajetym: 0.92,
  /** Jak mocno klauzule w umowach dopasowują pensję po zmianie ligi: 1 = w pełni. */
  klauzula: 1,
};

export interface Rozbudowa {
  nazwa: string;
  koszt: number;
  tygodnie: number;
  frekwencja: number;
  opis: string;
}
/** Kolejność jest stała. Rozbudowa nr i jest wymagana od poziomu 8 - i. */
export const ROZBUDOWY: readonly Rozbudowa[] = [
  { nazwa: 'Ławki', koszt: 1_500, tygodnie: 1, frekwencja: 0.2, opis: 'Kibice wreszcie siedzą.' },
  { nazwa: 'Trybuna', koszt: 8_000, tygodnie: 6, frekwencja: 0.25, opis: 'Głośniejszy doping: przewaga gospodarza +1.' },
  { nazwa: 'Szatnia', koszt: 15_000, tygodnie: 4, frekwencja: 0.05, opis: 'Szybsza regeneracja i łatwiejsze rozmowy z nowymi zawodnikami.' },
  { nazwa: 'Oświetlenie', koszt: 40_000, tygodnie: 8, frekwencja: 0.15, opis: 'Mecze wieczorne.' },
  { nazwa: 'Krzesełka i druga trybuna', koszt: 150_000, tygodnie: 8, frekwencja: 0.15, opis: 'Trybuny po obu stronach boiska.' },
  { nazwa: 'Zadaszenie', koszt: 600_000, tygodnie: 10, frekwencja: 0.1, opis: 'Deszcz odstrasza o połowę mniej kibiców.' },
  { nazwa: 'Cztery trybuny', koszt: 2_500_000, tygodnie: 12, frekwencja: 0.2, opis: 'Pełny stadion: przewaga gospodarza +1.' },
];
export const TRYBUNA = 2;
export const SZATNIA = 3;
export const OSWIETLENIE = 4;
export const ZADASZENIE = 6;
export const CZTERY_TRYBUNY = 7;

export const TRANSFERY = {
  /** Wartość zawodnika jako część przychodu klubu, dla którego jest przeciętny. */
  wartosc: 0.044,
  udzialPotencjalu: 0.4,
  wplywLigi: 0.3,
  kontrakt: [0.55, 0.85, 1],
  amator: 0.8,
  wiek: [
    { do: 20, x: 1.15 }, { do: 27, x: 1.1 }, { do: 29, x: 0.95 }, { do: 31, x: 0.7 }, { do: 33, x: 0.42 }, { do: 60, x: 0.2 },
  ],
  lista: { min: 15, max: 25, wolnych: 6 },
  /** Klub sprzedaje za tę część wartości, losowo z przedziału. */
  chciwosc: [0.95, 1.3] as const,
  chciwoscKluczowy: 1.35,
  /** O ile siła zawodnika może przewyższać średnią naszej ligi, zanim uzna ją za zbyt słabą. */
  zaSlabaLiga: 6,
  podpis: 0.22,
  dodatekZaGwiazde: 0.03,
  obietnica: 0.85,
  szatnia: 0.95,
  /** Szerokość przedziału cech obcego zawodnika zależnie od wiedzy. */
  niepewnosc: [7, 4, 2],
  ofertyNaTydzien: 0.3,
  ofertyZaWystawionych: 0.65,
  ofertaKwota: [0.9, 1.4] as const,
  aiKupuje: 0.1,
  aiWydaje: 0.35,
  obietnicaMeczow: 8,
  obietnicaWystepow: 5,
  moraleZlamanaObietnica: -30,
};

export const SWIAT = {
  /** Coroczny dryf ambicji klubu AI: jaka część zostaje i ile losu dochodzi. */
  ambicjaPamiec: 0.7,
  ambicjaSzum: 1.9,
  ambicjaMax: 4.5,
  beniaminek: -4.4,
  spadkowicz: 2.4,
  /** Największa rezerwa klubu AI, część przychodu; resztę wydaje na rozwój. */
  rezerwa: 0.45,
  maksKadra: 22,
  wolnych: 60,
};

export const ZARZAD = {
  /** Cel zależnie od miejsca kadry w rankingu siły ligi. */
  cele: [
    { ranking: 1, miejsce: 2 }, { ranking: 3, miejsce: 4 }, { ranking: 6, miejsce: 6 }, { ranking: 10, miejsce: 8 },
  ],
  /** O tyle miejsc trzeba zawieść, żeby cel był wyraźnie niespełniony. */
  wyraznie: 3,
};

export const REPUTACJA = { awans: 6, spadek: -8, mistrz: 10, naMiejsce: 0.8, ostatniWBKlasie: -20, powrot: 0.15 };

export const DERBY = { frekwencja: 1.35, reputacja: 1.5, morale: 1, zadra: 0.5, zadraMax: 1.5 };

export const PUCHAR = {
  /** Tygodnie kolejnych rund, wszystkie w przerwie zimowej. */
  tygodnie: [12, 13, 15, 16] as const,
  poKlubow: 4,
  /** Pary pierwszej rundy. */
  par: 8,
  frekwencja: [1, 1.1, 1.3, 1.6] as const,
  /** Nagroda za wygraną rundę jako część przychodu ligi. */
  nagrody: [0.01, 0.015, 0.025, 0.05] as const,
  sensacjaReputacja: 2,
  sensacjaMorale: 5,
  zwyciestwoReputacja: 5,
};

export const TRENER = { naSezon: 1, negocjator: 0.9, taktyk: 1.6, wychowawca: 1.3 };

export const ZDARZENIA = { szansa: 0.5, przerwaPowtorki: 10 };

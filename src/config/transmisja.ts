/** Odtwarzanie meczu: pozycje, prędkości i długości scen. Nic tutaj nie wpływa na wynik. */
export const BOISKO = { dlugosc: 105, szerokosc: 68, bramka: 7.32, wysokoscBramki: 2.44, poleKarne: 16.5, karny: 11 };

export const OS = {
  klatekNaSekunde: 4,
  /** Metry na sekundę odtwarzania. Czas jest skrócony, więc wszyscy biegają szybciej niż naprawdę. */
  bieg: 11,
  podanie: 27,
  strzal: 34,
  toczenie: 24,
  /** Najdłuższy obrót z piłką przed kopnięciem, krok w tym czasie i liczba klatek, przez które kopiący zostaje na miejscu. */
  obrot: 0.5,
  krokObrotu: 0.35,
  poKopnieciu: 2,
  /** Najdłuższe czekanie na dojście zawodnika do piłki. */
  dojscie: 1.5,
  /** Piłkę można zagrać dopiero z tak bliska; dalej trzeba do niej dobiec, najwyżej przez tyle sekund. */
  zasiegNogi: 1.3,
  dobieg: 2.5,
  /** Faul pada, gdy winny jest tak blisko; na dobiegnięcie ma ograniczony czas. */
  zasiegFaul: 2,
  dojscieFaul: 4,
  minFaza: 1.2,
  /** Wejście drużyn: metry na sekundę, odstęp w rzędzie, linia ustawienia i czas stania. */
  wejscie: { szybkosc: 10, odstep: 1.3, linia: -5, stanie: 2.4 },
  radosc: 3,
  radoscSerii: 1.2,
  /** Szansa, że zwykła akcja dostanie dodatkowe podanie w środku pola. */
  dluzszeRozegranie: 0.35,
};

export const TRANSMISJA = {
  predkosci: [1, 2, 4] as const,
  /** Czas fazy w relacji tekstowej bez pozycji. */
  tekstFaza: 0.55,
  tekstZdarzenie: 1.6,
  powtorkaPrzed: 2.6,
  powtorkaPo: 0.9,
  powtorkaTempo: 0.5,
  /** Fazy bez strzału, karnego i kartki lecą trochę szybciej, żeby cały mecz trwał kilka minut. */
  tempoSpokojnej: 1.35,
  /** Tryb ważnych akcji pokazuje pominięte fazy tylko jako przewijany zegar. */
  pominieta: 0.05,
};

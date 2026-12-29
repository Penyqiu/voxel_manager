/** Odtwarzanie meczu: pozycje, prędkości i długości scen. Nic tutaj nie wpływa na wynik. */
export const BOISKO = { dlugosc: 105, szerokosc: 68, bramka: 7.32, wysokoscBramki: 2.44, poleKarne: 16.5, karny: 11 };

export const OS = {
  klatekNaSekunde: 4,
  /** Metry na sekundę odtwarzania. Czas jest skrócony, więc wszyscy biegają szybciej niż naprawdę. */
  bieg: 11,
  podanie: 27,
  strzal: 34,
  toczenie: 24,
  /**
   * Lot piłki. Czas meczu jest skrócony, więc piłka spada szybciej niż naprawdę. Opór i tłumienie są bez jednostek i na sekundę,
   * odbicie i tarcie to część prędkości, która zostaje po kontakcie z murawą, a `probek` to punkty toru w jednej klatce.
   */
  pilka: { promien: 0.2, ciezar: 18, opor: 0.3, powietrze: 0.15, toczenie: 1.3, odbicie: 0.58, tarcie: 0.8, podskok: 0.16, banda: 5, probek: 6, siatka: { glebokosc: 1.6, odbicie: 0.12 } },
  /** Kontakt w biegu z piłką: o tyle metrów wypuszcza ją przed siebie. */
  wypuszcza: 0.7,
  /** Jak długo widać piłkę po niecelnym strzale, bloku albo odbiciu (klatki). */
  poStrzale: 5,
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
  /** Zwód: szansa w jednym rajdzie, z jak bliska, na ile klatek i jak szeroko. */
  zwod: { szansa: 0.5, zasieg: 5, klatek: 2, wBok: 2 },
  /** Na jakiej wysokości odbiorca przejmuje piłkę i gdzie trzyma ją rzucający aut. */
  wysokosc: { noga: 0.2, klatka: 2, wolej: 0.9, glowa: 2.7, dlonie: 3.3 },
  dlugaPilka: 20,
  naKlatke: 0.45,
  /** Dośrodkowanie kończone bez przyjęcia, gdy strzelec jest dość blisko bramki. */
  zPowietrza: { wolej: 0.3, glowa: 0.25, od: 33 },
  /** Obrońca wybija piłkę spod własnej bramki, część na aut. */
  wybicie: { od: 22, szansa: 0.3, aut: 0.45 },
  niecelne: 0.08,
  /** Ilu zawodników staje w murze. */
  wMurze: 4,
  czekaNaMur: 2.5,
  /** O tyle metrów wyżej albo niżej stoi obrona z wysoką albo głęboką linią. */
  linia: 5,
  /** Spalony: ile metrów przed linią czeka napastnik, jak długo może na nią wracać o ile ją przekracza, gdy sędzia gwiżdże, i ile trwa przerwa po gwizdku. */
  spalony: { zapas: 0.6, powrot: 4, za: 2.2, stoi: 1.5 },
  /** Wyrzut z autu: metry na sekundę i klatki z piłką nad głową. */
  wyrzut: 15,
  trzyma: 2,
  minFaza: 1.2,
  /** Wejście drużyn: metry na sekundę, odstęp w rzędzie, linia ustawienia i czas stania. */
  wejscie: { szybkosc: 10, odstep: 1.3, linia: -5, stanie: 4 },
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
  tempoSpokojnej: 1.4,
  /** Tryb ważnych akcji pokazuje pominięte fazy tylko jako przewijany zegar. */
  pominieta: 0.05,
  /** Sekundy sędziego przy monitorze. */
  wideo: 4.2,
};

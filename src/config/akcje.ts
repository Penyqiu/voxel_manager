/**
 * Decyzje na boisku w kluczowych sytuacjach. Metry liczymy w układzie atakujących: `u` rośnie w stronę bramki rywala
 * (linia bramkowa to 52,5), a dodatnie `v` to prawa strona atakującego.
 */
export const AKCJE = {
  /** Ile razy w meczu gra oddaje głos: w ataku i w obronie. */
  najwyzej: { atak: 3, obrona: 2 },
  /** Szansa, że strzał z gry stanie się akcją z wyborem. */
  szansa: { kontra: 0.9, koncowka: 0.85, zwykla: { atak: 0.55, obrona: 0.4 } },
  koncowkaOd: 4500,
  /** Sekundy gry między jedną a drugą akcją. */
  przerwa: 300,
  /** Podania i dryblingi przed strzałem razem ze strzałem. */
  ruchow: 3,
  /** Jak mocno jakość zagrania zmienia szansę wyliczoną przez silnik i poprawka, żeby zwykły gracz wychodził na zero. */
  waga: { atak: 0.3, obrona: 0.45 },
  przesuniecie: { atak: 0.15, obrona: -0.05 },
  granice: [0.01, 0.8] as const,

  /** Tyle przed linią spalonego czekają koledzy zawodnika z piłką. */
  zapasSpalonego: 0.3,

  strzal: {
    /** Rozrzut na metr odległości, wpływ punktu cechy i mocy. */
    rozrzut: 0.075, cecha: 0.013, moc: 0.75, wPionie: 0.36,
    uderzenie: {
      plasko: { y: 0.4, rozrzut: 1, blok: 1, zasieg: 1 },
      gora: { y: 1.7, rozrzut: 1, blok: 0.45, zasieg: 0.72 },
      rotacja: { y: 1, rozrzut: 1.1, blok: 1, zasieg: 0.78 },
    },
    /** O tyle metrów podkręcona piłka omija prostą. */
    luk: 1.7,
    predkosc: [13, 17] as const,
    bramkarz: { zasieg: 0.75, naSekunde: 3.1, reakcja: 0.22, cecha: 0.011, miekko: 0.5 },
    /** Podcinka nad bramkarzem, który wyszedł dalej niż tyle metrów. */
    lob: { od: 3.5, ile: 0.13 },
    blok: 0.72, blokSzer: 0.85,
    naciskZ: 3, nacisk: 0.4,
    glowa: { rozrzut: 1.3, moc: 0.75, blok: 0.35 },
  },
  podanie: {
    zasieg: 34, celne: 0.97, dystans: 0.006, cecha: 0.004,
    /** Jak daleko od kolegi może spaść piłka i ile metrów przed niego podać najlepiej. */
    dojscie: 4.6, przed: 2, przechwyt: 0.8, szerokosc: 1.1, krycie: 1.3,
    dosrodkowanie: { celne: 0.78, ladowanie: 0.5, dojscie: 4 },
  },
  drybling: { droga: [3, 6] as const, celne: 0.82, starcie: 0.86, szerokosc: 2, cecha: 0.016 },
  /** Ile metrów cofają się broniący po podaniu i dryblingu (minięty mniej), jak daleko przed piłką stają i jak poprawia się bramkarz. */
  reakcja: { podanie: 1.6, drybling: 4, miniety: 1.8, zaslona: 2.5, bramkarz: 0.6, wyjscie: 0.8 },
  wslizg: { droga: [2, 6] as const, odbior: 0.8, szerokosc: 1.15, faul: 0.7, faulSzer: 2.6, cecha: 0.014 },
  krycie: { droga: 7, blizej: 2 },
  bramkarz: { droga: 11, blizej: 1, zasieg: 2.1, odbior: 0.72, cecha: 0.014, faul: 0.1 },
  /** Metry na sekundę: atakujący z piłką i obrońca we wślizgu. */
  bieg: 5, doskok: 9,
};

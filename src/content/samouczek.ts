/** Kroki samouczka: od pierwszego ekranu do raportu z pierwszej kolejki. */
export const SAMOUCZEK = [
  { id: 'start', cel: 'kadra', tytul: 'Poznaj drużynę', tekst: 'Objąłeś klub z ostatniej ligi w kraju. Zacznij od ludzi: otwórz ekran „Kadra”.' },
  { id: 'kadra', cel: 'taktyka', tytul: 'Siła, kondycja, morale', tekst: 'Siła mówi, jak dobry jest zawodnik. Kondycja poniżej 70 i niskie morale tę siłę obniżają. Kliknij nazwisko, żeby zobaczyć szczegóły, a potem otwórz „Taktykę”.' },
  { id: 'taktyka', cel: 'trening', tytul: 'Ustaw jedenastkę', tekst: 'Asystent już wybrał skład. Możesz go zmienić przeciąganiem albo klikając dwóch zawodników po kolei. Każdy suwak coś daje i coś zabiera. Dalej: „Trening”.' },
  { id: 'trening', cel: null, tytul: 'Wybierz trening', tekst: 'Latem warto poprawić słabe strony drużyny. W sezonie pilnuj, żeby zawodnicy zdążyli odpocząć przed meczem.' },
  { id: 'lato', cel: 'dalej', tytul: 'Do pierwszego meczu', tekst: 'Zielony przycisk na górze zawsze prowadzi do następnej decyzji. Klikaj go, aż zacznie się liga. Po drodze może wyskoczyć zdarzenie.' },
  { id: 'mecz', cel: 'dalej', tytul: 'Pierwszy gwizdek', tekst: 'Czas na mecz. W trakcie możesz zrobić zmianę, poprawić taktykę i krzyknąć z ławki. W przerwie wybierzesz ton rozmowy w szatni.' },
  { id: 'raport', cel: null, tytul: 'Dlaczego taki wynik?', tekst: 'Raport podaje przyczyny wyniku na podstawie przebiegu meczu. Od nich zacznij poprawki przed następną kolejką. To wszystko, powodzenia!' },
] as const satisfies readonly { id: string; cel: string | null; tytul: string; tekst: string }[];

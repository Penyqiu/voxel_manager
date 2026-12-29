import type { TypRuchu } from '../sim/model/typy.ts';

/** Nauka pierwszej akcji na boisku: trzy kroki, osobno w ataku i w obronie. Czas przez cały ten czas stoi. */
export const NAUKA_AKCJI = {
  atak: [
    { tytul: 'Czas stoi, decydujesz Ty', tekst: 'Masz piłkę blisko bramki. Wybierz zagranie na dole: strzał, podanie, drybling albo dośrodkowanie. Do bramki daleko albo ktoś stoi na drodze? Podaj do lepiej ustawionego.' },
    { tytul: 'Wyceluj', tekst: '' },
    { tytul: 'Zagraj', tekst: 'Gdy wszystko ustawione, naciśnij duży przycisk po prawej. Po podaniu albo dryblingu decydujesz dalej, najwyżej trzy razy w jednej akcji.' },
  ],
  obrona: [
    { tytul: 'Teraz bronimy', tekst: 'Rywal biegnie z piłką. Wślizg zabiera piłkę, ale spóźniony kończy się faulem. Krycie zasłania drogę do bramki, a bramkarz może wyjść i skrócić kąt.' },
    { tytul: 'Ustaw zawodnika', tekst: '' },
    { tytul: 'Ruszaj', tekst: 'Naciśnij duży przycisk po prawej. Jeśli wolisz oglądać, wybierz „Zostaw zawodnikom”. Decyzje na boisku wyłączysz w ustawieniach.' },
  ],
} as const;

/** Drugi krok zależy od wybranego zagrania. */
export const CELOWANIE: Record<TypRuchu, string> = {
  strzal: 'Przeciągnij palcem lub myszą od piłki w stronę bramki. Dłuższe pociągnięcie to mocniejszy strzał, ale też większy krąg, w którym piłka może wylądować.',
  podanie: 'Kliknij nazwisko kolegi albo przeciągnij tam, gdzie ma trafić piłka. Suwak zmienia odległość.',
  dosrodkowanie: 'Kliknij nazwisko kolegi w polu karnym albo przeciągnij przed niego. Piłka poleci górą nad obrońcami.',
  drybling: 'Przeciągnij w stronę wolnego miejsca. Omijaj obrońców, bo każdy na drodze może zabrać piłkę.',
  wslizg: 'Przerywana linia pokazuje, dokąd biegnie rywal. Celuj przed niego, a nie w miejsce, gdzie stoi teraz.',
  krycie: 'Przeciągnij między rywala a bramkę. Im lepiej zasłonisz drogę, tym gorszy będzie strzał.',
  bramkarz: 'Przeciągnij bramkarza w stronę piłki. Blisko rywala zasłania więcej bramki, ale za daleko od linii łatwo go przelobować.',
};

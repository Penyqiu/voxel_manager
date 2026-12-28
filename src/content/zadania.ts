import type { Zdarzenie } from './zdarzenia.ts';

/** Żądania prezesa i sponsora. Zawsze trzy drogi: zgoda, targowanie albo odmowa, a każda ma cenę. */
export const ZADANIA: readonly Zdarzenie[] = [
  {
    id: 'siostrzeniec', poziomy: [8, 1], waga: 4, warunek: { miejsceWKadrze: true, bezUmowy: true },
    tytul: 'Siostrzeniec prezesa',
    opis: 'Prezes przyprowadził siostrzeńca. Chłopak ma własne korki, zapał i pieczątkę od wujka. „Będzie grał, prawda?”',
    wybory: [
      { tekst: 'Będzie grał od początku', skutki: [{ typ: 'siostrzeniec', wystepy: 4 }, { typ: 'zaufanie', ile: 8 }], epilog: 'Siostrzeniec odebrał koszulkę. Numer wybrał sobie sam, dziesiątkę.' },
      { tekst: 'Weź go do kadry, ale na mniej meczów', skutki: [{ typ: 'siostrzeniec', wystepy: 2 }, { typ: 'morale', ile: -2 }], epilog: 'Stanęło na dwóch meczach. Prezes zapisał to sobie w kalendarzu, długopisem.' },
      { tekst: 'Skład ustala trener', skutki: [{ typ: 'zaufanie', ile: -12 }, { typ: 'morale', ile: 4 }], epilog: 'Prezes wyszedł bez słowa. Drużyna usłyszała wszystko przez ścianę.' },
    ],
  },
  {
    id: 'sponsorDerby', poziomy: [8, 1], waga: 4, warunek: { derbyPrzedNami: true, bezUmowy: true },
    tytul: 'Sponsor i derby',
    opis: 'Właściciel hurtowni nie śpi po nocach przez rywala zza miedzy. „Awans? Jaki awans? Wygrajcie mi derby!”',
    wybory: [
      { tekst: 'Obiecaj zwycięstwo w derbach', skutki: [{ typ: 'umowa', umowa: 'derby' }, { typ: 'saldo', ile: 500 }], epilog: 'Uścisnął rękę tak mocno, że chrupnęło. Zaliczka jest już na koncie.' },
      { tekst: 'Obiecaj walkę, bez gwarancji', skutki: [{ typ: 'saldo', ile: 200 }, { typ: 'kibice', ile: 3 }], epilog: 'Sponsor kiwnął głową. Kibice przygotowują transparent.' },
      { tekst: 'Najważniejsza jest tabela', skutki: [{ typ: 'stawkaSponsora', ile: -0.08 }, { typ: 'zaufanie', ile: 4 }], epilog: 'Sponsor się obraził i zmniejszył ratę. Prezes docenił rozsądek.' },
    ],
  },
  {
    id: 'sponsorGole', poziomy: [8, 1], waga: 3, warunek: { bezUmowy: true },
    tytul: 'Sponsor chce goli',
    opis: 'Sponsor policzył bramki i wyszło mu za mało. „Za co ja płacę? Za podania w poprzek?”',
    wybory: [
      { tekst: 'Obiecaj 7 goli w 4 meczach', skutki: [{ typ: 'umowa', umowa: 'gole' }, { typ: 'morale', ile: 2 }], epilog: 'Umowa spisana na serwetce. Sponsor powiesił ją w biurze.' },
      { tekst: 'Zaproś go na trening strzelecki', skutki: [{ typ: 'kondycja', ile: -5 }, { typ: 'zaufanie', ile: 3 }], epilog: 'Sponsor sam strzelał karne. Trafił jeden i opowiada o pięciu.' },
      { tekst: 'Wyjaśnij, że bramek trzeba też bronić', skutki: [{ typ: 'stawkaSponsora', ile: -0.06 }], epilog: 'Wysłuchał do końca. Rata i tak będzie mniejsza.' },
    ],
  },
  {
    id: 'kupiecPrezesa', poziomy: [8, 1], waga: 3, warunek: { bohater: 'najlepszy' },
    tytul: 'Prezes ma kupca',
    opis: 'Prezes spotkał na weselu kogoś, kto szuka zawodnika. Padło nazwisko: {z}. Padła też kwota, ale prezes ją zapisał na obrusie.',
    wybory: [
      { tekst: 'Zgódź się na sprzedaż', skutki: [{ typ: 'saldo', ile: 2600 }, { typ: 'odchodzi' }, { typ: 'zaufanie', ile: 10 }, { typ: 'kibice', ile: -8 }], epilog: 'Zawodnik spakował torbę, prezes schował kopertę do kasy klubu.' },
      { tekst: 'Zaproponuj sparing zamiast sprzedaży', skutki: [{ typ: 'saldo', ile: 300 }, { typ: 'kondycja', ile: -8 }, { typ: 'zaufanie', ile: -3 }], epilog: 'Kupiec obejrzał sparing i zapłacił za kiełbaski.' },
      { tekst: 'Nie oddam go', skutki: [{ typ: 'zaufanie', ile: -10 }, { typ: 'moraleZ', ile: 12 }, { typ: 'kibice', ile: 4 }], epilog: '{z} dowiedział się pierwszy. Na treningu biegał za dwóch.' },
    ],
  },
  {
    id: 'pasztet', poziomy: [8, 1], waga: 3,
    tytul: 'Reklama na koszulkach',
    opis: 'Producent pasztetu chce całe plecy koszulki. Projekt przedstawia pasztet z oczami.',
    wybory: [
      { tekst: 'Pasztet na plecy', skutki: [{ typ: 'saldo', ile: 900 }, { typ: 'kibice', ile: -9 }, { typ: 'morale', ile: -2 }], epilog: 'Rywale pytają, czy można spróbować. Kibice nie pytają o nic.' },
      { tekst: 'Zgoda, ale mały i bez oczu', skutki: [{ typ: 'saldo', ile: 350 }, { typ: 'kibice', ile: -2 }], epilog: 'Pasztet zmieścił się na rękawku. Wygląda prawie jak herb.' },
      { tekst: 'Barwy nie są na sprzedaż', skutki: [{ typ: 'kibice', ile: 7 }, { typ: 'zaufanie', ile: -7 }], epilog: 'Kibice odśpiewali Twoje nazwisko. Prezes przeliczył, ile kosztowała ta piosenka.' },
    ],
  },
  {
    id: 'pensjaDoKasy', poziomy: [8, 1], waga: 2,
    tytul: 'Trudna rozmowa o pieniądzach',
    opis: 'Prezes pyta, czy trener mógłby w tym kwartale dołożyć się do klubu. Tak z serca. I z portfela.',
    wybory: [
      { tekst: 'Dołóż się z własnych pieniędzy', skutki: [{ typ: 'portfel', ile: -20 }, { typ: 'zaufanie', ile: 9 }], epilog: 'Prezes się wzruszył i obiecał tabliczkę. Tabliczka będzie z tektury.' },
      { tekst: 'Zorganizuj zbiórkę wśród kibiców', skutki: [{ typ: 'saldo', ile: 400 }, { typ: 'kibice', ile: -6 }], epilog: 'Do puszki wpadły pieniądze, guzik i karteczka „lepiej kupcie napastnika”.' },
      { tekst: 'Praca to praca', skutki: [{ typ: 'zaufanie', ile: -7 }], epilog: 'Prezes zapisał coś w notesie i podkreślił dwa razy.' },
    ],
  },
  {
    id: 'pokazowka', poziomy: [8, 1], waga: 3,
    tytul: 'Mecz na festynie',
    opis: 'Sponsor organizuje festyn i chce, żeby drużyna zagrała z reprezentacją jego hurtowni. W środku tygodnia.',
    wybory: [
      { tekst: 'Zagrajcie w pełnym składzie', skutki: [{ typ: 'saldo', ile: 800 }, { typ: 'kondycja', ile: -14 }, { typ: 'kibice', ile: 4 }], epilog: 'Wygraliście 14:1. Hurtownia świętowała swojego gola do rana.' },
      { tekst: 'Wyślij tylko chętnych', skutki: [{ typ: 'saldo', ile: 300 }, { typ: 'kondycja', ile: -5 }], epilog: 'Pojechało siedmiu. Trzech grało, czterech stało w kolejce po watę cukrową.' },
      { tekst: 'Mamy ważniejsze mecze', skutki: [{ typ: 'stawkaSponsora', ile: -0.05 }, { typ: 'zaufanie', ile: 2 }], epilog: 'Na festynie zagrała orkiestra. Podobno też ostro.' },
    ],
  },
  {
    id: 'tanieBilety', poziomy: [8, 1], waga: 2, warunek: { mecz: 'dom' },
    tytul: 'Prezes i bilety',
    opis: 'Prezes chce w tym tygodniu wpuścić rodzinę za darmo. Rodzina prezesa to pół powiatu.',
    wybory: [
      { tekst: 'Niech wejdą wszyscy', skutki: [{ typ: 'saldo', ile: -350 }, { typ: 'zaufanie', ile: 7 }, { typ: 'kibice', ile: 5 }], epilog: 'Trybuna pełna wujków. Każdy ma radę dla trenera.' },
      { tekst: 'Zniżka zamiast darmowych biletów', skutki: [{ typ: 'saldo', ile: -120 }, { typ: 'zaufanie', ile: 2 }], epilog: 'Prezes policzył krewnych i uznał, że to uczciwe.' },
      { tekst: 'Bilet kupuje każdy', skutki: [{ typ: 'zaufanie', ile: -8 }, { typ: 'kibice', ile: 2 }], epilog: 'Ciocia prezesa zapłaciła drobnymi. Bardzo powoli.' },
    ],
  },
];

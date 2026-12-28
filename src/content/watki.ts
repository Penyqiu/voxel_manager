import type { Zdarzenie } from './zdarzenia.ts';

/** Historie zawodników: kilka rozdziałów w odstępie tygodni. Rozdział bez wagi pojawia się tylko jako ciąg dalszy. */
export const WATKI: readonly Zdarzenie[] = [
  /* ---------- Kryzys napastnika ---------- */
  {
    id: 'kryzys', poziomy: [8, 1], waga: 4, przerwa: 26, warunek: { bohater: 'NA' },
    tytul: 'Napastnik w kryzysie',
    opis: '{z} od tygodni śni o pustej bramce i we śnie też nie trafia. Na treningu trafił za to w autobus.',
    wybory: [
      { tekst: 'Gra dalej, przełamie się', skutki: [{ typ: 'moraleZ', ile: 6 }, { typ: 'morale', ile: -2 }, { typ: 'dalej', id: 'kryzys-zaufanie', za: 3 }], epilog: 'Uścisnął Ci rękę tak mocno, że masażysta miał dodatkowego pacjenta.' },
      { tekst: 'Strzały po godzinach', skutki: [{ typ: 'moraleZ', ile: -4 }, { typ: 'silaZ', ile: 0.5 }, { typ: 'dalej', id: 'kryzys-trening', za: 3 }], epilog: 'Do zmroku strzelał do bramki, a po zmroku na słuch.' },
      { tekst: 'Niech odpocznie na ławce', skutki: [{ typ: 'moraleZ', ile: -10 }, { typ: 'dalej', id: 'kryzys-lawka', za: 2 }], epilog: 'Usiadł na ławce i zaczął liczyć cudze pudła.' },
    ],
  },
  {
    id: 'kryzys-zaufanie', poziomy: [8, 1], waga: 0, tytul: 'Czy zaufanie się opłaci?',
    opis: '{z} pyta, czy może wykonywać rzuty karne. Drużyna patrzy w sufit. Sufit też nie jest pewien.',
    wybory: [
      { tekst: 'Karne są Twoje', skutki: [{ typ: 'moraleZ', ile: 18, szansa: 0.6 }, { typ: 'silaZ', ile: 1, szansa: 0.6 }, { typ: 'morale', ile: -3, szansa: 0.4 }], epilog: '{z} ustawił piłkę, przeżegnał się i zamknął oczy. O wyniku tej próby wieś mówi do dziś.' },
      { tekst: 'Najpierw bramka z gry', skutki: [{ typ: 'moraleZ', ile: 5 }, { typ: 'morale', ile: 2 }], epilog: 'Zgodził się. W następnym tygodniu trafił w wewnętrznej gierce i zrobił rundę honorową wokół traktora.' },
    ],
  },
  {
    id: 'kryzys-trening', poziomy: [8, 1], waga: 0, tytul: 'Światło nad boiskiem',
    opis: 'Po trzech tygodniach strzałów po zmroku {z} trafia nawet w słupek, w który celuje. Prosi o jeszcze.',
    wybory: [
      { tekst: 'Jeszcze miesiąc takiej pracy', skutki: [{ typ: 'silaZ', ile: 1.5 }, { typ: 'kontuzja', tygodnie: 2, szansa: 0.3 }], epilog: 'Siatkę trzeba było zszyć w czterech miejscach.' },
      { tekst: 'Wystarczy, idź do domu', skutki: [{ typ: 'moraleZ', ile: 14 }], epilog: 'Poszedł do domu przez bramkę. Zdobył ją.' },
    ],
  },
  {
    id: 'kryzys-lawka', poziomy: [8, 1], waga: 0, tytul: 'Rozmowa na ławce',
    opis: '{z} przychodzi z gotową listą: trzech lepszych rezerwowych nie znalazł, za to znalazł autobus do innego klubu.',
    wybory: [
      { tekst: 'Wracasz do składu', skutki: [{ typ: 'moraleZ', ile: 18 }, { typ: 'morale', ile: 2 }], epilog: 'Autobus odjechał bez niego. Kierowca pomachał.' },
      { tekst: 'Miejsce trzeba wywalczyć', skutki: [{ typ: 'silaZ', ile: 1.5, szansa: 0.5 }, { typ: 'moraleZ', ile: -10, szansa: 0.5 }], epilog: '{z} przyszedł nazajutrz pierwszy. Albo z ambicji, albo z rozpędu.' },
    ],
  },
  /* ---------- Powrót po kontuzji ---------- */
  {
    id: 'powrot', poziomy: [8, 1], waga: 6, przerwa: 20, warunek: { bohater: 'kontuzjowany' },
    tytul: 'Długi powrót',
    opis: '{z} leży z nogą na taborecie i pyta, kiedy wróci. Lekarz, ciotka i kioskarz podają trzy różne terminy.',
    wybory: [
      { tekst: 'Porządna rehabilitacja', skutki: [{ typ: 'saldo', ile: -350 }, { typ: 'leczenie', tygodnie: 1 }, { typ: 'dalej', id: 'powrot-spokojny', za: 3 }], epilog: 'Zaczął od roweru bez kół. Postęp jest, przebiegu nie ma.' },
      { tekst: 'Maść babci i do roboty', skutki: [{ typ: 'leczenie', tygodnie: 2 }, { typ: 'dalej', id: 'powrot-szybki', za: 2 }], epilog: 'Maść pachnie tak, że gdy idzie {z}, rozstępują się obrońcy i muchy.' },
      { tekst: 'Niech goi się samo', skutki: [{ typ: 'moraleZ', ile: -6 }], epilog: 'Ogląda mecze z okna i komentuje je na całą ulicę.' },
    ],
  },
  {
    id: 'powrot-spokojny', poziomy: [8, 1], waga: 0, tytul: 'Pierwszy trening',
    opis: '{z} wraca na boisko. Biega po łuku, bo prosto jeszcze się boi.',
    wybory: [
      { tekst: 'Krok po kroku', skutki: [{ typ: 'moraleZ', ile: 14 }, { typ: 'silaZ', ile: 0.5 }], epilog: 'Po miesiącu biegał prosto, a po dwóch nawet w stronę bramki.' },
      { tekst: 'Zrób z niego przykład dla młodych', skutki: [{ typ: 'morale', ile: 5 }, { typ: 'moraleZ', ile: 5 }], epilog: 'Opowiadał o operacji ze szczegółami. Dwóch młodych musiało usiąść.' },
    ],
  },
  {
    id: 'powrot-szybki', poziomy: [8, 1], waga: 0, tytul: 'Kolano ma zdanie',
    opis: '{z} mówi, że jest gotowy. Kolano przy każdym kroku mówi coś innego, i to głośno.',
    wybory: [
      { tekst: 'Posłuchaj kolana', skutki: [{ typ: 'moraleZ', ile: -4 }, { typ: 'kondycja', ile: 2 }], epilog: 'Kolano przyjęło przeprosiny.' },
      { tekst: 'Posłuchaj zawodnika', skutki: [{ typ: 'moraleZ', ile: 16 }, { typ: 'kontuzja', tygodnie: 5, szansa: 0.35 }], epilog: '{z} wybiegł na boisko i pomachał laską. Potem ją odrzucił.' },
    ],
  },
  /* ---------- Spór o opaskę ---------- */
  {
    id: 'opaska', poziomy: [8, 1], waga: 4, przerwa: 26, warunek: { bohater: 'kapitan', drugi: true },
    tytul: 'Kto tu nosi opaskę',
    opis: '{z2} powiedział w szatni, że opaska lepiej leżałaby na nim. {z} akurat ją nosił i akurat to słyszał.',
    wybory: [
      { tekst: 'Kapitanem zostaje {z}', skutki: [{ typ: 'moraleZ', ile: 6 }, { typ: 'moraleZ2', ile: -10 }, { typ: 'dalej', id: 'opaska-uraza', za: 3 }], epilog: '{z2} przyznał Ci rację w taki sposób, że wszyscy zrozumieli odwrotnie.' },
      { tekst: 'Opaskę przejmuje {z2}', skutki: [{ typ: 'opaska' }, { typ: 'dalej', id: 'opaska-nowy', za: 3 }], epilog: 'Opaska przeszła z ręki do ręki. Po drodze upadła i nikt nie chciał jej podnieść pierwszy.' },
      { tekst: 'Niech zagłosuje szatnia', skutki: [{ typ: 'opaska', szansa: 0.4 }, { typ: 'morale', ile: 3 }], epilog: 'Głosów było więcej niż głosujących, ale wynik uznano.' },
    ],
  },
  {
    id: 'opaska-uraza', poziomy: [8, 1], waga: 0, tytul: 'Ciche dni',
    opis: '{z} i {z2} rozmawiają tylko przez masażystę. Masażysta prosi o podwyżkę.',
    wybory: [
      { tekst: 'Zastępcą kapitana zostaje {z2}', skutki: [{ typ: 'moraleZ2', ile: 14 }, { typ: 'moraleZ', ile: -3 }], epilog: 'Dostał własną opaskę. Trochę węższą, ale nikt mu o tym nie powiedział.' },
      { tekst: 'Obaj sprzątają szatnię', skutki: [{ typ: 'moraleZ', ile: -3 }, { typ: 'moraleZ2', ile: -3 }, { typ: 'morale', ile: 4 }], epilog: 'Po godzinie śmiali się z tego, co znaleźli za szafką. To coś też się śmiało.' },
    ],
  },
  {
    id: 'opaska-nowy', poziomy: [8, 1], waga: 0, tytul: 'Nowe porządki',
    opis: 'Nowy kapitan, {z2}, wprowadził regulamin szatni. Punkt pierwszy zabrania regulaminów.',
    wybory: [
      { tekst: 'Wspieraj go publicznie', skutki: [{ typ: 'moraleZ2', ile: 8 }, { typ: 'moraleZ', ile: -5 }, { typ: 'morale', ile: 2 }], epilog: 'Regulamin wisi na drzwiach. Drzwi nie wiszą.' },
      { tekst: 'Niech {z} mu pomoże', skutki: [{ typ: 'moraleZ', ile: 8 }, { typ: 'morale', ile: 3, szansa: 0.7 }], epilog: 'Stary kapitan pokazał nowemu, gdzie jest bezpiecznik i kto naprawdę rządzi. Obie rzeczy są w piwnicy.' },
    ],
  },
  /* ---------- Ostatni sezon legendy ---------- */
  {
    id: 'legenda', poziomy: [8, 1], waga: 5, przerwa: 40, warunek: { bohater: 'weteran', tygodnie: [3, 17] },
    tytul: 'Ostatni sezon',
    opis: '{z} mówi, że po sezonie chce odwiesić buty. Gwóźdź już ma, brakuje mu tylko pięknego końca.',
    wybory: [
      { tekst: 'Niech uczy młodych', skutki: [{ typ: 'mlodzi', ile: 0.8 }, { typ: 'moraleZ', ile: 6 }, { typ: 'dalej', id: 'legenda-mecz', za: 5 }], epilog: 'Pierwsza lekcja: jak wiązać buty, żeby zyskać dwie minuty odpoczynku.' },
      { tekst: 'Zorganizuj pożegnalny mecz', skutki: [{ typ: 'saldo', ile: -200 }, { typ: 'kibice', ile: 5 }, { typ: 'dalej', id: 'legenda-mecz', za: 4 }], epilog: 'Strażacy obiecali kurtynę wodną. Próba generalna zalała remizę.' },
      { tekst: 'Emerytura to emerytura', skutki: [{ typ: 'moraleZ', ile: -12 }, { typ: 'kibice', ile: -4 }], epilog: 'Kibice zanotowali. Mają na to osobny zeszyt.' },
    ],
  },
  {
    id: 'legenda-mecz', poziomy: [8, 1], waga: 0, tytul: 'Pożegnanie',
    opis: 'Cała okolica przyszła pożegnać zawodnika: {z}. Są kwiaty, orkiestra i trzy osoby, które myślały, że to odpust.',
    wybory: [
      { tekst: 'Zbiórka na szatnię', skutki: [{ typ: 'saldo', ile: 700 }, { typ: 'moraleZ', ile: 8 }], epilog: 'W kapeluszu znaleziono banknoty, guzik i podanie o pracę.' },
      { tekst: 'Wszystkie wpływy dla niego', skutki: [{ typ: 'moraleZ', ile: 25 }, { typ: 'kibice', ile: 8 }, { typ: 'morale', ile: 5 }], epilog: 'Kupił sobie leżak. Rozłożył go od razu za bramką.' },
      { tekst: 'Namów go na jeszcze jeden rok', skutki: [{ typ: 'silaZ', ile: 1, szansa: 0.5 }, { typ: 'moraleZ', ile: 10, szansa: 0.5 }, { typ: 'moraleZ', ile: -8, szansa: 0.4 }], epilog: 'Gwóźdź czeka. Buty też, na wszelki wypadek w torbie.' },
    ],
  },
  /* ---------- Talent i pokusy ---------- */
  {
    id: 'talent', poziomy: [8, 1], waga: 4, przerwa: 26, warunek: { bohater: 'mlody' },
    tytul: 'Agent w za dużej marynarce',
    opis: 'Gdy trenuje {z}, za płotem stoi pan w białych skarpetkach. Ma wizytówkę, dwa telefony i żaden nie dzwoni.',
    wybory: [
      { tekst: 'Porozmawiaj z rodzicami', skutki: [{ typ: 'moraleZ', ile: 4 }, { typ: 'dalej', id: 'talent-dom', za: 3 }], epilog: 'Mama postawiła rosół. Agent nie dostał dokładki.' },
      { tekst: 'Pozwól mu słuchać agenta', skutki: [{ typ: 'moraleZ', ile: 10 }, { typ: 'dalej', id: 'talent-agent', za: 3 }], epilog: '{z} przyszedł na trening w okularach przeciwsłonecznych. Padało.' },
    ],
  },
  {
    id: 'talent-dom', poziomy: [8, 1], waga: 0, tytul: 'Matura czy piłka',
    opis: '{z} ma w tym samym tygodniu egzamin i ważny trening. Tata jest za egzaminem, dziadek za spalonym.',
    wybory: [
      { tekst: 'Najpierw egzamin', skutki: [{ typ: 'nieobecny', tygodnie: 1 }, { typ: 'potencjalZ', ile: 1.5 }], epilog: 'Zdał. W wypracowaniu o bohaterze literackim opisał naszego bramkarza.' },
      { tekst: 'Najpierw trening', skutki: [{ typ: 'silaZ', ile: 1.5 }, { typ: 'moraleZ', ile: -6 }], epilog: 'Egzamin poprawi latem. Rzuty rożne już poprawił.' },
    ],
  },
  {
    id: 'talent-agent', poziomy: [8, 1], waga: 0, tytul: 'Oferta z daleka',
    opis: 'Agent obiecał, że {z} zagra na stadionie z ruchomymi schodami. Chłopak pyta, czy ruszają się w obie strony.',
    wybory: [
      { tekst: 'Podnieś mu premie', skutki: [{ typ: 'saldo', ile: -300 }, { typ: 'moraleZ', ile: 16 }], epilog: 'Kupił mamie pralkę, a sobie drugie okulary.' },
      { tekst: 'Wyrzuć agenta za bramę', skutki: [{ typ: 'potencjalZ', ile: 1.5, szansa: 0.6 }, { typ: 'moraleZ', ile: -14, szansa: 0.4 }], epilog: 'Agent wracał piechotą. Oba telefony milczały.' },
    ],
  },
];

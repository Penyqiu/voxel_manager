import type { Charakter, Gadzet, Kraj, LosDawnego, Poziom, Uczucie, Pozycja, TypPrezesa } from '../sim/model/typy.ts';

/** Skutek wyboru. `szansa` poniżej 1 oznacza, że skutek może nie wystąpić. Kwoty podane są dla B-klasy i skalują się z ligą. */
export type Skutek = { szansa?: number } & (
  /** `odwet` rozzłaszcza rywala z ostatniego meczu. */
  | { typ: 'zaufanie' | 'kibice' | 'stawkaSponsora' | 'odwet' | 'nemezis'; ile: number }
  /** Procent rocznej pensji trenera, z jego prywatnych pieniędzy. */
  | { typ: 'portfel'; ile: number }
  /** Znajomość miejscowego języka, tylko za granicą. */
  | { typ: 'jezyk'; ile: number }
  | { typ: 'siostrzeniec'; wystepy: number }
  | { typ: 'umowa'; umowa: 'derby' | 'gole' }
  | { typ: 'saldo' | 'morale' | 'moraleZ' | 'moraleZ2' | 'kondycja' | 'reputacja' | 'sila'; ile: number }
  | { typ: 'frekwencja'; mnoznik: number }
  | { typ: 'nieobecny' | 'kontuzja'; tygodnie: number }
  /** Łapówki zostawiają ślady, a te prowadzą do śledztwa. Wyrok odejmuje punkty w tabeli. */
  | { typ: 'slady' | 'umorzenie' | 'zgloszenie' }
  | { typ: 'wyrok'; punkty: number }
  /** Obcy zawodnik o sile względem średniej ligi. */
  | { typ: 'nowyGracz'; sila: number }
  /** Następny rozdział historii zawodnika za tyle tygodni. */
  | { typ: 'dalej'; id: string; za: number }
  | { typ: 'silaZ' | 'potencjalZ' | 'mlodzi'; ile: number }
  | { typ: 'leczenie'; tygodnie: number }
  | { typ: 'opaska' }
  /** Psuje sprzęt, którego dotyczy zdarzenie. `klotnia` skłóca jego bohaterów. */
  | { typ: 'psuje' | 'klotnia' }
  /** Co myśli o nas dawny zawodnik; `doSztabu` daje mu u nas pracę. */
  | { typ: 'uczucie'; ile: number }
  | { typ: 'doSztabu' }
  | { typ: 'bezDomu' | 'dolacza' | 'odchodzi' | 'pogodz' }
);

export interface Wybor {
  tekst: string;
  skutki: Skutek[];
  /** Co się stało po wyborze. */
  epilog: string;
}

export interface Zdarzenie {
  id: string;
  /** Od najniższej do najwyższej ligi, w której występuje: [8, 6] to B-klasa do okręgówki. */
  poziomy: [Poziom, Poziom];
  waga: number;
  /** Najmniej tygodni do powtórki, jeśli nie wystarcza zwykła przerwa. */
  przerwa?: number;
  warunek?: { mecz?: 'dom' | 'wyjazd' | 'dowolny'; bohater?: Pozycja | 'dowolny' | 'mlody' | 'najlepszy' | 'skloceni' | 'kapitan' | 'weteran' | 'kontuzjowany' | Exclude<Charakter, 'zwykly'>; drugi?: boolean; gadzet?: Gadzet; prezes?: TypPrezesa; bezUmowy?: boolean; derbyPrzedNami?: boolean; miejsceWKadrze?: boolean;
    /** Dawny zawodnik: co robi i jak nas wspomina. `rywal` gra w klubie, z którym mierzymy się w tym tygodniu. */
    dawny?: { los: LosDawnego | 'rywal' | 'dowolny'; uczucie: Uczucie };
    /** Kraj pracy trenera; `slabyJezyk` znaczy, że szatnia jeszcze go nie rozumie. */
    kraj?: Kraj; slabyJezyk?: boolean;
    /** Pierwszy i ostatni rok początku sezonu oraz pierwszy i ostatni tydzień sezonu. */
    lata?: [number, number]; tygodnie?: [number, number] };
  tytul: string;
  /** {z} i {z2} to zawodnicy, {rywal} to najbliższy przeciwnik, {klub} to nasz klub. */
  opis: string;
  wybory: [Wybor, Wybor] | [Wybor, Wybor, Wybor];
}

export const ZDARZENIA: readonly Zdarzenie[] = [
  /* ---------- Charaktery i szatnia, wszystkie ligi ---------- */
  {
    id: 'klotnia', poziomy: [8, 1], waga: 4, warunek: { bohater: 'skloceni', drugi: true },
    tytul: 'Awantura w szatni',
    opis: '{z} i {z2} znów się kłócą. Poszło o to, kto komu nie podał piłki. I o szampon.',
    wybory: [
      { tekst: 'Zamknij ich razem w magazynku', skutki: [{ typ: 'pogodz', szansa: 0.6 }, { typ: 'moraleZ', ile: -4 }, { typ: 'moraleZ2', ile: -4 }], epilog: 'Po godzinie wyszli. Policzyli przy okazji wszystkie pachołki.' },
      { tekst: 'Postaw całej drużynie obiad', skutki: [{ typ: 'saldo', ile: -150 }, { typ: 'pogodz', szansa: 0.4 }, { typ: 'morale', ile: 4 }], epilog: 'Schabowy łagodzi obyczaje. Kompot trochę mniej.' },
      { tekst: 'To dorośli ludzie, niech radzą sobie sami', skutki: [{ typ: 'morale', ile: -2 }], epilog: 'Radzą sobie tak, że trzeba wymienić drzwi do szatni.' },
    ],
  },
  {
    id: 'spoznialski', poziomy: [8, 1], waga: 2, warunek: { bohater: 'len' },
    tytul: 'Znowu zaspał',
    opis: '{z} spóźnił się na trening trzeci raz w tym miesiącu. Mówi, że budzik ma słabą formę.',
    wybory: [
      { tekst: 'Karne kółka wokół boiska', skutki: [{ typ: 'moraleZ', ile: -8 }, { typ: 'morale', ile: 3 }], epilog: 'Biegał do zmroku. Reszta drużyny liczyła okrążenia na głos.' },
      { tekst: 'Kup mu porządny budzik', skutki: [{ typ: 'saldo', ile: -40 }, { typ: 'moraleZ', ile: 8 }], epilog: 'Budzik ma dwa dzwonki i słychać go w sąsiedniej wsi.' },
    ],
  },
  {
    id: 'bojka', poziomy: [8, 1], waga: 2, warunek: { bohater: 'awanturnik' },
    tytul: 'Bójka po dyskotece',
    opis: '{z} wdał się w szarpaninę pod remizą. Twierdzi, że bronił honoru klubu. Honor klubu był wtedy w domu.',
    wybory: [
      { tekst: 'Odsuń go od drużyny na tydzień', skutki: [{ typ: 'nieobecny', tygodnie: 1 }, { typ: 'reputacja', ile: 2 }], epilog: 'Siedział w domu i pisał przeprosiny. Trzy zdania, dwa z błędami.' },
      { tekst: 'Zapłać za szkody i zamknij sprawę', skutki: [{ typ: 'saldo', ile: -200 }, { typ: 'moraleZ', ile: 8 }], epilog: 'Remiza dostała nową szybę. Lepszą niż poprzednia.' },
      { tekst: 'Stań po jego stronie', skutki: [{ typ: 'reputacja', ile: -3 }, { typ: 'morale', ile: 4 }], epilog: 'Drużyna doceniła. Sołtys nie.' },
    ],
  },
  {
    id: 'skladka', poziomy: [8, 1], waga: 2, warunek: { bohater: 'lider' },
    tytul: 'Pomysł lidera',
    opis: '{z} chce zorganizować dodatkowe spotkanie drużyny. Bez trenera, za to z listą spraw.',
    wybory: [
      { tekst: 'Niech rozmawiają', skutki: [{ typ: 'morale', ile: 6 }, { typ: 'pogodz', szansa: 0.3 }], epilog: 'Rozmawiali trzy godziny. Lista spraw skróciła się do ciepłej wody.' },
      { tekst: 'Zamiast tego dodatkowy trening', skutki: [{ typ: 'sila', ile: 1.5 }, { typ: 'moraleZ', ile: -8 }, { typ: 'kondycja', ile: -5 }], epilog: 'Potrenowali. Lista spraw wisi teraz na drzwiach trenera.' },
    ],
  },

  /* ---------- Niskie ligi ---------- */
  {
    id: 'wesele', poziomy: [8, 6], waga: 3, warunek: { mecz: 'dowolny', bohater: 'NA' },
    tytul: 'Wesele w dniu meczu',
    opis: '{z} ma w sobotę wesele. Własne. Pyta, czy musi być na meczu, bo teściowa już pyta, czy musi być na weselu.',
    wybory: [
      { tekst: 'Daj mu wolne i kup kwiaty', skutki: [{ typ: 'nieobecny', tygodnie: 1 }, { typ: 'moraleZ', ile: 15 }, { typ: 'saldo', ile: -60 }], epilog: 'Kwiaty stoją na głównym stole. Bigos dotarł do szatni.' },
      { tekst: 'Niech zagra, zdąży na oczepiny', skutki: [{ typ: 'moraleZ', ile: -18 }, { typ: 'morale', ile: 2 }], epilog: 'Przyjechał w garniturze. Korki miał w reklamówce.' },
      { tekst: 'Przenieś trening na poprawiny', skutki: [{ typ: 'morale', ile: 8 }, { typ: 'kondycja', ile: -10 }, { typ: 'nieobecny', tygodnie: 1 }], epilog: 'Frekwencja na treningu: rekordowa. Bieg wężykiem wychodził wszystkim.' },
    ],
  },
  {
    id: 'nocna', poziomy: [8, 6], waga: 3, warunek: { mecz: 'dowolny', bohater: 'BR' },
    tytul: 'Nocna zmiana w tartaku',
    opis: '{z} dostał nocną zmianę w tartaku. Skończy o szóstej rano, a do bramki stanie prosto z autobusu.',
    wybory: [
      { tekst: 'Zadzwoń do kierownika tartaku', skutki: [{ typ: 'saldo', ile: -100 }, { typ: 'moraleZ', ile: 6 }], epilog: 'Kierownik się zgodził. W zamian tartak ma reklamę na płocie i skrzynkę oranżady.' },
      { tekst: 'Niech odeśpi, zagra zmiennik', skutki: [{ typ: 'nieobecny', tygodnie: 1 }], epilog: 'Spał do czternastej. Podobno śnił mu się rzut karny.' },
    ],
  },
  {
    id: 'krowy', poziomy: [8, 7], waga: 3, warunek: { mecz: 'dom' },
    tytul: 'Krowy na boisku',
    opis: 'Osiem krów weszło na murawę i nie zamierza zejść. Dwie leżą w polu karnym. Sędzia pyta, czy to nasze.',
    wybory: [
      { tekst: 'Zapłać sołtysowi za naprawę płotu', skutki: [{ typ: 'saldo', ile: -250 }, { typ: 'reputacja', ile: 1 }], epilog: 'Płot stoi. Krowy patrzą przez niego z wyrzutem.' },
      { tekst: 'Zrób z tego atrakcję dla kibiców', skutki: [{ typ: 'frekwencja', mnoznik: 1.3 }, { typ: 'sila', ile: -1 }], epilog: 'Przyszły całe rodziny. Trawa jest krótka, ale miejscami zdradliwa.' },
    ],
  },
  {
    id: 'logo', poziomy: [8, 6], waga: 2,
    tytul: 'Logo na całych plecach',
    opis: 'Sponsor, hurtownia nawozów, chce logo na całych plecach koszulek. Numery proponuje przenieść na spodenki.',
    wybory: [
      { tekst: 'Zgódź się, pieniądze nie śmierdzą', skutki: [{ typ: 'saldo', ile: 700 }, { typ: 'morale', ile: -6 }, { typ: 'reputacja', ile: -1 }], epilog: 'Zawodnicy wyglądają jak worki. Hurtownia jest zachwycona.' },
      { tekst: 'Zaproponuj logo na rękawie', skutki: [{ typ: 'saldo', ile: 200 }], epilog: 'Kompromis: małe logo i duży kalendarz ścienny.' },
      { tekst: 'Odmów', skutki: [{ typ: 'morale', ile: 4 }], epilog: 'Koszulki zostają czyste. Przynajmniej do pierwszego wślizgu.' },
    ],
  },
  {
    id: 'lesniczy', poziomy: [8, 7], waga: 2, warunek: { mecz: 'dom' },
    tytul: 'Sędzia nie dojechał',
    opis: 'Sędzia utknął za kombajnem. Zastępstwo proponuje miejscowy leśniczy. Ma gwizdek i donośny głos.',
    wybory: [
      { tekst: 'Niech gwiżdże leśniczy', skutki: [{ typ: 'sila', ile: 2, szansa: 0.6 }, { typ: 'reputacja', ile: -2 }], epilog: 'Spalonych nie uznaje, bo w lesie nie ma linii.' },
      { tekst: 'Poślij po sędziego malucha', skutki: [{ typ: 'saldo', ile: -80 }, { typ: 'reputacja', ile: 1 }], epilog: 'Dojechał z kolanami pod brodą, ale na czas.' },
    ],
  },
  {
    id: 'brat', poziomy: [8, 6], waga: 2, warunek: { bohater: 'dowolny' },
    tytul: 'Brat też chce grać',
    opis: '{z} prosi o miejsce w kadrze dla brata. Mówi, że brat ma talent. Brat mówi, że ma czas.',
    wybory: [
      { tekst: 'Niech przyjdzie z butami', skutki: [{ typ: 'dolacza' }, { typ: 'moraleZ', ile: 12 }], epilog: 'Przyszedł. Buty miał pożyczone, ale prawie w dobrym rozmiarze.' },
      { tekst: 'Podziękuj, kadra jest pełna', skutki: [{ typ: 'moraleZ', ile: -10 }], epilog: 'Przy niedzielnym obiedzie było podobno cicho.' },
    ],
  },
  {
    id: 'kosiarka', poziomy: [8, 6], waga: 3, warunek: { mecz: 'dom' },
    tytul: 'Kosiarka padła w piątek',
    opis: 'Kosiarka zgasła na środku boiska. Połowa murawy jest krótka, a w drugiej gospodarz zgubił kota.',
    wybory: [
      { tekst: 'Wezwij mechanika', skutki: [{ typ: 'saldo', ile: -220 }], epilog: 'Naprawiona. Kot też się znalazł, zadowolony.' },
      { tekst: 'Pożycz kosę od sąsiada', skutki: [{ typ: 'kondycja', ile: -6 }, { typ: 'morale', ile: 3 }], epilog: 'Cała drużyna kosiła do zmroku. Trening siłowy zaliczony.' },
      { tekst: 'Graj na tym, co jest', skutki: [{ typ: 'sila', ile: -2 }], epilog: 'Piłka znikała w trawie. Rywalom też, tylko rzadziej.' },
    ],
  },
  {
    id: 'przelozenie', poziomy: [8, 6], waga: 2, warunek: { mecz: 'dowolny' },
    tytul: 'Rywal chce innej godziny',
    opis: 'Klub {rywal} prosi o przesunięcie meczu na niedzielę rano, bo połowa kadry ma żniwa u wujka.',
    wybory: [
      { tekst: 'Zgódź się po sąsiedzku', skutki: [{ typ: 'reputacja', ile: 3 }, { typ: 'frekwencja', mnoznik: 0.85 }], epilog: 'Przysłali worek ziemniaków w podziękowaniu.' },
      { tekst: 'Trzymaj się terminarza', skutki: [{ typ: 'sila', ile: 1.5 }, { typ: 'reputacja', ile: -2 }], epilog: 'Przyjechali prosto z pola. Dwóch w gumowcach.' },
    ],
  },
  {
    id: 'orkiestra', poziomy: [8, 6], waga: 2, warunek: { mecz: 'dom' },
    tytul: 'Orkiestra strażacka',
    opis: 'Kibice chcą zaprosić orkiestrę strażacką. Orkiestra zna trzy utwory, z czego dwa to marsze.',
    wybory: [
      { tekst: 'Zaproś i postaw im obiad', skutki: [{ typ: 'saldo', ile: -150 }, { typ: 'frekwencja', mnoznik: 1.35 }, { typ: 'morale', ile: 3 }], epilog: 'Po każdym strzale tusz. Po każdym pudle też, tylko ciszej.' },
      { tekst: 'Może innym razem', skutki: [{ typ: 'reputacja', ile: -1 }], epilog: 'Tuba została w remizie. Kapelmistrz pamięta.' },
    ],
  },
  {
    id: 'wiertarka', poziomy: [8, 6], waga: 3, warunek: { bohater: 'dowolny', drugi: true },
    tytul: 'Spór o wiertarkę',
    opis: '{z} pożyczył od kolegi, którym jest {z2}, wiertarkę. Oddał bez wiertła. Od wtorku nie podają sobie piłki.',
    wybory: [
      { tekst: 'Kup nowe wiertła z kasy klubu', skutki: [{ typ: 'saldo', ile: -40 }, { typ: 'moraleZ', ile: 5 }, { typ: 'moraleZ2', ile: 5 }], epilog: 'Zgoda. Wiertarka jest teraz wspólna i leży w szatni.' },
      { tekst: 'Niech rozwiążą to na treningu', skutki: [{ typ: 'moraleZ', ile: -10 }, { typ: 'moraleZ2', ile: -10 }, { typ: 'kondycja', ile: 4 }], epilog: 'Gierka treningowa miała tempo Ekstraklasy i kulturę targu.' },
      { tekst: 'Zawieś obu na tydzień', skutki: [{ typ: 'nieobecny', tygodnie: 1 }, { typ: 'morale', ile: 3 }], epilog: 'Reszta drużyny wreszcie może spokojnie wiercić.' },
    ],
  },
  {
    id: 'wywiad', poziomy: [8, 6], waga: 2,
    tytul: 'Wywiad dla gazety',
    opis: 'Gazeta „Głos Powiatu” prosi o wywiad. Będzie na stronie czwartej, między horoskopem a ceną żywca.',
    wybory: [
      { tekst: 'Obiecaj walkę do końca', skutki: [{ typ: 'reputacja', ile: 3 }, { typ: 'morale', ile: 2 }], epilog: 'Zdjęcie wyszło niewyraźne, ale nazwisko bez błędu.' },
      { tekst: 'Pochwal się, że nie macie konkurencji', skutki: [{ typ: 'reputacja', ile: 5 }, { typ: 'sila', ile: -1.5 }], epilog: 'Rywale powiesili wycinek w szatni.' },
      { tekst: 'Odmów, trener milczy', skutki: [{ typ: 'reputacja', ile: -1 }, { typ: 'kondycja', ile: 3 }], epilog: 'Na stronie czwartej jest przepis na sernik.' },
    ],
  },
  {
    id: 'ulewa', poziomy: [8, 6], waga: 2, warunek: { mecz: 'dom' },
    tytul: 'Ulewa zalała murawę',
    opis: 'Po nocnej ulewie na lewym skrzydle pływają kaczki. Trzy. Wyglądają na zadomowione.',
    wybory: [
      { tekst: 'Wypożycz pompę od strażaków', skutki: [{ typ: 'saldo', ile: -120 }], epilog: 'Wypompowane. Kaczki przeniosły się na parking.' },
      { tekst: 'Zagraj na boisku sąsiadów', skutki: [{ typ: 'bezDomu' }, { typ: 'frekwencja', mnoznik: 0.7 }], epilog: 'Boisko suche, ale bramki jakieś mniejsze.' },
      { tekst: 'Gramy, woda nie gryzie', skutki: [{ typ: 'kondycja', ile: -8 }, { typ: 'kontuzja', tygodnie: 2, szansa: 0.15 }], epilog: 'Wślizgi miały po piętnaście metrów.' },
    ],
  },
  {
    id: 'zagranica', poziomy: [8, 6], waga: 1.5, warunek: { bohater: 'najlepszy' },
    tytul: 'Praca za granicą',
    opis: '{z} dostał ofertę zbioru szparagów za granicą. Stawka godzinowa jest wyższa niż jego premia za sezon.',
    wybory: [
      { tekst: 'Dopłać mu, żeby został', skutki: [{ typ: 'saldo', ile: -600 }, { typ: 'moraleZ', ile: 15 }], epilog: 'Został. Szparagów i tak nie lubi.' },
      { tekst: 'Niech jedzie na miesiąc', skutki: [{ typ: 'nieobecny', tygodnie: 4 }, { typ: 'moraleZ', ile: 8 }], epilog: 'Przysłał pocztówkę. Na pocztówce szparag.' },
      { tekst: 'Zostawcie to jemu', skutki: [{ typ: 'odchodzi', szansa: 0.4 }], epilog: 'Długo stał na przystanku i myślał.' },
    ],
  },
  {
    id: 'siatki', poziomy: [8, 6], waga: 2, warunek: { mecz: 'dom' },
    tytul: 'Zniknęły siatki',
    opis: 'Ktoś ukradł siatki z obu bramek. Nad stawem podobno ktoś łowi bardzo skutecznie.',
    wybory: [
      { tekst: 'Kup nowe siatki', skutki: [{ typ: 'saldo', ile: -300 }], epilog: 'Nowe, białe, bez zapachu karpia.' },
      { tekst: 'Idź nad staw i porozmawiaj', skutki: [{ typ: 'reputacja', ile: 2, szansa: 0.7 }, { typ: 'saldo', ile: -300, szansa: 0.3 }], epilog: 'Rozmowa była krótka, a siatka mokra.' },
    ],
  },
  {
    id: 'szkola', poziomy: [8, 6], waga: 2,
    tytul: 'Trening ze szkołą',
    opis: 'Dyrektorka szkoły prosi o wspólny trening z dziećmi. Dzieci jest czterdzieści i wszystkie chcą strzelać karne.',
    wybory: [
      { tekst: 'Zaproś całą szkołę', skutki: [{ typ: 'reputacja', ile: 4 }, { typ: 'kondycja', ile: -6 }, { typ: 'frekwencja', mnoznik: 1.15 }], epilog: 'Bramkarz wpuścił trzydzieści osiem karnych. Twierdzi, że celowo.' },
      { tekst: 'Wyślij dwóch zawodników', skutki: [{ typ: 'reputacja', ile: 1 }], epilog: 'Wrócili z rysunkami i kaszlem.' },
      { tekst: 'Nie teraz, liczy się liga', skutki: [{ typ: 'reputacja', ile: -3 }, { typ: 'kondycja', ile: 3 }], epilog: 'Dyrektorka zapisała to w dzienniku.' },
    ],
  },

  /* ---------- Poziomy 5-1 ---------- */
  {
    id: 'telewizja', poziomy: [5, 1], waga: 3, warunek: { mecz: 'dom' },
    tytul: 'Telewizja chce poniedziałku',
    opis: 'Telewizja pokaże mecz z klubem {rywal}, jeśli zagramy w poniedziałek o 21:00. Wtedy, kiedy nikt normalny nie chodzi na mecze.',
    wybory: [
      { tekst: 'Zgódź się na transmisję', skutki: [{ typ: 'saldo', ile: 500 }, { typ: 'frekwencja', mnoznik: 0.7 }, { typ: 'reputacja', ile: 2 }], epilog: 'Kamera złapała trenera z kanapką. Już jest plakat.' },
      { tekst: 'Zostaw sobotę dla kibiców', skutki: [{ typ: 'frekwencja', mnoznik: 1.1 }, { typ: 'reputacja', ile: 1 }], epilog: 'Kibice wywiesili transparent z podziękowaniem i jednym błędem.' },
    ],
  },
  {
    id: 'premieRada', poziomy: [5, 1], waga: 3,
    tytul: 'Rada drużyny w sprawie premii',
    opis: 'Rada drużyny czeka pod gabinetem. Uważa, że premie są z zeszłej epoki. Przyniosła wykres.',
    wybory: [
      { tekst: 'Wypłać jednorazowy bonus', skutki: [{ typ: 'saldo', ile: -600 }, { typ: 'morale', ile: 10 }], epilog: 'Wykres został oprawiony i wisi w szatni.' },
      { tekst: 'Obiecaj rozmowę po sezonie', skutki: [{ typ: 'morale', ile: -5 }], epilog: 'Rada zapisała datę. Długopisem.' },
      { tekst: 'Pokaż im swój wykres', skutki: [{ typ: 'morale', ile: -10 }, { typ: 'sila', ile: 1, szansa: 0.4 }], epilog: 'Twój wykres był gorszy, ale miał kolory.' },
    ],
  },
  {
    id: 'media', poziomy: [5, 1], waga: 3, warunek: { bohater: 'najlepszy' },
    tytul: 'Nagłówek na pierwszej stronie',
    opis: 'Gazeta pisze, że {z} „przechodzi obok meczów”. {z} pyta, co to znaczy i kto to napisał.',
    wybory: [
      { tekst: 'Broń go na konferencji', skutki: [{ typ: 'moraleZ', ile: 12 }, { typ: 'reputacja', ile: -1 }], epilog: 'Konferencja trwała cztery minuty. Trzy o pogodzie.' },
      { tekst: 'Powiedz, że musi dać więcej', skutki: [{ typ: 'moraleZ', ile: -12 }, { typ: 'reputacja', ile: 2 }], epilog: 'Dziennikarze klaskali. {z} nie.' },
      { tekst: 'Zakaz czytania gazet w szatni', skutki: [{ typ: 'morale', ile: 3 }], epilog: 'Krzyżówki trzeba teraz rozwiązywać w autokarze.' },
    ],
  },
  {
    id: 'menadzer', poziomy: [5, 1], waga: 2, warunek: { bohater: 'najlepszy' },
    tytul: 'Agent z dwoma telefonami',
    opis: 'Agent, którego klientem jest {z}, dzwoni jednocześnie z dwóch telefonów. Na jednym prosi o podwyżkę, na drugim o szybką odpowiedź.',
    wybory: [
      { tekst: 'Zapłać premię lojalnościową', skutki: [{ typ: 'saldo', ile: -700 }, { typ: 'moraleZ', ile: 18 }], epilog: 'Agent kupił trzeci telefon.' },
      { tekst: 'Odłóż słuchawkę', skutki: [{ typ: 'moraleZ', ile: -15 }], epilog: 'Dzwonił jeszcze jedenaście razy.' },
    ],
  },
  {
    id: 'ultrasi', poziomy: [5, 1], waga: 2, warunek: { mecz: 'dom' },
    tytul: 'Oprawa kibiców',
    opis: 'Kibice przygotowali oprawę na całą trybunę. Potrzebują farby, folii i kogoś, kto podpisze zgodę.',
    wybory: [
      { tekst: 'Podpisz i dorzuć na farbę', skutki: [{ typ: 'saldo', ile: -300 }, { typ: 'frekwencja', mnoznik: 1.2 }, { typ: 'morale', ile: 6 }], epilog: 'Portret trenera wyszedł z trybuny jak żywy. Nos trochę większy.' },
      { tekst: 'Podpisz, ale bez pirotechniki', skutki: [{ typ: 'morale', ile: 3 }, { typ: 'frekwencja', mnoznik: 1.08 }], epilog: 'Zamiast rac były latarki. Też ładnie.' },
      { tekst: 'Odmów', skutki: [{ typ: 'frekwencja', mnoznik: 0.85 }, { typ: 'morale', ile: -4 }], epilog: 'Pierwsze piętnaście minut trybuna milczała. Potem też.' },
    ],
  },
  {
    id: 'murawa', poziomy: [5, 1], waga: 2, warunek: { mecz: 'dom' },
    tytul: 'Murawa jak po pikniku',
    opis: 'Na stadionie był koncert. Na murawie zostały ślady sceny, obcasów i jednego harmonisty.',
    wybory: [
      { tekst: 'Wymień zniszczone pasy trawy', skutki: [{ typ: 'saldo', ile: -500 }], epilog: 'Nowa trawa jest tak zielona, że wygląda na malowaną.' },
      { tekst: 'Graj długą piłką', skutki: [{ typ: 'sila', ile: -1.5 }], epilog: 'Piłka odbijała się od kolein w sobie znanym kierunku.' },
    ],
  },
  {
    id: 'reklama', poziomy: [5, 1], waga: 2, warunek: { bohater: 'najlepszy' },
    tytul: 'Reklama szamponu',
    opis: 'Producent szamponu chce, żeby {z} zagrał w reklamie. Zdjęcia trwają cały dzień, bo włosy muszą wyschnąć.',
    wybory: [
      { tekst: 'Zgoda, klub bierze połowę', skutki: [{ typ: 'saldo', ile: 600 }, { typ: 'moraleZ', ile: 6 }, { typ: 'sila', ile: -1 }], epilog: 'Hasło brzmi: „Pewny chwyt, lekki włos”.' },
      { tekst: 'Najpierw trening', skutki: [{ typ: 'moraleZ', ile: -7 }, { typ: 'kondycja', ile: 3 }], epilog: 'Do reklamy wzięli prezentera pogody.' },
    ],
  },
  {
    id: 'badania', poziomy: [5, 1], waga: 2, warunek: { bohater: 'dowolny' },
    tytul: 'Wyniki badań',
    opis: 'Lekarz mówi, że {z} jest na granicy przeciążenia. Pokazuje zdjęcie. Na zdjęciu widać kolano i niepokój.',
    wybory: [
      { tekst: 'Dwa tygodnie przerwy', skutki: [{ typ: 'nieobecny', tygodnie: 2 }, { typ: 'moraleZ', ile: 4 }], epilog: 'Odpoczywa. Kolano też.' },
      { tekst: 'Niech gra ostrożnie', skutki: [{ typ: 'kontuzja', tygodnie: 6, szansa: 0.3 }], epilog: 'Ostrożnie to pojęcie względne.' },
      { tekst: 'Opłać specjalistę', skutki: [{ typ: 'saldo', ile: -450 }, { typ: 'moraleZ', ile: 8 }], epilog: 'Specjalista miał inne zdjęcie i lepsze zdanie.' },
    ],
  },
  {
    id: 'sponsorKoszulki', poziomy: [5, 1], waga: 2,
    tytul: 'Nowy sponsor techniczny',
    opis: 'Firma odzieżowa proponuje stroje w kolorze „zgaszony łosoś”. Płaci od razu.',
    wybory: [
      { tekst: 'Weź pieniądze i łososia', skutki: [{ typ: 'saldo', ile: 900 }, { typ: 'morale', ile: -7 }, { typ: 'reputacja', ile: -2 }], epilog: 'Kapitan powiedział, że mama pochwaliła kolor. Nikt się nie zaśmiał.' },
      { tekst: 'Negocjuj barwy klubu', skutki: [{ typ: 'saldo', ile: 350 }, { typ: 'reputacja', ile: 2 }], epilog: 'Łosoś został na skarpetach bramkarza.' },
    ],
  },
  {
    id: 'miasto', poziomy: [5, 1], waga: 2,
    tytul: 'Wizyta w ratuszu',
    opis: 'Burmistrz chce zdjęcia z drużyną przed wyborami. W teczce ma projekt dotacji i flamaster.',
    wybory: [
      { tekst: 'Zdjęcie i uścisk dłoni', skutki: [{ typ: 'saldo', ile: 650 }, { typ: 'reputacja', ile: -2 }], epilog: 'Na plakacie burmistrz trzyma piłkę jak arbuza.' },
      { tekst: 'Klub nie robi polityki', skutki: [{ typ: 'reputacja', ile: 3 }], epilog: 'Teczka się zamknęła, ale kibice bili brawo.' },
    ],
  },
  {
    id: 'mlodziak', poziomy: [5, 1], waga: 2, warunek: { bohater: 'mlody' },
    tytul: 'Młody kupił samochód',
    opis: '{z} kupił sportowy samochód. Prawo jazdy planuje zrobić wiosną.',
    wybory: [
      { tekst: 'Porozmawiaj po ojcowsku', skutki: [{ typ: 'moraleZ', ile: 5 }, { typ: 'morale', ile: 1 }], epilog: 'Samochód stoi w garażu, przykryty kocem w groszki.' },
      { tekst: 'Kara finansowa', skutki: [{ typ: 'saldo', ile: 150 }, { typ: 'moraleZ', ile: -14 }], epilog: 'Zapłacił. Drobnymi.' },
    ],
  },
  {
    id: 'autokar', poziomy: [5, 1], waga: 2, warunek: { mecz: 'wyjazd' },
    tytul: 'Autokar stanął w polu',
    opis: 'W drodze na mecz z klubem {rywal} autokar zagotował się obok pola kapusty. Do stadionu 40 kilometrów.',
    wybory: [
      { tekst: 'Zamów taksówki', skutki: [{ typ: 'saldo', ile: -400 }], epilog: 'Jedenaście taksówek i jedna furgonetka z korkami.' },
      { tekst: 'Czekamy na pomoc drogową', skutki: [{ typ: 'kondycja', ile: -7 }, { typ: 'morale', ile: 3 }], epilog: 'Rozgrzewka odbyła się między rzędami kapusty.' },
    ],
  },
];

import type { Zdarzenie } from './zdarzenia.ts';

/**
 * Nawiązania do kultowych scen, afer i popkultury. To aluzje: bez prawdziwych nazwisk, klubów i marek.
 * Gra zaczyna się w 1998 roku, więc wydarzenia z KALENDARZA wypadają wtedy, kiedy wypadły naprawdę.
 */

/** Kuszenie. Kto się skusi, zostawia ślad w pewnym notesie, a za ślady kiedyś przychodzi rachunek. */
export const AFERY: readonly Zdarzenie[] = [
  {
    id: 'golibroda', poziomy: [8, 1], waga: 4, przerwa: 40, warunek: { mecz: 'dowolny' },
    tytul: 'Telefon od Golibrody',
    opis: 'Dzwoni człowiek, który strzyże pół ligi, a drugą połowę goli. „Sędzia na najbliższy mecz lubi, jak się o nim pamięta. Zanotować pana?”',
    wybory: [
      { tekst: 'Proszę zanotować', skutki: [{ typ: 'saldo', ile: -500 }, { typ: 'sila', ile: 4 }, { typ: 'slady' }], epilog: 'Golibroda zanotował. Pismo ma ładne, czytelne także dla prokuratora.' },
      { tekst: 'Dziękuję, strzygę się u żony', skutki: [], epilog: 'Golibroda się nie obraził. Powiedział, że zadzwoni, jak odrosną.' },
      { tekst: 'Zgłoś to na policję', skutki: [{ typ: 'zgloszenie' }, { typ: 'reputacja', ile: 5 }, { typ: 'sila', ile: -1.5 }], epilog: 'Dzielnicowy przyjął zgłoszenie. Sędziowie nagle przestali podawać rękę.' },
    ],
  },
  {
    id: 'walizka', poziomy: [8, 1], waga: 3, przerwa: 40, warunek: { mecz: 'dowolny', tygodnie: [20, 25] },
    tytul: 'Walizka od życzliwych',
    opis: 'Na parkingu czeka pan z walizką. Jego klub bardzo by chciał, żebyście przegrali najbliższy mecz. „Jedna niedziela, trenerze. Cuda się zdarzają”.',
    wybory: [
      { tekst: 'Weź walizkę', skutki: [{ typ: 'saldo', ile: 1500 }, { typ: 'sila', ile: -7 }, { typ: 'morale', ile: -5 }, { typ: 'slady' }], epilog: 'Walizka była ciężka. Sumienie też, ale tego nie zaksięgowano.' },
      { tekst: 'Pogoń go', skutki: [{ typ: 'morale', ile: 3 }], epilog: 'Pan odjechał z walizką. Cud w tę niedzielę odwołano.' },
      { tekst: 'Opowiedz o wszystkim gazecie', skutki: [{ typ: 'zgloszenie' }, { typ: 'kibice', ile: 7 }, { typ: 'zaufanie', ile: -6 }], epilog: 'Gazeta dała to na pierwszą stronę. Prezes wolałby o wyniku pokazu kur.' },
    ],
  },
  {
    id: 'obstawianie', poziomy: [6, 1], waga: 2, przerwa: 60, warunek: { bohater: 'dowolny', mecz: 'dowolny', lata: [2003, 2100] },
    tytul: 'Kupon pod ochraniaczem',
    opis: 'Z getra zawodnika {z} wypadł kupon. Postawił na mecz własnej drużyny. Kursy z Azji, długopis z banku.',
    wybory: [
      { tekst: 'Zawieś go i zgłoś sprawę', skutki: [{ typ: 'nieobecny', tygodnie: 5 }, { typ: 'zgloszenie' }, { typ: 'reputacja', ile: 4 }], epilog: 'Zawieszony. Kupon i tak był przegrany.' },
      { tekst: 'Podrzyj kupon i udaj, że to paragon', skutki: [{ typ: 'moraleZ', ile: 8 }, { typ: 'slady' }], epilog: 'Paragon poszedł do kosza. Kosz widział już wszystko.' },
      { tekst: 'Ukarz go po cichu', skutki: [{ typ: 'saldo', ile: 250 }, { typ: 'moraleZ', ile: -20 }, { typ: 'morale', ile: -2 }], epilog: 'Kara wpłynęła do kasy. Szatnia i tak wie.' },
    ],
  },
];

/** Przychodzi tylko do tych, którzy zostawili ślady. */
export const SLEDZTWO: Zdarzenie = {
  id: 'sledztwo', poziomy: [8, 1], waga: 1,
  tytul: 'Szósta rano, pukanie do drzwi',
  opis: 'Prokuratura znalazła notes Golibrody. Obok przepisu na bigos jest tam nazwa: {klub}. Pan w długim płaszczu pyta, czy coś to Panu mówi.',
  wybory: [
    { tekst: 'Przyznaj się i opowiedz wszystko', skutki: [{ typ: 'wyrok', punkty: 3 }, { typ: 'umorzenie' }], epilog: 'Zeznania trwały dwa dni. Protokolant prosił o autograf.' },
    { tekst: 'Notes? Jaki notes?', skutki: [{ typ: 'wyrok', punkty: 9, szansa: 0.5 }, { typ: 'umorzenie' }], epilog: 'Nic Pan nie wiedział, nikogo nie znał i nie miał telefonu. Sąd słuchał z uwagą.' },
    { tekst: 'Wynajmij drogiego mecenasa', skutki: [{ typ: 'saldo', ile: -1200 }, { typ: 'wyrok', punkty: 6, szansa: 0.4 }, { typ: 'umorzenie' }], epilog: 'Mecenas mówił cztery godziny. Bigos uznano za okoliczność łagodzącą.' },
  ],
};

/** Raz w karierze, w swoim roku i w swojej porze. */
export const KALENDARZ: readonly Zdarzenie[] = [
  {
    id: 'blond', poziomy: [8, 1], waga: 1, warunek: { lata: [1998, 1998], tygodnie: [0, 5] },
    tytul: 'Cała drużyna na blond',
    opis: 'Na mundialu pewna reprezentacja wyszła na boisko z jednakowo żółtymi głowami. Szatnia kupiła wodę utlenioną. Brakuje tylko Pana zgody i ręczników.',
    wybory: [
      { tekst: 'Farbujemy się wszyscy, ja pierwszy', skutki: [{ typ: 'morale', ile: 7 }, { typ: 'kibice', ile: 4 }, { typ: 'zaufanie', ile: -3 }], epilog: 'Z daleka wyglądacie jak pole rzepaku. Sędzia nie odróżnia nikogo od nikogo.' },
      { tekst: 'Włosy zostają, biegać trzeba', skutki: [{ typ: 'kondycja', ile: 4 }, { typ: 'morale', ile: -3 }], epilog: 'Wodę utlenioną dostał kierownik. Zrobił sobie wąsy.' },
    ],
  },
  {
    id: 'zacmienie', poziomy: [8, 1], waga: 1, warunek: { lata: [1999, 1999], tygodnie: [0, 2] },
    tytul: 'Zaćmienie Słońca',
    opis: 'W środku treningu robi się ciemno. Kury poszły spać, bramkarz też. Sołtys rozdaje szkiełka do spawania.',
    wybory: [
      { tekst: 'Przerwij trening, takie coś widzi się raz', skutki: [{ typ: 'morale', ile: 6 }, { typ: 'kondycja', ile: -2 }], epilog: 'Drużyna patrzyła w niebo. Pierwszy raz nie z powodu strzału naszego napastnika.' },
      { tekst: 'Gramy dalej, sędzia też nic nie widzi', skutki: [{ typ: 'kondycja', ile: 5 }, { typ: 'morale', ile: -2 }], epilog: 'Trening po ciemku. Dwa zderzenia i jedna piękna asysta.' },
    ],
  },
  {
    id: 'pluskwa', poziomy: [8, 1], waga: 1, warunek: { lata: [1999, 1999], tygodnie: [12, 15] },
    tytul: 'Pluskwa milenijna',
    opis: 'Prezes czytał, że w Nowy Rok staną wszystkie komputery. Klub ma jeden i służy do pasjansa, ale strach jest.',
    wybory: [
      { tekst: 'Kup agregat, świeczki i konserwy', skutki: [{ typ: 'saldo', ile: -250 }, { typ: 'zaufanie', ile: 7 }], epilog: 'Północ minęła, światło się świeci. Konserwy starczą do następnego tysiąclecia.' },
      { tekst: 'Przepisz tabelę do zeszytu', skutki: [{ typ: 'morale', ile: 2 }], epilog: 'Zeszyt przetrwał rok dwutysięczny bez aktualizacji.' },
      { tekst: 'Powiedz prezesowi, że to bzdura', skutki: [{ typ: 'zaufanie', ile: -4 }, { typ: 'kibice', ile: 4 }], epilog: 'Miał Pan rację. Prezes do dziś tego nie wybaczył.' },
    ],
  },
  {
    id: 'szwagier', poziomy: [8, 1], waga: 1, warunek: { lata: [2000, 2001], tygodnie: [17, 24], bohater: 'dowolny' },
    tytul: 'Wielki Szwagier',
    opis: 'Cała Polska ogląda ludzi zamkniętych w domu z kamerami. {z} dostał zaproszenie na casting. Mówi, że w szatni ma to samo, tylko bez kamer.',
    wybory: [
      { tekst: 'Niech jedzie po sławę', skutki: [{ typ: 'nieobecny', tygodnie: 2 }, { typ: 'kibice', ile: 7 }, { typ: 'moraleZ', ile: 12 }], epilog: 'Odpadł w pierwszym odcinku. Poszło o to, kto zmywa.' },
      { tekst: 'Zostaje, mamy ligę', skutki: [{ typ: 'moraleZ', ile: -8 }], epilog: 'Został. Codziennie o ósmej zwierza się wieszakowi w szatni.' },
      { tekst: 'Wstaw kamerę do szatni', skutki: [{ typ: 'saldo', ile: 500 }, { typ: 'morale', ile: -5 }], epilog: 'Kablówka kupiła trzy odcinki. W dwóch ktoś szuka skarpety.' },
    ],
  },
  {
    id: 'skoczek', poziomy: [8, 1], waga: 1, warunek: { lata: [2001, 2003], tygodnie: [12, 16] },
    tytul: 'Wszyscy patrzą na skoki',
    opis: 'W niedzielę kraj siada przed telewizorem i dmucha pod narty. Na sparing przyszedł tylko pies. Kierownik proponuje nową dietę: bułka i banan.',
    wybory: [
      { tekst: 'Wprowadź bułkę z bananem', skutki: [{ typ: 'saldo', ile: -120 }, { typ: 'kondycja', ile: 6 }], epilog: 'Drużyna lżejsza. Obrońca wyskoczył do główki i wylądował telemarkiem.' },
      { tekst: 'Ustaw telewizor w klubie i zaproś kibiców', skutki: [{ typ: 'kibice', ile: 8 }, { typ: 'kondycja', ile: -3 }], epilog: 'Sto osób dmuchało razem. Wywietrzyło nawet szatnię.' },
    ],
  },
  {
    id: 'hymn', poziomy: [8, 1], waga: 1, warunek: { lata: [2002, 2002], tygodnie: [0, 3] },
    tytul: 'Hymn po swojemu',
    opis: 'Po letnich mistrzostwach każdy chce śpiewać hymn wolno i z uczuciem. Zgłosiła się bratanica wójta. Wersja trwa jedenaście minut.',
    wybory: [
      { tekst: 'Niech śpiewa, wójt się ucieszy', skutki: [{ typ: 'saldo', ile: 400 }, { typ: 'kondycja', ile: -4 }, { typ: 'kibice', ile: -3 }], epilog: 'Zawodnicy ostygli przy drugiej zwrotce. Wójt płakał, reszta też.' },
      { tekst: 'Puść z kasety', skutki: [{ typ: 'kibice', ile: 3 }], epilog: 'Kaseta się wciągnęła. Wyszło jeszcze wolniej.' },
    ],
  },
  {
    id: 'trojkat', poziomy: [8, 1], waga: 1, warunek: { lata: [2002, 2002], tygodnie: [4, 9], bohater: 'NA' },
    tytul: 'Trójkąt nad czołem',
    opis: 'Król strzelców mundialu ogolił głowę i zostawił z przodu mały trójkąt. {z} wrócił od fryzjera z tym samym. Mówi, że to przez to padały gole.',
    wybory: [
      { tekst: 'Wygląda okropnie, ale niech strzela', skutki: [{ typ: 'moraleZ', ile: 10 }, { typ: 'kibice', ile: 3 }], epilog: 'Pół podstawówki ma trójkąty. Dyrektorka chce z Panem porozmawiać.' },
      { tekst: 'Resztę też do golenia', skutki: [{ typ: 'moraleZ', ile: -7 }, { typ: 'reputacja', ile: 2 }], epilog: 'Ogolony na zero. W główkach piłka ma teraz mniejsze tarcie.' },
    ],
  },
  {
    id: 'piekny', poziomy: [8, 1], waga: 1, warunek: { lata: [2003, 2003], tygodnie: [0, 5], bohater: 'najlepszy' },
    tytul: 'Najpiękniejszy transfer lata',
    opis: 'Najprzystojniejszy piłkarz świata zmienił klub i sprzedał milion koszulek. {z} przyszedł w opasce na włosach i z propozycją: jego twarz na kubkach.',
    wybory: [
      { tekst: 'Zamów sto kubków', skutki: [{ typ: 'saldo', ile: -150 }, { typ: 'saldo', ile: 450, szansa: 0.6 }, { typ: 'moraleZ', ile: 8 }], epilog: 'Kubki poszły głównie do rodziny. Rodzina jest na szczęście duża.' },
      { tekst: 'Zamów sto kubków z herbem', skutki: [{ typ: 'saldo', ile: 200 }, { typ: 'kibice', ile: 3 }, { typ: 'moraleZ', ile: -4 }], epilog: 'Herb się nie obraża i nie zmienia fryzury.' },
      { tekst: 'Opaska zostaje w szatni', skutki: [{ typ: 'moraleZ', ile: -7 }, { typ: 'sila', ile: 1 }], epilog: 'Bez opaski włosy wpadają mu w oczy. Podaje na słuch.' },
    ],
  },
  {
    id: 'grecja', poziomy: [8, 1], waga: 1, warunek: { lata: [2004, 2004], tygodnie: [0, 5] },
    tytul: 'Mistrzowie jednej bramki',
    opis: 'Mistrzem Europy została drużyna, na którą nikt nie stawiał. Obrona, rzut rożny, główka i do domu. Szatnia prosi, żeby grać tak samo. Do domu też.',
    wybory: [
      { tekst: 'Mur, rożny, główka', skutki: [{ typ: 'sila', ile: 1.5 }, { typ: 'kibice', ile: -4 }], epilog: 'Widzowie zasypiają około trzydziestej minuty. Rywale też.' },
      { tekst: 'Tańczymy zorbę na rozgrzewce', skutki: [{ typ: 'morale', ile: 6 }, { typ: 'kondycja', ile: -2 }], epilog: 'Trzech pomyliło kroki, jeden pomylił drużynę.' },
    ],
  },
  {
    id: 'taniec', poziomy: [8, 1], waga: 1, warunek: { lata: [2005, 2005], tygodnie: [0, 4], bohater: 'BR' },
    tytul: 'Taniec na linii',
    opis: 'Po majowym finale, w którym od 0:3 zrobiło się 3:3, {z} macha w bramce rękami i nogami przy każdym karnym. Twierdzi, że to działa w każdym języku.',
    wybory: [
      { tekst: 'Niech tańczy', skutki: [{ typ: 'moraleZ', ile: 12 }, { typ: 'kibice', ile: 5 }, { typ: 'kontuzja', tygodnie: 1, szansa: 0.15 }], epilog: 'Tańczy. Dom kultury zapisał go do sekcji ludowej.' },
      { tekst: 'Bramkarz ma stać', skutki: [{ typ: 'moraleZ', ile: -6 }, { typ: 'sila', ile: 1 }], epilog: 'Stoi. Tylko stopa mu chodzi.' },
    ],
  },
  {
    id: 'glowka', poziomy: [8, 1], waga: 1, warunek: { lata: [2006, 2006], tygodnie: [0, 5], bohater: 'najlepszy' },
    tytul: 'Główka bez piłki',
    opis: 'Cały świat widział, jak wielki mistrz kończy karierę uderzeniem głową w tors rywala. {z} ćwiczy to na manekinie. Manekin prosi o zmianę.',
    wybory: [
      { tekst: 'Wytłumacz, że nie o tę główkę chodzi', skutki: [{ typ: 'moraleZ', ile: -3 }, { typ: 'reputacja', ile: 2 }], epilog: 'Zrozumiał. Przeprosił manekina.' },
      { tekst: 'Zostaw, technika jest niezła', skutki: [{ typ: 'moraleZ', ile: 7 }, { typ: 'sila', ile: 1 }, { typ: 'reputacja', ile: -2 }], epilog: 'Rywale zaczęli podchodzić do niego bokiem.' },
    ],
  },
  {
    id: 'mistrzostwa', poziomy: [8, 1], waga: 1, warunek: { lata: [2006, 2006], tygodnie: [21, 24] },
    tytul: 'Dostaliśmy mistrzostwa!',
    opis: 'Europa oddała nam i sąsiadom wielki turniej. Wójt już widzi u nas ośrodek dla reprezentacji. Na razie jest tu łąka i tabliczka.',
    wybory: [
      { tekst: 'Zgłoś boisko jako bazę treningową', skutki: [{ typ: 'saldo', ile: -300 }, { typ: 'reputacja', ile: 5 }, { typ: 'zaufanie', ile: 4 }], epilog: 'Komisja obejrzała łąkę. Zapisała: „dużo tlenu”.' },
      { tekst: 'Sprzedawaj koszulki z bocianem', skutki: [{ typ: 'saldo', ile: 450, szansa: 0.7 }, { typ: 'kibice', ile: 3 }], epilog: 'Bocian wyszedł podobny do kury. Tym lepiej się sprzedawał.' },
      { tekst: 'Zapytaj, kto wybuduje autostradę', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'zaufanie', ile: -3 }], epilog: 'Pytanie pozostało bez odpowiedzi, droga bez asfaltu.' },
    ],
  },
  {
    id: 'poslizg', poziomy: [8, 1], waga: 1, warunek: { lata: [2007, 2007], tygodnie: [20, 25], bohater: 'OB' },
    tytul: 'Poślizg w finale',
    opis: 'W finale wielkiego pucharu kapitan podbiegł do decydującego karnego i pojechał jak na lodzie. {z} oglądał to z całą szatnią i od wczoraj nie chce chodzić po mokrym.',
    wybory: [
      { tekst: 'Kup mu nowe, długie korki', skutki: [{ typ: 'saldo', ile: -180 }, { typ: 'moraleZ', ile: 8 }], epilog: 'Trzyma się murawy tak mocno, że zabiera ją do domu.' },
      { tekst: 'Każdy strzela po dziesięć karnych w deszczu', skutki: [{ typ: 'sila', ile: 1.5 }, { typ: 'kondycja', ile: -4 }], epilog: 'Czterdzieści goli, sześć siniaków i jedna piłka w rzece.' },
    ],
  },
  {
    id: 'doliczony', poziomy: [8, 1], waga: 1, warunek: { lata: [2008, 2008], tygodnie: [0, 5] },
    tytul: 'Karny w ostatniej minucie',
    opis: 'Na mistrzostwach angielski sędzia podyktował przeciw nam karnego w doliczonym czasie. Cały kraj się wściekł. Nasz sędzia okręgowy też jest łysy i boi się przyjechać.',
    wybory: [
      { tekst: 'Przywitaj go chlebem i solą', skutki: [{ typ: 'reputacja', ile: 5 }, { typ: 'kibice', ile: -3 }], epilog: 'Sędzia zjadł, podziękował i nie gwizdnął ani razu. Miał pełne usta.' },
      { tekst: 'Daj kibicom wygwizdać się za wszystkie czasy', skutki: [{ typ: 'kibice', ile: 7 }, { typ: 'reputacja', ile: -3 }], epilog: 'Gwizdali dziewięćdziesiąt minut. I doliczony czas, oczywiście.' },
    ],
  },
  {
    id: 'prezentacja', poziomy: [8, 1], waga: 1, warunek: { lata: [2009, 2009], tygodnie: [0, 4], bohater: 'dowolny' },
    tytul: 'Osiemdziesiąt tysięcy na trybunach',
    opis: 'W Hiszpanii pełny stadion przyszedł popatrzeć, jak najdroższy piłkarz świata podbija piłkę. Prezes chce tak samo pokazać kibicom zawodnika {z}. Gra u nas, ale nikt go nie prezentował.',
    wybory: [
      { tekst: 'Czerwony dywan i mikrofon', skutki: [{ typ: 'saldo', ile: -200 }, { typ: 'kibice', ile: 7 }, { typ: 'moraleZ', ile: 10 }], epilog: 'Przyszło dwadzieścia osób i listonosz. Listonosz miał polecony.' },
      { tekst: 'Wystarczy kartka na tablicy', skutki: [{ typ: 'zaufanie', ile: -2 }, { typ: 'moraleZ', ile: 2 }], epilog: 'Na kartce był błąd w nazwisku. Teraz pyta o niego inny klub.' },
    ],
  },
  {
    id: 'trabki', poziomy: [8, 1], waga: 1, warunek: { lata: [2010, 2010], tygodnie: [0, 5] },
    tytul: 'Trąbki i ośmiornica',
    opis: 'Kibice przywieźli z hurtowni pięćdziesiąt trąbek, które brzmią jak rój szerszeni. Kierownik trzyma w akwarium ośmiornicę. Podobno typuje wyniki.',
    wybory: [
      { tekst: 'Trąbcie, ile sił', skutki: [{ typ: 'kibice', ile: 9 }, { typ: 'morale', ile: -3 }], epilog: 'Nikt nie słyszał trenera. Niektórzy uznali to za poprawę.' },
      { tekst: 'Zapytaj ośmiornicę o skład', skutki: [{ typ: 'sila', ile: 2, szansa: 0.5 }, { typ: 'sila', ile: -1, szansa: 0.5 }], epilog: 'Ośmiornica wskazała ośmiu zawodników. Na więcej zabrakło ramion.' },
      { tekst: 'Zakaz trąbek, kalmar do morza', skutki: [{ typ: 'kibice', ile: -6 }, { typ: 'kondycja', ile: 4 }], epilog: 'Cisza. Słychać było nawet, co sędzia myśli.' },
    ],
  },
  {
    id: 'zawszeja', poziomy: [8, 1], waga: 1, warunek: { lata: [2011, 2011], tygodnie: [8, 11], bohater: 'NA' },
    tytul: 'Dlaczego zawsze ja?',
    opis: '{z} odpalał w łazience fajerwerki i trzeba było wzywać strażaków. Na trening przyszedł w koszulce z pytaniem, dlaczego to zawsze on.',
    wybory: [
      { tekst: 'Zapłać za łazienkę i niech strzela gole', skutki: [{ typ: 'saldo', ile: -250 }, { typ: 'moraleZ', ile: 12 }, { typ: 'kibice', ile: 4 }], epilog: 'Strażacy prosili o koszulkę. Rozmiar uniwersalny, zapach dymu.' },
      { tekst: 'Remontuje łazienkę sam', skutki: [{ typ: 'moraleZ', ile: -8 }, { typ: 'zaufanie', ile: 4 }], epilog: 'Położył płytki krzywo, ale z charakterem.' },
      { tekst: 'Odpowiedz mu na pytanie, punkt po punkcie', skutki: [{ typ: 'morale', ile: 4 }, { typ: 'moraleZ', ile: -4 }], epilog: 'Lista miała dwie strony. Drużyna dopisała trzecią.' },
    ],
  },
  {
    id: 'dach', poziomy: [8, 1], waga: 1, warunek: { lata: [2012, 2012], tygodnie: [8, 11] },
    tytul: 'Basen Powiatowy',
    opis: 'W stolicy mecz odwołali, bo leje, a dachu nikt nie zamknął. U nas pada tak samo, tylko dachu nie ma. Kibic wbiegł na murawę i płynie kraulem.',
    wybory: [
      { tekst: 'Wpuść chętnych i sprzedawaj bilety na basen', skutki: [{ typ: 'saldo', ile: 350 }, { typ: 'kibice', ile: 7 }, { typ: 'kondycja', ile: -3 }], epilog: 'Rekord na sto metrów stylem dowolnym należy do kreta.' },
      { tekst: 'Osusz boisko wiadrami', skutki: [{ typ: 'kondycja', ile: -6 }, { typ: 'morale', ile: 5 }], epilog: 'Wynieśli czterysta wiader. Potem znów zaczęło padać.' },
    ],
  },
  {
    id: 'konik', poziomy: [8, 1], waga: 1, warunek: { lata: [2012, 2012], tygodnie: [12, 16] },
    tytul: 'Taniec na niewidzialnym koniu',
    opis: 'Miliard ludzi obejrzało, jak elegancki pan z Azji jeździ na koniu, którego nie ma. Drużyna chce tak świętować gole. Sołtys, właściciel jedynego konia, poczuł się pominięty.',
    wybory: [
      { tekst: 'Cała drużyna kłusem', skutki: [{ typ: 'morale', ile: 6 }, { typ: 'kibice', ile: 4 }, { typ: 'kondycja', ile: -2 }], epilog: 'Nagranie obejrzało czterysta osób. Tyle nie przychodzi na mecz.' },
      { tekst: 'Zaproś prawdziwego konia', skutki: [{ typ: 'kibice', ile: 6 }, { typ: 'saldo', ile: -120 }], epilog: 'Koń zjadł narożnik boiska i chorągiewkę. Rożny bijemy na oko.' },
    ],
  },
  {
    id: 'nowyautokar', poziomy: [8, 1], waga: 1, warunek: { lata: [2013, 2013], tygodnie: [8, 13] },
    tytul: 'Autokar nie cofa',
    opis: 'Nowy selektor podobno nie pozwala, żeby autokar z drużyną cofał, bo to przynosi pecha. Nasz kierowca wjechał w ślepą uliczkę i czeka na decyzję.',
    wybory: [
      { tekst: 'Zawracamy przez pole', skutki: [{ typ: 'sila', ile: 1.5 }, { typ: 'saldo', ile: -150 }], epilog: 'Rolnik wystawił rachunek za buraki. Ale nie cofaliśmy.' },
      { tekst: 'Pchamy na piechotę, przodem', skutki: [{ typ: 'kondycja', ile: -4 }, { typ: 'morale', ile: 7 }], epilog: 'Nic tak nie łączy ludzi jak cztery tony i lekki spadek terenu.' },
      { tekst: 'Wrzuć wsteczny, człowieku', skutki: [{ typ: 'kondycja', ile: 3 }, { typ: 'morale', ile: -3 }], epilog: 'Cofnął. Od razu zgasło radio i wszyscy spojrzeli na Pana.' },
    ],
  },
  {
    id: 'ugryzienie', poziomy: [8, 1], waga: 1, warunek: { lata: [2014, 2014], tygodnie: [0, 5], bohater: 'NA' },
    tytul: 'Napastnik głodny gry',
    opis: 'Tego lata cały świat mówi o napastniku, który ugryzł obrońcę. Na treningu {z} też zostawił ślad zębów. Tłumaczy, że upadł zębami do przodu.',
    wybory: [
      { tekst: 'Kup mu kaganiec, żartem', skutki: [{ typ: 'morale', ile: 5 }, { typ: 'moraleZ', ile: -8 }], epilog: 'Kaganiec wisi w szatni. Pasuje na bramkarza.' },
      { tekst: 'Porządny obiad przed każdym treningiem', skutki: [{ typ: 'saldo', ile: -200 }, { typ: 'moraleZ', ile: 6 }, { typ: 'kondycja', ile: 3 }], epilog: 'Schabowy rozwiązał problem. Obrońcy odetchnęli.' },
    ],
  },
  {
    id: 'bajka', poziomy: [8, 1], waga: 1, warunek: { lata: [2015, 2015], tygodnie: [22, 25] },
    tytul: 'Bajka z wysp',
    opis: 'Klub, na który nikt nie stawiał, został mistrzem najbogatszej ligi świata. Kurs był pięć tysięcy do jednego. Szatnia patrzy na Pana i czeka.',
    wybory: [
      { tekst: '„Panowie, to możemy być my”', skutki: [{ typ: 'morale', ile: 9 }, { typ: 'zaufanie', ile: -2 }], epilog: 'Obiecał im Pan pizzę za czyste konto. Bramkarz pyta, czy z ananasem.' },
      { tekst: '„To zdarza się raz na sto lat”', skutki: [{ typ: 'sila', ile: 1 }, { typ: 'morale', ile: -2 }], epilog: 'Ktoś policzył, że to by było w sam raz.' },
    ],
  },
  {
    id: 'potworki', poziomy: [8, 1], waga: 1, warunek: { lata: [2016, 2016], tygodnie: [0, 5], bohater: 'mlody' },
    tytul: 'Potworki na murawie',
    opis: 'Cały świat chodzi z telefonem i łapie stworki, których nie ma. Najrzadszy siedzi w naszym polu karnym. {z} wbiegł po niego w trakcie sparingu, za nim trzydzieści obcych osób.',
    wybory: [
      { tekst: 'Sprzedawaj wejściówki łowcom', skutki: [{ typ: 'saldo', ile: 350 }, { typ: 'kondycja', ile: -4 }], epilog: 'Pierwszy komplet na trybunach w historii. Nikt nie patrzył na boisko.' },
      { tekst: 'Niech biega za stworkami, byle biegał', skutki: [{ typ: 'kondycja', ile: 5 }, { typ: 'moraleZ', ile: 7 }], epilog: 'Zrobił osiemnaście kilometrów i złapał trzy myszy. Jedną prawdziwą.' },
    ],
  },
  {
    id: 'powtorka', poziomy: [8, 1], waga: 1, warunek: { lata: [2017, 2017], tygodnie: [3, 11] },
    tytul: 'Sędzia chce obejrzeć powtórkę',
    opis: 'Wielkie ligi mają wozy z monitorami. Nasz sędzia też chce sprawdzać sporne sytuacje. Syn kierownika nagrywa telefonem, ale głównie siebie.',
    wybory: [
      { tekst: 'Ustaw telewizor przy linii', skutki: [{ typ: 'saldo', ile: -350 }, { typ: 'reputacja', ile: 5 }, { typ: 'kibice', ile: -2 }], epilog: 'Sędzia oglądał powtórkę kwadrans. Potem prognozę pogody.' },
      { tekst: 'Sędzia ma dwoje oczu, wystarczy', skutki: [{ typ: 'kibice', ile: 5 }], epilog: 'Dwoje oczu, w tym jedno na zegarku.' },
    ],
  },
  {
    id: 'turlanie', poziomy: [8, 1], waga: 1, warunek: { lata: [2018, 2018], tygodnie: [0, 5], bohater: 'dowolny' },
    tytul: 'Wielkie turlanie',
    opis: 'Najdroższy piłkarz świata po faulu turlał się przez pół boiska. Dzieci w gminie robią zawody. {z} trafił dziś z koła środkowego aż do rowu.',
    wybory: [
      { tekst: 'Doszlifuj technikę, będą karne', skutki: [{ typ: 'sila', ile: 1.5 }, { typ: 'reputacja', ile: -4 }], epilog: 'Sędzia dał żółtą kartkę i ocenę: dziewięć i pół.' },
      { tekst: 'Kto się turla, ten wałkuje boisko', skutki: [{ typ: 'reputacja', ile: 4 }, { typ: 'moraleZ', ile: -4 }], epilog: 'Murawa jeszcze nigdy nie była taka równa.' },
      { tekst: 'Zrób festyn: turlanie o puchar sołtysa', skutki: [{ typ: 'kibice', ile: 7 }, { typ: 'kondycja', ile: -3 }], epilog: 'Wygrała babcia bramkarza, pod górę.' },
    ],
  },
  {
    id: 'karton', poziomy: [8, 1], waga: 1, warunek: { lata: [2019, 2019], tygodnie: [16, 19] },
    tytul: 'Kibice z kartonu',
    opis: 'Cały kraj siedzi w domach, a na trybuny nie wolno wpuszczać ludzi. Kierownik proponuje, żeby kibice przysłali swoje zdjęcia. Wytniemy ich z kartonu i posadzimy na ławkach.',
    wybory: [
      { tekst: 'Karton za dwadzieścia złotych', skutki: [{ typ: 'saldo', ile: 300 }, { typ: 'kibice', ile: 7 }, { typ: 'frekwencja', mnoznik: 0.5 }], epilog: 'Komplet. Po deszczu publiczność trochę zmiękła.' },
      { tekst: 'Rozwieź kibicom zakupy klubowym busem', skutki: [{ typ: 'saldo', ile: -200 }, { typ: 'kibice', ile: 10 }, { typ: 'reputacja', ile: 4 }, { typ: 'frekwencja', mnoznik: 0.5 }], epilog: 'Obrońca zna teraz listę zakupów każdej babci w gminie.' },
      { tekst: 'Trenujcie w domu, przez kamerkę', skutki: [{ typ: 'kondycja', ile: 4 }, { typ: 'morale', ile: -3 }, { typ: 'frekwencja', mnoznik: 0.5 }], epilog: 'Bramkarz obronił kanapę. Napastnik miał wyłączony mikrofon i nikt nie narzekał.' },
    ],
  },
  {
    id: 'superliga', poziomy: [8, 1], waga: 1, warunek: { lata: [2020, 2020], tygodnie: [17, 20] },
    tytul: 'Superliga Gminna',
    opis: 'Dwanaście najbogatszych klubów założyło własną ligę bez spadków. Wytrzymała dwa dni. Prezes chce tak samo: my, sąsiedzi i nikt więcej. Statut napisał już na serwetce.',
    wybory: [
      { tekst: 'Podpisz serwetkę', skutki: [{ typ: 'saldo', ile: 700 }, { typ: 'kibice', ile: -12 }, { typ: 'zaufanie', ile: 5 }], epilog: 'Liga upadła przed deserem. Zaliczkę na szczęście wypłacono przed zupą.' },
      { tekst: 'Stań z kibicami pod bramą', skutki: [{ typ: 'kibice', ile: 10 }, { typ: 'zaufanie', ile: -6 }], epilog: 'Transparent „Futbol dla gminy” wisi do dziś. Zasłania dziurę w płocie.' },
    ],
  },
  {
    id: 'kalmar', poziomy: [8, 1], waga: 1, warunek: { lata: [2021, 2021], tygodnie: [5, 10] },
    tytul: 'Czerwone światło, zielone światło',
    opis: 'Wszyscy oglądają koreański serial, w którym dorośli grają w podwórkowe gry o wielką kasę. Kapitan proponuje taki trening. Bez tej części z odpadaniem.',
    wybory: [
      { tekst: 'Raz, dwa, trzy, trener patrzy', skutki: [{ typ: 'morale', ile: 6 }, { typ: 'sila', ile: 1 }], epilog: 'Ustawienie przy spalonych nagle idealne. Nikt nie śmie drgnąć.' },
      { tekst: 'Przegrany myje bus', skutki: [{ typ: 'kondycja', ile: 4 }, { typ: 'morale', ile: -2 }], epilog: 'Bus lśni. Bramkarz też, bo spadł z drabiny do wiadra.' },
    ],
  },
  {
    id: 'bajerant', poziomy: [8, 1], waga: 1, warunek: { lata: [2021, 2021], tygodnie: [12, 15] },
    tytul: 'Selektor ma lepszą ofertę',
    opis: 'Zagraniczny selektor zapewniał o wielkiej miłości do naszej kadry, a w święta odszedł do klubu za oceanem. Prezes patrzy na Pana podejrzliwie i pyta, czy ma Pan paszport.',
    wybory: [
      { tekst: 'Oddaj prezesowi paszport na przechowanie', skutki: [{ typ: 'zaufanie', ile: 8 }, { typ: 'morale', ile: 2 }], epilog: 'Paszport leży w sejfie, obok telefonu z wężem.' },
      { tekst: 'Powiedz, że dzwonili z Brazylii', skutki: [{ typ: 'zaufanie', ile: -6 }, { typ: 'portfel', ile: 5 }], epilog: 'Prezes dołożył do pensji. Z Brazylii nikt nie dzwonił.' },
      { tekst: 'Zorganizuj zrzutkę na bilet dla selektora', skutki: [{ typ: 'kibice', ile: 7 }], epilog: 'Zebrano na bilet w jedną stronę i na kanapki.' },
    ],
  },
  {
    id: 'zimowy', poziomy: [8, 1], waga: 1, warunek: { lata: [2022, 2022], tygodnie: [11, 12] },
    tytul: 'Mundial w środku zimy',
    opis: 'Mistrzostwa grają na pustyni, na klimatyzowanych stadionach i przed samymi świętami. U nas klimatyzacja też działa, bo ktoś wybił okno w szatni. Drużyna chce oglądać mecze zamiast trenować.',
    wybory: [
      { tekst: 'Wspólne oglądanie i pierogi', skutki: [{ typ: 'morale', ile: 7 }, { typ: 'kondycja', ile: -4 }, { typ: 'kibice', ile: 3 }], epilog: 'Finał trwał sto dwadzieścia minut i karne. Pierogi skończyły się w pierwszej połowie.' },
      { tekst: 'Trening na śniegu, w krótkich rękawach', skutki: [{ typ: 'kondycja', ile: 6 }, { typ: 'morale', ile: -4 }], epilog: 'Hartowanie udane. Magazynier szuka czyjejś rękawiczki i czyjegoś nosa.' },
    ],
  },
  {
    id: 'premia', poziomy: [8, 1], waga: 1, warunek: { lata: [2022, 2022], tygodnie: [13, 16] },
    tytul: 'Premia, której nie było',
    opis: 'Ktoś ważny obiecał reprezentacji miliony za wyjście z grupy. Wyszli z grupy, a potem przez miesiąc kłócili się, kto to usłyszał. Teraz nasz wójt mówi, że da premię za utrzymanie.',
    wybory: [
      { tekst: 'Poproś o to na piśmie', skutki: [{ typ: 'zaufanie', ile: -3 }, { typ: 'reputacja', ile: 4 }], epilog: 'Pismo przyszło. Premię wójt wypłaci w uznaniu.' },
      { tekst: 'Podziel pieniądze już teraz', skutki: [{ typ: 'saldo', ile: 600, szansa: 0.4 }, { typ: 'morale', ile: -5 }], epilog: 'Podział trwał do rana. Najgłośniej liczył ten, który nie grał.' },
      { tekst: 'Udawaj, że nikt nic nie mówił', skutki: [{ typ: 'morale', ile: 3 }], epilog: 'Najlepsza decyzja finansowa w historii klubu.' },
    ],
  },
  {
    id: 'rozowe', poziomy: [8, 1], waga: 1, warunek: { lata: [2023, 2023], tygodnie: [0, 5] },
    tytul: 'Wszystko na różowo',
    opis: 'Tego lata różowe są kina, sklepy i koszulka najlepszego piłkarza świata, który wyjechał na emeryturę do ciepłych krajów. Hurtownia ma dla nas komplet za pół ceny.',
    wybory: [
      { tekst: 'Gramy na różowo', skutki: [{ typ: 'saldo', ile: -150 }, { typ: 'kibice', ile: 7 }, { typ: 'morale', ile: 3 }], epilog: 'Rywale się śmiali. Potem pytali, gdzie to można kupić.' },
      { tekst: 'Tylko dla bramkarza', skutki: [{ typ: 'kibice', ile: 3 }, { typ: 'morale', ile: 2 }], epilog: 'Napastnicy patrzą na niego zamiast na piłkę. Działa.' },
      { tekst: 'Zostajemy przy naszych barwach', skutki: [{ typ: 'zaufanie', ile: 4 }, { typ: 'kibice', ile: -2 }], epilog: 'Po praniu z czerwoną skarpetą i tak wyszedł różowy.' },
    ],
  },
  {
    id: 'robot', poziomy: [8, 1], waga: 1, warunek: { lata: [2023, 2023], tygodnie: [16, 20] },
    tytul: 'Trener z komputera',
    opis: 'Syn kierownika zapytał mądry program o skład na niedzielę. Program odpowiedział w trzy sekundy, bardzo uprzejmie. Wystawił dwunastu ludzi, w tym sołtysa.',
    wybory: [
      { tekst: 'Sprawdź, co jeszcze radzi', skutki: [{ typ: 'sila', ile: 2, szansa: 0.5 }, { typ: 'sila', ile: -1, szansa: 0.5 }, { typ: 'morale', ile: 2 }], epilog: 'Poradził strzelać gole i nie tracić. Trudno się nie zgodzić.' },
      { tekst: 'Skład ustala człowiek z notesem', skutki: [{ typ: 'zaufanie', ile: 3 }, { typ: 'morale', ile: 2 }], epilog: 'Program przeprosił i zaproponował przepis na bigos.' },
    ],
  },
  {
    id: 'luzak', poziomy: [8, 1], waga: 1, warunek: { lata: [2024, 2024], tygodnie: [1, 6], bohater: 'dowolny' },
    tytul: 'Ręka w kieszeni',
    opis: 'Na igrzyskach pan w zwykłym podkoszulku, z ręką w kieszeni i bez żadnych gadżetów, wystrzelał medal. {z} od tego dnia bije rzuty wolne z ręką w kieszeni.',
    wybory: [
      { tekst: 'Luz to podstawa', skutki: [{ typ: 'moraleZ', ile: 8 }, { typ: 'sila', ile: 1 }], epilog: 'Wolny obok bramki, ale z jaką klasą.' },
      { tekst: 'Zaszyj mu kieszenie', skutki: [{ typ: 'moraleZ', ile: -6 }, { typ: 'morale', ile: 3 }], epilog: 'Spodenki nigdy nie miały kieszeni. Do dziś nikt nie wie, gdzie trzymał rękę.' },
    ],
  },
  {
    id: 'opaskatelefon', poziomy: [8, 1], waga: 1, warunek: { lata: [2025, 2025], tygodnie: [0, 5], bohater: 'najlepszy' },
    tytul: 'Opaska przez telefon',
    opis: 'Selektor zabrał kapitanowi opaskę jednym telefonem, kapitan powiedział, że u niego już nie zagra, i po paru dniach nie było już selektora. {z} prosi, żeby z nim rozmawiać tylko osobiście.',
    wybory: [
      { tekst: 'Od dziś ważne sprawy tylko w cztery oczy', skutki: [{ typ: 'moraleZ', ile: 7 }, { typ: 'morale', ile: 3 }], epilog: 'Kolejka pod Pana drzwiami sięga parkingu. Wszystko ważne.' },
      { tekst: 'Wyłącz telefon na całe lato', skutki: [{ typ: 'morale', ile: 3 }, { typ: 'zaufanie', ile: -3 }], epilog: 'Trzy dni spokoju. Potem prezes przyszedł pieszo.' },
    ],
  },
  {
    id: 'czterdziesciosiem', poziomy: [8, 1], waga: 1, warunek: { lata: [2026, 2026], tygodnie: [0, 5] },
    tytul: 'Każdy może być na mundialu',
    opis: 'Na mistrzostwach zagrało czterdzieści osiem drużyn, w trzech krajach naraz i z przerwami na picie. Wójt chce tak samo: turniej gminny dla każdego przystanku autobusowego.',
    wybory: [
      { tekst: 'Organizujemy', skutki: [{ typ: 'saldo', ile: 400 }, { typ: 'kibice', ile: 6 }, { typ: 'kondycja', ile: -5 }], epilog: 'Wygrał przystanek Kółko Rolnicze. Finał przerwano, bo przyjechał autobus.' },
      { tekst: 'Weźmy od nich tylko przerwy na picie', skutki: [{ typ: 'kondycja', ile: 4 }, { typ: 'kibice', ile: -2 }], epilog: 'Przerwa trwa trzy minuty. Powrót z baru trochę dłużej.' },
    ],
  },
];

/** Luźne nawiązania, które mogą trafić się w dowolnym sezonie. */
export const POPKULTURA: readonly Zdarzenie[] = [
  {
    id: 'kuzyn', poziomy: [8, 1], waga: 2.5, przerwa: 78, warunek: { miejsceWKadrze: true },
    tytul: 'Kuzyn wielkiej gwiazdy',
    opis: 'Ktoś dzwoni i poleca kuzyna najlepszego piłkarza świata. „Gra w kadrze, tylko teraz akurat jest bez klubu”. Akcent ma spod Radomia.',
    wybory: [
      { tekst: 'Podpisz w ciemno', skutki: [{ typ: 'saldo', ile: -150 }, { typ: 'nowyGracz', sila: 4, szansa: 0.3 }, { typ: 'nowyGracz', sila: -12, szansa: 0.7 }], epilog: 'Przyjechał z reklamówką. Kuzyna zna z plakatu.' },
      { tekst: 'Najpierw trening', skutki: [{ typ: 'morale', ile: 4 }], epilog: 'Po kwadransie drużyna poprosiła go o autograf. Z litości.' },
    ],
  },
  {
    id: 'inwestor', poziomy: [6, 1], waga: 2, przerwa: 104,
    tytul: 'Inwestor z bardzo daleka',
    opis: 'Przyjechał pan w białym garniturze. Obiecuje miliony, stadion i lotnisko. Przelew już idzie, tylko bank na wyspie ma święto. Prosi o drobną zaliczkę na opłaty.',
    wybory: [
      { tekst: 'Wpłać zaliczkę', skutki: [{ typ: 'saldo', ile: -700 }, { typ: 'saldo', ile: 5000, szansa: 0.08 }, { typ: 'reputacja', ile: -4 }], epilog: 'Potwierdzenie przelewu przyszło faksem. Pismem ręcznym.' },
      { tekst: 'Poproś o dowód wpłaty', skutki: [{ typ: 'zaufanie', ile: -3 }, { typ: 'reputacja', ile: 3 }], epilog: 'Inwestor dostał nagle zawału. Na szczęście tylko telefonicznego.' },
      { tekst: 'Zrób z nim zdjęcie i pożegnaj', skutki: [{ typ: 'kibice', ile: 4 }], epilog: 'Zdjęcie wisi w klubie obok listy dłużników.' },
    ],
  },
  {
    id: 'reka', poziomy: [8, 1], waga: 2, przerwa: 78, warunek: { bohater: 'NA' },
    tytul: 'Ręka nie z tej ziemi',
    opis: 'W sparingu {z} wbił piłkę do bramki ręką. Sędzia uznał gola. Zawodnik mówi, że to trochę jego głowa, a trochę siła wyższa.',
    wybory: [
      { tekst: 'Każ mu się przyznać', skutki: [{ typ: 'reputacja', ile: 5 }, { typ: 'moraleZ', ile: -6 }], epilog: 'Przyznał się. Sędzia się popłakał, rywal postawił oranżadę.' },
      { tekst: 'Nic nie widziałem', skutki: [{ typ: 'moraleZ', ile: 8 }, { typ: 'kibice', ile: 3 }, { typ: 'reputacja', ile: -4 }], epilog: 'Proboszcz też nic nie widział, ale chce porozmawiać.' },
    ],
  },
  {
    id: 'mewy', poziomy: [8, 1], waga: 2, przerwa: 78, warunek: { bohater: 'awanturnik', mecz: 'dowolny' },
    tytul: 'Kopnięcie z wyskoku',
    opis: 'Kibic zza barierki obraził mamę zawodnika {z}. Ten ruszył z rozbiegu, obunóż. Na konferencji mówił już tylko o mewach i kutrze.',
    wybory: [
      { tekst: 'Zawieś go i wyślij do pracy z dziećmi', skutki: [{ typ: 'nieobecny', tygodnie: 3 }, { typ: 'reputacja', ile: 4 }], epilog: 'Dzieci go uwielbiają. Barierki trochę mniej.' },
      { tekst: 'Mama to świętość', skutki: [{ typ: 'moraleZ', ile: 12 }, { typ: 'reputacja', ile: -6 }, { typ: 'saldo', ile: -250 }], epilog: 'Związek przysłał karę. Mama przysłała sernik.' },
      { tekst: 'Zapytaj, o co chodzi z mewami', skutki: [{ typ: 'morale', ile: 4 }, { typ: 'reputacja', ile: -2 }], epilog: 'Tłumaczył godzinę. Kierownik zapisał się na kurs filozofii.' },
    ],
  },
  {
    id: 'podcinka', poziomy: [8, 1], waga: 2, przerwa: 78, warunek: { bohater: 'najlepszy', mecz: 'dowolny' },
    tytul: 'Karny z podcinką',
    opis: '{z} obejrzał stary finał, w którym pewien wąsacz lekko podciął piłkę w środek bramki. Teraz chce tak strzelać każdego karnego.',
    wybory: [
      { tekst: 'Klasa! Próbuj', skutki: [{ typ: 'moraleZ', ile: 10 }, { typ: 'kibice', ile: 4 }, { typ: 'zaufanie', ile: -3 }], epilog: 'Bramkarz się nie rzucił. Złapał piłkę i podziękował.' },
      { tekst: 'Mocno i w róg, jak dziadek uczył', skutki: [{ typ: 'moraleZ', ile: -4 }, { typ: 'sila', ile: 1 }], epilog: 'Mocno i w róg. Róg stodoły, ale siła była.' },
    ],
  },
  {
    id: 'mecznawodzie', poziomy: [8, 5], waga: 2, przerwa: 78, warunek: { mecz: 'dom' },
    tytul: 'Mecz na wodzie',
    opis: 'Boisko stoi pod wodą jak pewien półfinał z siedemdziesiątego czwartego. Strażacy przyjechali z pompą i wałkiem. Najstarsi kibice już mają łzy w oczach.',
    wybory: [
      { tekst: 'Gramy, tym razem się uda', skutki: [{ typ: 'morale', ile: 7 }, { typ: 'kondycja', ile: -7 }, { typ: 'kibice', ile: 5 }], epilog: 'Piłka stanęła w kałuży. Historia też na chwilę.' },
      { tekst: 'Pompować do skutku', skutki: [{ typ: 'saldo', ile: -200 }, { typ: 'kondycja', ile: 3 }], epilog: 'Woda poszła do rowu, rów na łąkę sołtysa. Sołtys idzie tutaj.' },
    ],
  },
  {
    id: 'autobus', poziomy: [8, 1], waga: 2, przerwa: 78, warunek: { mecz: 'wyjazd', lata: [2004, 2100] },
    tytul: 'Autobus w bramce',
    opis: 'Asystent wrócił z kursu u trenera, który sam siebie nazywa wyjątkowym. Radzi postawić w polu karnym autobus. Kierowca pyta, czy na długie, czy na krótkie światła.',
    wybory: [
      { tekst: 'Parkujemy', skutki: [{ typ: 'sila', ile: 1.5 }, { typ: 'kibice', ile: -6 }], epilog: 'Autobus stał równo. Dostał nawet mandat.' },
      { tekst: 'My gramy w piłkę', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'morale', ile: 2 }], epilog: 'Kibice bili brawo. Autobus odwiózł wszystkich do domu.' },
    ],
  },
  {
    id: 'lazania', poziomy: [8, 1], waga: 1.5, przerwa: 78, warunek: { mecz: 'wyjazd' },
    tytul: 'Podejrzana lazania',
    opis: 'Na dzień przed ważnym meczem pół drużyny zjadło w zajeździe to samo danie. Teraz pół drużyny stoi w jednej kolejce.',
    wybory: [
      { tekst: 'Proś o przełożenie meczu', skutki: [{ typ: 'reputacja', ile: -3 }, { typ: 'kondycja', ile: -3 }], epilog: 'Odmówili. Podobno w lidze to nie jest choroba, tylko taktyka.' },
      { tekst: 'Gorzka herbata i jedziemy', skutki: [{ typ: 'kondycja', ile: -9 }, { typ: 'morale', ile: 5 }], epilog: 'Zagrali jak lwy. Biegali głównie w jedną stronę.' },
      { tekst: 'Wezwij lekarza', skutki: [{ typ: 'saldo', ile: -350 }, { typ: 'kondycja', ile: -3 }], epilog: 'Lekarz zalecił sucharki i zmianę zajazdu.' },
    ],
  },
  {
    id: 'plaszcz', poziomy: [8, 1], waga: 2, przerwa: 104, warunek: { bohater: 'mlody', lata: [1999, 2004] },
    tytul: 'Wybrany',
    opis: '{z} po seansie chodzi w długim czarnym płaszczu i okularach. Odchyla się przed piłką w zwolnionym tempie. Pyta, czy boisko istnieje naprawdę.',
    wybory: [
      { tekst: 'Daj mu czerwoną oranżadę', skutki: [{ typ: 'moraleZ', ile: 10 }, { typ: 'morale', ile: 2 }, { typ: 'kondycja', ile: -2 }], epilog: 'Zobaczył prawdę: boisko istnieje i jest krzywe.' },
      { tekst: 'Zdejmij płaszcz i biegaj', skutki: [{ typ: 'moraleZ', ile: -5 }, { typ: 'sila', ile: 1 }], epilog: 'Biega. W okularach, więc głównie na słupki.' },
    ],
  },
  {
    id: 'pisklak', poziomy: [8, 1], waga: 2.5, przerwa: 104, warunek: { bohater: 'mlody', lata: [1998, 2001] },
    tytul: 'Elektroniczny pisklak',
    opis: '{z} ma w kieszeni jajko z ekranem. Trzeba je karmić co godzinę, także przy rzutach rożnych. Wczoraj pisklak piszczał w trakcie odprawy.',
    wybory: [
      { tekst: 'Kierownik zostaje opiekunem', skutki: [{ typ: 'moraleZ', ile: 8 }, { typ: 'zaufanie', ile: -1 }], epilog: 'Kierownik wstaje w nocy. Mówi do pisklaka „synku”.' },
      { tekst: 'Konfiskata do końca sezonu', skutki: [{ typ: 'moraleZ', ile: -10 }, { typ: 'sila', ile: 1 }], epilog: 'Pisklak nie przeżył weekendu. Szatnia uczciła go minutą ciszy.' },
    ],
  },
  {
    id: 'waz', poziomy: [8, 1], waga: 2, przerwa: 104, warunek: { lata: [1999, 2005] },
    tytul: 'Wąż w telefonie',
    opis: 'W szatni jest jeden telefon z grą, w której wąż zjada kropki. Rekord ma magazynier. Drużyna spóźnia się na rozgrzewkę, bo „jeszcze jedna kropka”.',
    wybory: [
      { tekst: 'Zrób turniej o skrzynkę oranżady', skutki: [{ typ: 'saldo', ile: -40 }, { typ: 'morale', ile: 6 }, { typ: 'kondycja', ile: -2 }], epilog: 'Wygrał bramkarz. Pierwszy raz w sezonie coś złapał.' },
      { tekst: 'Telefon do sejfu', skutki: [{ typ: 'morale', ile: -3 }, { typ: 'kondycja', ile: 4 }], epilog: 'Sejf dzwoni co wieczór. Nikt nie zna kodu.' },
    ],
  },
  {
    id: 'krazki', poziomy: [8, 6], waga: 2, przerwa: 104, warunek: { lata: [1998, 2003] },
    tytul: 'Krążki z czipsów',
    opis: 'Drużyna zbiera krążki z kieszonkowymi stworkami. Cały zapas czipsów w sklepie zniknął, a obrona przytyła. Brakuje już tylko numeru sto pięćdziesiąt.',
    wybory: [
      { tekst: 'Krążek za każde wygrane starcie', skutki: [{ typ: 'morale', ile: 6 }, { typ: 'kondycja', ile: -4 }], epilog: 'Motywacja rośnie. Obwód w pasie też.' },
      { tekst: 'Czipsy zakazane, w stołówce marchewka', skutki: [{ typ: 'kondycja', ile: 6 }, { typ: 'morale', ile: -4 }], epilog: 'W marchewce nie było krążka. Sprawdzili każdą.' },
    ],
  },
  {
    id: 'chochol', poziomy: [8, 5], waga: 2, przerwa: 104,
    tytul: 'Zwierz na miarę naszych możliwości',
    opis: 'Prezes zamówił dziesięciometrową maskotkę ze słomy. Nikt nie wie, co przedstawia. Wiadomo, że ma otwierać oczy niedowiarkom i że jest na fakturę.',
    wybory: [
      { tekst: 'Postawić przed stadionem', skutki: [{ typ: 'saldo', ile: -300 }, { typ: 'kibice', ile: 6 }, { typ: 'zaufanie', ile: 5 }], epilog: 'Stoi. Protokół zniszczenia prezes podpisał od razu, na zapas.' },
      { tekst: 'Zapytać, ile to kosztowało', skutki: [{ typ: 'zaufanie', ile: -7 }, { typ: 'saldo', ile: 250 }], epilog: 'Nikt nie wie, ile kosztowało. Dlatego kosztowało tyle.' },
    ],
  },
  {
    id: 'film', poziomy: [8, 1], waga: 1.5, przerwa: 104,
    tytul: 'Kręcą u nas film',
    opis: 'Ekipa kręci film o lidze, w której wszystkie mecze ustala się przy kartach. Szukają boiska, które wygląda na podejrzane. Nasze spodobało im się od razu.',
    wybory: [
      { tekst: 'Wynajmij boisko', skutki: [{ typ: 'saldo', ile: 550 }, { typ: 'reputacja', ile: -3 }, { typ: 'kondycja', ile: -3 }], epilog: 'Zagraliśmy samych siebie. Krytycy uznali to za przesadę.' },
      { tekst: 'Wynajmij i zagraj sędziego', skutki: [{ typ: 'saldo', ile: 350 }, { typ: 'portfel', ile: 6 }, { typ: 'zaufanie', ile: -3 }], epilog: 'Jedna kwestia: „Gramy uczciwie”. Dwanaście dubli, bo wszyscy się śmiali.' },
      { tekst: 'U nas gra się czysto', skutki: [{ typ: 'reputacja', ile: 4 }], epilog: 'Reżyser zapisał to zdanie. Będzie w komedii.' },
    ],
  },
  {
    id: 'biesiada', poziomy: [8, 6], waga: 2.5, przerwa: 78, warunek: { mecz: 'dom' },
    tytul: 'Zespół z białym keyboardem',
    opis: 'Do gminy przyjeżdża zespół, przy którym tańczą nawet ci, którzy mówią, że nie słuchają. Chcą scenę na naszym boisku.',
    wybory: [
      { tekst: 'Wpuść zespół', skutki: [{ typ: 'saldo', ile: 500 }, { typ: 'kibice', ile: 6 }, { typ: 'bezDomu' }], epilog: 'Refren zna cała wieś. Murawa pamięta każdy obcas.' },
      { tekst: 'Boisko jest do grania, nie na keyboardzie', skutki: [{ typ: 'kibice', ile: -5 }, { typ: 'sila', ile: 1 }], epilog: 'Zagrali w remizie. Trener też tam był, ale nie słuchał.' },
    ],
  },
];

export const NAWIAZANIA: readonly Zdarzenie[] = [...AFERY, SLEDZTWO, ...KALENDARZ, ...POPKULTURA];

/** Jednozdaniowe wiadomości ze świata. `rok` to początek sezonu. */
export const WIESCI: readonly { rok: number; tydzien: number; tekst: string }[] = [
  { rok: 1998, tydzien: 1, tekst: 'Gospodarze wygrali mundial, a najlepszy napastnik świata przespał finał z otwartymi oczami. U nas tak gra pół obrony.' },
  { rok: 1998, tydzien: 6, tekst: 'W wypożyczalni kaset kolejka po film o statku. Podobno na końcu tonie. Kierownik się obraził, bo jeszcze nie widział.' },
  { rok: 1998, tydzien: 25, tekst: 'W finale europejskiego pucharu drużyna w czerwieni strzeliła dwa gole w doliczonym czasie. Od dziś nikt u nas nie wychodzi przed końcem.' },
  { rok: 1999, tydzien: 10, tekst: 'Klub ma internet. Strona z wynikami otwiera się czterdzieści minut i wtedy nie działa telefon.' },
  { rok: 1999, tydzien: 4, tekst: 'W kinach film, w którym kule lecą tak wolno, że można się schylić. Bramkarz mówi, że zna te strzały z B-klasy.' },
  { rok: 2000, tydzien: 1, tekst: 'Pewien król dryblingu przeszedł do odwiecznego rywala za rekordową kwotę. U nas za tyle można kupić gminę, z sołtysem.' },
  { rok: 2000, tydzien: 14, tekst: 'Cała Polska wysyła esemesy. Kierownik wysłał jeden, do siebie, i czeka na odpowiedź.' },
  { rok: 2001, tydzien: 5, tekst: 'Po szesnastu latach reprezentacja jedzie na mistrzostwa świata! Sołtys ogłosił dzień wolny. Swój.' },
  { rok: 2001, tydzien: 23, tekst: 'Na mundialu w Azji sędzia nie uznał gościom dwóch dobrych goli. Gospodarze byli zachwyceni poziomem sędziowania. Znamy to z wyjazdów.' },
  { rok: 2002, tydzien: 1, tekst: 'Reprezentacja wróciła z mistrzostw po trzech meczach: otwarcia, o wszystko i o honor. Honor wygrał.' },
  { rok: 2002, tydzien: 9, tekst: 'Król dryblingu wrócił na stary stadion. Z trybun poleciała świńska głowa. Nasza masarnia liczy na zamówienia.' },
  { rok: 2003, tydzien: 14, tekst: 'W stolicy ktoś przyszedł do kogoś z ofertą. U nas też przyszedł, ale po zwrot kosiarki.' },
  { rok: 2003, tydzien: 21, tekst: 'Pewna londyńska drużyna przeszła całą ligę bez porażki. My też byliśmy blisko, zabrakło osiemnastu meczów.' },
  { rok: 2004, tydzien: 1, tekst: 'Jesteśmy w Europie. Wniosek o dopłatę do pola karnego złożony.' },
  { rok: 2004, tydzien: 22, tekst: 'W finale najważniejszego pucharu było 0:3 do przerwy, a wygrali ci, co przegrywali. Bronił Polak. Tańczył też Polak.' },
  { rok: 2005, tydzien: 8, tekst: 'Policja zatrzymuje kolejnych sędziów i działaczy. W lidze nagle nikt nie zna żadnego Golibrody.' },
  { rok: 2005, tydzien: 24, tekst: 'Kadra na mundialu znów zagrała o honor. Honor ma już więcej zwycięstw niż my.' },
  { rok: 2006, tydzien: 7, tekst: 'Reprezentacja ograła u siebie wicemistrzów Europy po dwóch golach jednego chłopaka. Jego nazwisko zna już każdy pies.' },
  { rok: 2007, tydzien: 2, tekst: 'Za oceanem ludzie stoją w kolejce po telefon bez klawiszy. Kierownik pyta, gdzie się w nim kręci korbką.' },
  { rok: 2007, tydzien: 12, tekst: 'Pierwszy raz w historii jedziemy na mistrzostwa Europy. Zagraniczny trener dostał kapelusz i dożywotni żurek.' },
  { rok: 2008, tydzien: 15, tekst: 'Wszyscy zakładają konta w portalu z kolegami ze szkoły. Napastnik ma czterystu znajomych i ani jednego podania.' },
  { rok: 2008, tydzien: 22, tekst: 'Mały geniusz z Katalonii strzelił w finale głową, wyższy od obrońców o pół głowy. Nasi obrońcy zaczęli się mierzyć.' },
  { rok: 2009, tydzien: 8, tekst: 'W Anglii padł gol po odbiciu od piłki plażowej. Sędzia uznał. Kierownik kupił sześć piłek plażowych.' },
  { rok: 2009, tydzien: 11, tekst: 'Francuzi pojadą na mundial po golu z ręki. Irlandczycy poprosili, żeby zagrać jako trzydziesta trzecia drużyna. Nas też nie zaprosili.' },
  { rok: 2010, tydzien: 1, tekst: 'Na mundialu piłka wpadła za linię na pół metra, a sędzia nie widział. Nasz sędzia pocieszał kolegę listownie.' },
  { rok: 2010, tydzien: 18, tekst: 'Dwa wielkie kluby z Hiszpanii zagrały ze sobą cztery razy w trzy tygodnie. My z sąsiadami też, ale o miedzę.' },
  { rok: 2011, tydzien: 22, tekst: 'Mistrz Anglii wygrał ligę w ostatniej akcji ostatniego meczu. Komentator krzyczał nazwisko strzelca tak długo, że skończył już po napisach.' },
  { rok: 2011, tydzien: 24, tekst: 'Turniej tuż-tuż. Cały kraj śpiewa piosenkę o kokosach i nikt nie wie, dlaczego.' },
  { rok: 2012, tydzien: 21, tekst: 'Nasz rodak strzelił w półfinale cztery gole wielkiemu klubowi w bieli. Wszystkie dzieci w gminie mają teraz na imię Napastnik.' },
  { rok: 2013, tydzien: 2, tekst: 'Szkocki trener po dwudziestu siedmiu latach odszedł na emeryturę. Guma do żucia trafiła do muzeum.' },
  { rok: 2013, tydzien: 15, tekst: 'Wszyscy robią sobie zdjęcia sami sobie. Zdjęcie drużynowe trwa teraz dwie godziny, bo każdy ma własne.' },
  { rok: 2014, tydzien: 1, tekst: 'Gospodarze mistrzostw przegrali półfinał 1:7. Nasz bramkarz mówi, że zna to uczucie i że minie.' },
  { rok: 2014, tydzien: 7, tekst: 'Reprezentacja pierwszy raz w historii pokonała mistrzów świata zza zachodniej granicy. Remiza wyła do rana.' },
  { rok: 2015, tydzien: 6, tekst: 'Rezerwowy strzelił pięć goli w dziewięć minut. Nasi rezerwowi poprosili o kwadrans.' },
  { rok: 2016, tydzien: 1, tekst: 'Wikingowie z małej wyspy klaszczą nad głową i cała Europa klaszcze z nimi. U nas próba skończyła się bójką o rytm.' },
  { rok: 2016, tydzien: 16, tekst: 'Katalończycy przegrali 0:4, a w rewanżu wygrali 6:1 w ostatniej sekundzie. Nasz bufet znów żąda, żeby nikt nie wychodził wcześniej.' },
  { rok: 2017, tydzien: 3, tekst: 'Za jednego piłkarza zapłacono dwieście dwadzieścia dwa miliony. Skarbnik wpisał to w kalkulator. Kalkulator pokazał serduszko.' },
  { rok: 2017, tydzien: 21, tekst: 'W finale pucharu bramkarz rzucił piłkę prosto w nogę rywala. Nasz bramkarz wysłał mu kartkę: „Trzymaj się. Piłki też”.' },
  { rok: 2018, tydzien: 14, tekst: 'Znany klub sprzedano inwestorowi, którego nikt nie widział. Przelew podobno utknął w samolocie.' },
  { rok: 2018, tydzien: 21, tekst: 'Anglicy odrobili trzy gole straty, a decydujący padł, kiedy rywale jeszcze ustawiali się do rożnego. Od dziś chłopiec od piłek ma u nas premię.' },
  { rok: 2019, tydzien: 8, tekst: 'Najlepszy polski napastnik strzela w Niemczech tydzień w tydzień. Tamtejsi bramkarze proszą o urlop.' },
  { rok: 2020, tydzien: 3, tekst: 'W ćwierćfinale wielkiego pucharu było 2:8. Tablica wyników prosiła o potwierdzenie, czy to na pewno nie data.' },
  { rok: 2020, tydzien: 11, tekst: 'Nagrody dla piłkarza roku tym razem nie będzie, choć wszyscy wiedzą, komu się należała. Nasza gmina wręczyła mu Złotego Kartofla, korespondencyjnie.' },
  { rok: 2021, tydzien: 3, tekst: 'Mały geniusz płakał na pożegnaniu z klubem i otarł nos chusteczką. Chusteczkę ktoś wystawił na sprzedaż. Nasza pralnia zbiera skarpety.' },
  { rok: 2021, tydzien: 17, tekst: 'Kadra wygrała baraż i jedzie na mundial. Bez selektora, który miał ją tam zabrać. Pozdrowień nie przysłał.' },
  { rok: 2022, tydzien: 13, tekst: 'Mały geniusz wreszcie ma puchar świata. Do łóżka wziął go zamiast misia i cały świat to widział.' },
  { rok: 2023, tydzien: 1, tekst: 'Kadra prowadziła do przerwy 2:0 z zespołem ze sto siedemdziesiątego miejsca i przegrała 2:3. Do B-klasy mamy już bliżej niż myśleliśmy.' },
  { rok: 2023, tydzien: 21, tekst: 'Niemiecki klub, z którego zawsze się śmiano, że jest wiecznie drugi, został mistrzem bez jednej porażki. Wicemistrzowie z całej gminy świętowali razem.' },
  { rok: 2024, tydzien: 2, tekst: 'Mistrzem Europy została Hiszpania, a piękną bramkę strzelił chłopak, który odrabiał na turnieju lekcje. Nasi juniorzy proszą, żeby im tego nie mówić.' },
  { rok: 2025, tydzien: 9, tekst: 'Dorośli ludzie stoją w kolejkach po włochatego potworka z zębami do przypięcia przy torbie. Stoper mówi, że ktoś ukradł jego wizerunek.' },
  { rok: 2026, tydzien: 8, tekst: 'Połowa listów do klubu jest teraz pisana przez komputer. Druga połowa jest od proboszcza i ma lepsze żarty.' },
];

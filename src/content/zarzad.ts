import type { Atrakcja, Diagnoza, KtoWRezerwach, RozmowaLawki, RuchPrzyStole, TypPrezesa, TypRozmowcy } from '../sim/model/typy.ts';
import type { Zdarzenie } from './zdarzenia.ts';

export const OPIS_PREZESA: Record<TypPrezesa, { nazwa: string; opis: string; skutek: string; haslo: string }> = {
  wujek: { nazwa: 'wujek całej wsi', opis: 'Zna każdego, a z połową jest spokrewniony. Dla swoich ma serce i miejsce w składzie.', skutek: 'Odbudowuje zaufanie do 55, ale podsuwa krewnych do kadry.', haslo: '„Rodzina na swoim, piłka też”' },
  skapy: { nazwa: 'skarbnik z powołania', opis: 'Gasi światło w szatni, zanim wyjdzie ostatni zawodnik. Wodę liczy w wiadrach.', skutek: 'Tańsze utrzymanie o 8%, za to morale spada co tydzień o 0,2.', haslo: '„Każda złotówka obejrzana dwa razy”' },
  wizjoner: { nazwa: 'wizjoner', opis: 'Ma makietę stadionu na 40 tysięcy. Zrobiła ją klasa trzecia B.', skutek: 'Reputacja klubu rośnie, ale zaufanie topnieje szybciej.', haslo: '„Europa jest bliżej, niż myślicie”' },
  kibic: { nazwa: 'kibic w garniturze', opis: 'Pod koszulą nosi szalik. Po porażce nie odbiera telefonu, po wygranej dzwoni o północy.', skutek: 'Kibice go lubią. Każdy wynik mocniej zmienia zaufanie.', haslo: '„Śpiewałem z wami, będę rządził z wami”' },
  handlowiec: { nazwa: 'handlowiec', opis: 'Sprzedał kiedyś śnieg na stoku. Zawodników ogląda jak samochody: od spodu.', skutek: 'Sponsor płaci o 3% więcej i łatwiej się targować, ale kibice mu nie ufają.', haslo: '„Klub to interes, a interes musi się kręcić”' },
};

/** Pomysły prezesów. Zastępują część zwykłych zdarzeń. */
export const ZDARZENIA_PREZESA: readonly Zdarzenie[] = [
  {
    id: 'p-wujek-siostrzeniec', poziomy: [8, 1], waga: 2, warunek: { prezes: 'wujek', miejsceWKadrze: true, bezUmowy: true },
    tytul: 'Następny z rodziny', opis: 'Prezes ma jeszcze jednego siostrzeńca. Ten podobno umie kopnąć lewą, choć prawą trafia rzadziej.',
    wybory: [
      { tekst: 'Niech pokaże tę lewą', skutki: [{ typ: 'siostrzeniec', wystepy: 3 }, { typ: 'zaufanie', ile: 9 }], epilog: 'Lewą nogą trafił w autobus. Prezes bił brawo.' },
      { tekst: 'Może być od noszenia piłek', skutki: [{ typ: 'zaufanie', ile: -3 }, { typ: 'morale', ile: 2 }], epilog: 'Piłki są teraz ułożone wzrostem. Chłopak ma talent, tylko inny.' },
      { tekst: 'Rodzina na trybuny', skutki: [{ typ: 'zaufanie', ile: -9 }, { typ: 'morale', ile: 4 }], epilog: 'Prezes przestał częstować Cię kawą. Szatnia przestała Cię obgadywać.' },
    ],
  },
  {
    id: 'p-wujek-wesele', poziomy: [8, 1], waga: 2, warunek: { prezes: 'wujek', mecz: 'dowolny' },
    tytul: 'Wesele w rodzinie prezesa', opis: 'Prezes wydaje bratanicę za mąż i zaprosił całą drużynę. Dzień przed meczem.',
    wybory: [
      { tekst: 'Idziemy, ale do północy', skutki: [{ typ: 'zaufanie', ile: 5 }, { typ: 'morale', ile: 4 }, { typ: 'kondycja', ile: -6 }], epilog: 'Północ wypadła o trzeciej. Rosół był wybitny.' },
      { tekst: 'Wyślij kapitana z kwiatami', skutki: [{ typ: 'zaufanie', ile: 1 }, { typ: 'saldo', ile: -40 }], epilog: 'Kapitan złapał bukiet. Teraz wszyscy pytają go o datę.' },
      { tekst: 'Mecz ważniejszy', skutki: [{ typ: 'zaufanie', ile: -6 }, { typ: 'sila', ile: 0.6 }], epilog: 'Drużyna wyspana. Prezes przysłał kawałek tortu bez kremu.' },
    ],
  },
  {
    id: 'p-skapy-woda', poziomy: [8, 1], waga: 2, warunek: { prezes: 'skapy' },
    tytul: 'Licznik na wodę', opis: 'Prezes zamontował w prysznicu licznik i dzwonek. Dzwonek dzwoni po czterdziestu sekundach.',
    wybory: [
      { tekst: 'Niech oszczędza', skutki: [{ typ: 'saldo', ile: 180 }, { typ: 'morale', ile: -5 }], epilog: 'Klub zaoszczędził. W autobusie otwierają okna, nawet zimą.' },
      { tekst: 'Zapłać za wodę z własnej kieszeni', skutki: [{ typ: 'portfel', ile: -5 }, { typ: 'morale', ile: 5 }], epilog: 'Drużyna śpiewała pod prysznicem dwadzieścia minut. Na Twoją cześć.' },
      { tekst: 'Wykręć dzwonek', skutki: [{ typ: 'zaufanie', ile: -5 }, { typ: 'morale', ile: 3 }], epilog: 'Dzwonek wisi teraz przy rowerze kierownika. Prezes szuka winnych.' },
    ],
  },
  {
    id: 'p-skapy-pilki', poziomy: [8, 1], waga: 2, warunek: { prezes: 'skapy' },
    tytul: 'Piłki z drugiej ręki', opis: 'Prezes kupił okazyjnie dwanaście piłek. Osiem jest okrągłych, a dwie są do siatkówki.',
    wybory: [
      { tekst: 'Trenujemy tym, co jest', skutki: [{ typ: 'saldo', ile: 120 }, { typ: 'sila', ile: -0.5 }], epilog: 'Bramkarz łapie teraz wszystko, także to, co skręca w powietrzu.' },
      { tekst: 'Zażądaj nowych', skutki: [{ typ: 'saldo', ile: -160 }, { typ: 'zaufanie', ile: -4 }, { typ: 'morale', ile: 4 }], epilog: 'Przyszły nowe. Prezes trzyma paragon w ramce, na widoku.' },
    ],
  },
  {
    id: 'p-wizjoner-makieta', poziomy: [8, 1], waga: 2, warunek: { prezes: 'wizjoner' },
    tytul: 'Makieta stadionu', opis: 'Prezes chce pokazać makietę nowego stadionu na rynku. Ma dach, windę i lądowisko. Klub ma kosiarkę.',
    wybory: [
      { tekst: 'Stań obok i się uśmiechaj', skutki: [{ typ: 'reputacja', ile: 3 }, { typ: 'kibice', ile: -2 }, { typ: 'zaufanie', ile: 4 }], epilog: 'Zdjęcie poszło w gazecie. Na lądowisku usiadł gołąb.' },
      { tekst: 'Zapytaj, kto za to zapłaci', skutki: [{ typ: 'zaufanie', ile: -5 }, { typ: 'kibice', ile: 4 }], epilog: 'Zapadła cisza. Potem ktoś zaczął klaskać i zrobiło się niezręcznie.' },
      { tekst: 'Zaproponuj na początek ławki', skutki: [{ typ: 'saldo', ile: -90 }, { typ: 'kibice', ile: 4 }, { typ: 'zaufanie', ile: 1 }], epilog: 'Stanęły trzy ławki. Prezes nazwał je sektorem dla gości specjalnych.' },
    ],
  },
  {
    id: 'p-wizjoner-hymn', poziomy: [8, 1], waga: 2, warunek: { prezes: 'wizjoner', mecz: 'dom' },
    tytul: 'Nowy hymn klubu', opis: 'Prezes zamówił hymn u organisty. Ma dziewięć zwrotek i trwa dłużej niż przerwa.',
    wybory: [
      { tekst: 'Niech grają całość', skutki: [{ typ: 'reputacja', ile: 2 }, { typ: 'kondycja', ile: -3 }], epilog: 'Przy szóstej zwrotce sędzia usiadł. Bramkarz zna już drugi głos.' },
      { tekst: 'Tylko refren', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'zaufanie', ile: -2 }], epilog: 'Refren ma jedno słowo i jest nim nazwa klubu. Porwało wszystkich.' },
    ],
  },
  {
    id: 'p-kibic-taktyka', poziomy: [8, 1], waga: 2, warunek: { prezes: 'kibic', mecz: 'dowolny' },
    tytul: 'Prezes ma skład', opis: 'Prezes nie spał i ułożył jedenastkę na serwetce. Ma trzech napastników i dwóch bramkarzy, na wszelki wypadek.',
    wybory: [
      { tekst: 'Podziękuj i schowaj serwetkę', skutki: [{ typ: 'zaufanie', ile: 3 }, { typ: 'sila', ile: -0.3 }], epilog: 'Prezes opowiada w sklepie, że to jego taktyka. Trochę się mieszają kartki.' },
      { tekst: 'Zaproś go na odprawę', skutki: [{ typ: 'morale', ile: 3 }, { typ: 'zaufanie', ile: 4 }, { typ: 'sila', ile: -0.8 }], epilog: 'Odprawa trwała dwie godziny. Prezes się wzruszył, połowa obrony też.' },
      { tekst: 'Trenerem jestem ja', skutki: [{ typ: 'zaufanie', ile: -6 }, { typ: 'sila', ile: 0.6 }], epilog: 'Prezes usiadł na trybunie i skanduje swój skład. Sam.' },
    ],
  },
  {
    id: 'p-kibic-oprawa', poziomy: [8, 1], waga: 2, warunek: { prezes: 'kibic', mecz: 'dom' },
    tytul: 'Oprawa od prezesa', opis: 'Prezes szyje z kibicami sektorówkę. Zużyli już zasłony z domu kultury.',
    wybory: [
      { tekst: 'Dołóż się do materiału', skutki: [{ typ: 'saldo', ile: -110 }, { typ: 'kibice', ile: 5 }, { typ: 'frekwencja', mnoznik: 1.1 }], epilog: 'Sektorówka zasłoniła trybunę i pół parkingu. Było pięknie.' },
      { tekst: 'Zwróćcie zasłony', skutki: [{ typ: 'reputacja', ile: 2 }, { typ: 'kibice', ile: -3 }], epilog: 'Dom kultury odzyskał zasłony. Jedna ma teraz herb.' },
    ],
  },
  {
    id: 'p-handlowiec-kupiec', poziomy: [8, 1], waga: 2, warunek: { prezes: 'handlowiec', bohater: 'najlepszy' },
    tytul: 'Okazja nie poczeka', opis: 'Prezes znalazł kupca na zawodnika: {z}. Umowa leży na masce samochodu, silnik już chodzi.',
    wybory: [
      { tekst: 'Podpisz', skutki: [{ typ: 'saldo', ile: 2800 }, { typ: 'odchodzi' }, { typ: 'zaufanie', ile: 6 }, { typ: 'kibice', ile: -7 }], epilog: 'Prezes liczył banknoty jak karty do gry. Szybko i bez patrzenia.' },
      { tekst: 'On nie jest na sprzedaż', skutki: [{ typ: 'zaufanie', ile: -5 }, { typ: 'moraleZ', ile: 10 }, { typ: 'kibice', ile: 3 }], epilog: 'Zawodnik podziękował. Prezes sprzedał w zamian maskę samochodu.' },
    ],
  },
  {
    id: 'p-handlowiec-reklama', poziomy: [8, 1], waga: 2, warunek: { prezes: 'handlowiec' },
    tytul: 'Reklama na słupku', opis: 'Prezes sprzedał powierzchnię reklamową. Na słupkach, na ławce i na trenerze.',
    wybory: [
      { tekst: 'Załóż czapkę hurtowni', skutki: [{ typ: 'saldo', ile: 260 }, { typ: 'morale', ile: -3 }, { typ: 'reputacja', ile: -1 }], epilog: 'Czapka ma śmigło. Kręci się przy każdym okrzyku.' },
      { tekst: 'Słupki tak, trener nie', skutki: [{ typ: 'saldo', ile: 120 }, { typ: 'zaufanie', ile: -2 }], epilog: 'Napastnik celuje teraz w literę O. Czasem trafia.' },
      { tekst: 'Boisko to nie targ', skutki: [{ typ: 'zaufanie', ile: -4 }, { typ: 'kibice', ile: 4 }], epilog: 'Kibice przybili Ci piątkę. Prezes przybił cennik, w innym miejscu.' },
    ],
  },
];

/* ---------- Stół ---------- */

/** Po zachowaniu można poznać, z kim się rozmawia. Nazwy charakteru gra nie podaje. */
export const PO_CZYM_POZNAC: Record<TypRozmowcy, readonly string[]> = {
  twardy: ['Położył na stole kartkę z kwotą i nakrył ją dłonią.', 'Nie usiadł, dopóki nie policzył krzeseł.', 'Zaczął od słów: „Mówmy liczbami”.'],
  sentymentalny: ['Wyjął zdjęcie drużyny juniorów i wskazał: „Ten trzeci, jeszcze z mleczakami”.', 'Postawił na stole ciasto. Piekła mama kapitana.', 'Mówi o zawodniku „nasz chłopak” i odwraca wzrok.'],
  niecierpliwy: ['Zerka na zegarek i nie zdjął kurtki.', 'Telefon dzwoni mu trzeci raz. Odrzuca, ale patrzy, kto to.', 'Silnik jego samochodu ciągle pracuje pod oknem.'],
  chytry: ['Uśmiecha się, zanim cokolwiek powiesz.', 'Mimochodem pyta, czy macie jeszcze te dobre kiełbasy.', 'Chwali Twój zegarek i ogląda go pod światło.'],
};
export const OPIS_RUCHU: Record<RuchPrzyStole, { nazwa: string; opis: string; dodatekWyzej?: string; tak: string; nie: string }> = {
  konkret: { nazwa: 'Podaj uczciwą liczbę', opis: 'Mały krok w dół, bez ryzyka dla ceny.', tak: '„Dobrze, to jest rozmowa”. Skreśla i pisze niżej.', nie: '„Liczyć to ja też umiem”. Kwota zostaje.' },
  blef: { nazwa: 'Blefuj, że masz innego', opis: 'Duża zniżka albo cena w górę.', tak: '„Zaraz, zaraz, po co ten pośpiech”. Kwota wyraźnie spada.', nie: '„To bierzcie tego innego”. Kwota idzie w górę.' },
  dodatek: { nazwa: 'Dorzuć worek ziemniaków', opis: 'Kosztuje parę groszy, a serce mięknie.', dodatekWyzej: 'Dorzuć sparing i obiad', tak: '„A te ziemniaki to swoje?” Uścisk dłoni i zniżka.', nie: '„Mam pełną piwnicę”. Dodatek przyjął, ceny nie ruszył.' },
};
export const WSTAN = { nazwa: 'Wstań od stołu', opis: 'Kończy rozmowę. Czasem wołają z powrotem i spuszczają z ceny.', tak: 'Złapał Cię dopiero przy furtce. „No dobrze, niech stracę”.', nie: 'Nikt nie zawołał. Zostaje to, co ustaliliście.' };
export const ZERWANE = 'Rozmówca zamknął teczkę. Do końca sezonu cena będzie wyższa.';
export const LUDZIE_KLUBOW = ['Halina Bednarz', 'Ewa Drozd', 'Teresa Mazur', 'Krystyna Sikora', 'Danuta Wrona', 'Irena Pająk'] as const;

/* ---------- Rezerwy ---------- */

export const LIGA_REZERW = ['Oldboje Zalew', 'Straż Kopytkowo', 'Tartak II', 'Młodość Podlas', 'Emeryt Zagórki', 'Mleczarnia Dołek', 'Parafia Górna'] as const;
export const OPIS_KTO: Record<KtoWRezerwach, { nazwa: string; opis: string }> = {
  mlodzi: { nazwa: 'Najmłodsi', opis: 'Minuty dostają najmłodsi z kadry i szybciej się rozwijają.' },
  rezerwowi: { nazwa: 'Najlepsi z ławki', opis: 'Mocniejszy skład, lepsze wyniki i mniej złości na ławce.' },
  wracajacy: { nazwa: 'Wracający po urazie', opis: 'Ostatni tydzień przerwy po kontuzji odpada: zawodnik łapie rytm w rezerwach.' },
};

/* ---------- Organizacja meczu ---------- */

export const OPIS_CATERINGU = [['Sam czajnik', 'Oszczędność, ale ludzie marudzą.'], ['Grill jak zwykle', 'Nic się nie zmienia.'], ['Grill, bigos i ciasta', 'Kosztuje. Zwraca się przy dużej widowni.']] as const;
export const OPIS_OCHRONY = [['Szwagier przy bramie', 'Oszczędność, ale grozi burda, najbardziej w derbach.'], ['Straż jak zwykle', 'Wystarcza, w derbach nie zawsze.'], ['Firma z psem', 'Kosztuje. Burdy nie będzie.']] as const;
export const OPIS_ATRAKCJI: Record<Atrakcja, readonly [string, string]> = {
  brak: ['Bez atrakcji', 'Sama piłka.'],
  loteria: ['Loteria z rowerem', 'Raz zarobek, raz strata.'],
  gosc: ['Dawna gwiazda gminy', 'Przyjdzie więcej ludzi.'],
  orkiestra: ['Orkiestra dęta', 'Gra głośno i niesie drużynę.'],
};
export const LOTERIA = ['Rower wygrał kierownik drużyny. Zażądano powtórki losowania.', 'Rower wygrała sołtyska i od razu oddała go juniorom.', 'Główna nagroda poszła do sektora gości. Odjechał, zanim się skończyło.'] as const;
export const BURDA = 'Burda pod płotem: poleciały dwa krzesła i jeden termos. Związek przysłał rachunek.';

/* ---------- Ławka ---------- */

export const OPIS_LAWKI: Record<RozmowaLawki, { nazwa: string; opis: string }> = {
  protest: { nazwa: 'Protestuj', opis: 'Sędzia może zmięknąć na 15 minut: mniej fauli i kartek dla nas. Może też wpisać Cię do notesu.' },
  spokoj: { nazwa: 'Uspokój swoich', opis: 'Mniej fauli i kartek przez 15 minut, ale też mniej walki.' },
  prowokacja: { nazwa: 'Zagadaj ławkę rywala', opis: 'Rywal może się zagotować: gra gorzej i fauluje. Gdy się nie uda, zagotujemy się my.' },
};
/** {d} drużyna. Udana i nieudana rozmowa. */
export const KOMENTARZ_ROZMOWY: Record<RozmowaLawki, readonly [string, string]> = {
  protest: ['{d}: trener rozłożył ręce i coś tłumaczy. Sędzia kiwa głową.', '{d}: trener pokazuje linię, sędzia pokazuje ławkę.'],
  spokoj: ['{d}: „Spokojnie, panowie, spokojnie”. Nawet pies przy płocie usiadł.', ''],
  prowokacja: ['{d}: trener powiedział coś do ławki rywali. Tam już nikt nie siedzi.', '{d}: trener zaczepił ławkę rywali. Odpowiedzieli celniej.'],
};
export const KARTKA_TRENERA = { zolta: ' Żółta kartka dla trenera.', czerwona: ' Czerwona. Trener ogląda resztę meczu z trybun, obok sprzedawcy pestek.' } as const;

/* ---------- Analiza ---------- */

export const OPIS_DIAGNOZY: Record<Diagnoza, { nazwa: string; trening: string; trop: string }> = {
  koncowka: { nazwa: 'Siedliśmy w końcówce', trening: 'Tydzień interwałów pod górkę za remizą.', trop: 'Policz strzały i gole rywala po 70. minucie.' },
  srodek: { nazwa: 'Oddaliśmy środek pola', trening: 'Gra na dwa kontakty, aż zabraknie światła.', trop: 'Zobacz posiadanie i wykres przewagi.' },
  skutecznosc: { nazwa: 'Nie trafialiśmy', trening: 'Sto strzałów dziennie. Piłki zbiera ten, kto spudłuje.', trop: 'Porównaj nasze duże kropki na mapie strzałów z golami.' },
  obrona: { nazwa: 'Dziurawa obrona', trening: 'Ustawianie linii na sznurku od bielizny.', trop: 'Zobacz, czy rywal strzelał z bliska.' },
  dyscyplina: { nazwa: 'Kartki i faule', trening: 'Odbiór bez faulu. Kto fauluje, myje autokar.', trop: 'Zajrzyj do kartek i fauli.' },
  pech: { nazwa: 'Zwykły pech', trening: 'Nic nie zmieniamy, robimy swoje i kupujemy podkowę.', trop: 'Tak bywa, gdy okazji mieliśmy więcej, a gole strzelił rywal.' },
};
export const WYNIK_DIAGNOZY = ['Chybiona diagnoza. Tydzień poszedł nie na to, co trzeba.', 'Blisko. To też nam szkodziło, choć nie najbardziej.', 'Trafiona diagnoza. Drużyna wie, co poprawić.'] as const;

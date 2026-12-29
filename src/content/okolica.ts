import type { Gadzet, MiejsceWsi } from '../sim/model/typy.ts';
import type { Zdarzenie } from './zdarzenia.ts';

export const OPIS_GADZETU: Record<Gadzet, { nazwa: string; opis: string; skutek: string; awaria: string }> = {
  grill: { nazwa: 'Klubowy grill z beczki', opis: 'Zespawany przez wujka kierownika. Pasuje na niego czterdzieści kiełbas.', skutek: 'Morale drużyny rośnie co tydzień o 0,3.', awaria: 'W klubowym grillu przepaliło się dno. Kiełbasa jest teraz z trawą.' },
  glosnik: { nazwa: 'Głośnik do szatni', opis: 'Gra głośno i tylko jedną kasetę. Kto ją włożył, nie wiadomo.', skutek: 'Po każdej wygranej morale rośnie dodatkowo o 1.', awaria: 'Głośnik w szatni zaczął charczeć i ucichł w połowie refrenu.' },
  ekspres: { nazwa: 'Ekspres do kawy', opis: 'Kupiony z likwidowanego banku. Dyrektor płakał, jak sprzedawał.', skutek: 'Kondycja drużyny wraca co tydzień szybciej o 1,5.', awaria: 'Ekspres pokazał błąd numer 47. Instrukcja kończy się na 46.' },
  stol: { nazwa: 'Stół do piłkarzyków', opis: 'Jeden zawodnik nie ma głowy, ale strzela najwięcej.', skutek: 'Drużyna jest lepiej zgrana: siła +0,15 w każdym meczu.', awaria: 'W stole do piłkarzyków pękł drążek obrońców.' },
  autokar: { nazwa: 'Autokar z duszą', opis: 'Rocznik 1979. Dusza wychodzi przez rurę wydechową.', skutek: 'Po meczu na wyjeździe drużyna odzyskuje 4 punkty kondycji.', awaria: 'Autokar stanął pod lasem. Kierowca mówi, że to świece albo klątwa.' },
};

/** Zdarzenia tylko dla klubów, które mają dany sprzęt. */
export const ZDARZENIA_GADZETOW: readonly Zdarzenie[] = [
  {
    id: 'g-grill-sasiad', poziomy: [8, 1], waga: 1, warunek: { gadzet: 'grill' },
    tytul: 'Dym nad płotem', opis: 'Sąsiad stadionu przyszedł z wiadrem wody. Mówi, że od wtorku pranie pachnie mu karkówką.',
    wybory: [
      { tekst: 'Zaproś go na kiełbasę', skutki: [{ typ: 'saldo', ile: -30 }, { typ: 'kibice', ile: 3 }], epilog: 'Sąsiad zjadł sześć. Pranie wiesza teraz bliżej boiska.' },
      { tekst: 'Przestaw grill pod trybunę', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'psuje', szansa: 0.25 }], epilog: 'Dym leci teraz na sektor gości. Nikt nie protestuje.' },
    ],
  },
  {
    id: 'g-grill-wojna', poziomy: [8, 1], waga: 1, warunek: { gadzet: 'grill', bohater: 'dowolny', drugi: true },
    tytul: 'Wojna o ruszt', opis: '{z} obraca kiełbasę co minutę. {z2} uważa, że kiełbasę obraca się raz. Szatnia podzieliła się na pół.',
    wybory: [
      { tekst: 'Obaj dostają po szczypcach', skutki: [{ typ: 'morale', ile: 3 }, { typ: 'klotnia', szansa: 0.3 }], epilog: 'Zawody trwały godzinę. Wygrał pies kierownika.' },
      { tekst: 'Grilluje tylko trener', skutki: [{ typ: 'moraleZ', ile: -3 }, { typ: 'moraleZ2', ile: -3 }], epilog: 'Kiełbasa wyszła surowa w środku. Nikt nie odważył się tego powiedzieć.' },
    ],
  },
  {
    id: 'g-glosnik', poziomy: [8, 1], waga: 1, warunek: { gadzet: 'glosnik', bohater: 'dowolny', drugi: true },
    tytul: 'Kto rządzi muzyką', opis: '{z} puszcza przed treningiem disco z wesela. {z2} schował mu kasetę i nie chce powiedzieć gdzie.',
    wybory: [
      { tekst: 'Dyżury przy głośniku co tydzień', skutki: [{ typ: 'morale', ile: 2 }], epilog: 'W grafiku są już trzy wymiany, dwie łapówki i jeden bramkarz z akordeonem.' },
      { tekst: 'Najgłośniej jak się da, niech się dogadają', skutki: [{ typ: 'morale', ile: 4 }, { typ: 'klotnia', szansa: 0.35 }, { typ: 'psuje', szansa: 0.2 }], epilog: 'Słychać było w sąsiedniej gminie. Zadzwonili z pytaniem o tytuł.' },
      { tekst: 'Tydzień ciszy', skutki: [{ typ: 'morale', ile: -2 }, { typ: 'sila', ile: 0.5 }], epilog: 'W ciszy usłyszeli wreszcie, co trener mówi o ustawieniu.' },
    ],
  },
  {
    id: 'g-ekspres', poziomy: [8, 1], waga: 1, warunek: { gadzet: 'ekspres', bohater: 'dowolny' },
    tytul: 'Jedenaste espresso', opis: '{z} odkrył guzik „podwójna mocna”. Od rana biega wokół boiska i liczy słupki w płocie.',
    wybory: [
      { tekst: 'Niech biega, szkoda energii', skutki: [{ typ: 'moraleZ', ile: 5 }, { typ: 'kondycja', ile: -2 }], epilog: 'Słupków jest 214. Policzył dwa razy, dla pewności.' },
      { tekst: 'Kawa tylko do południa', skutki: [{ typ: 'moraleZ', ile: -4 }, { typ: 'kondycja', ile: 3 }], epilog: 'Na ekspresie wisi kłódka. Klucz ma księgowa, więc nikt nie prosi.' },
    ],
  },
  {
    id: 'g-ekspres-serwis', poziomy: [8, 1], waga: 1, warunek: { gadzet: 'ekspres' },
    tytul: 'Odkamienianie', opis: 'Ekspres żąda odkamienienia i nie odpuszcza. Kierownik proponuje ocet, bo na czajnik pomógł.',
    wybory: [
      { tekst: 'Kup porządny środek', skutki: [{ typ: 'saldo', ile: -40 }], epilog: 'Ekspres podziękował napisem po włosku. Chyba podziękował.' },
      { tekst: 'Niech będzie ocet', skutki: [{ typ: 'psuje', szansa: 0.4 }, { typ: 'morale', ile: 1 }], epilog: 'Kawa smakuje jak ogórki. Dwóm zawodnikom to odpowiada.' },
    ],
  },
  {
    id: 'g-stol', poziomy: [8, 1], waga: 1, warunek: { gadzet: 'stol', bohater: 'dowolny', drugi: true },
    tytul: 'Finał mistrzostw szatni', opis: '{z} i {z2} grają w piłkarzyki o honor i drożdżówkę. Jest 9:9. Trening zaczął się kwadrans temu.',
    wybory: [
      { tekst: 'Daj im skończyć', skutki: [{ typ: 'morale', ile: 4 }, { typ: 'klotnia', szansa: 0.25 }], epilog: 'Piłeczka wpadła za grzejnik. Remis i drożdżówka na pół.' },
      { tekst: 'Zabierz piłeczkę', skutki: [{ typ: 'moraleZ', ile: -4 }, { typ: 'moraleZ2', ile: -4 }, { typ: 'sila', ile: 0.5 }], epilog: 'Trenowali w skupieniu. Potem grali korkiem od oranżady.' },
    ],
  },
  {
    id: 'g-autokar', poziomy: [8, 1], waga: 1, warunek: { gadzet: 'autokar', mecz: 'wyjazd' },
    tytul: 'Autokar nie chce', opis: 'Silnik kręci, ale się nie przekonuje. Do odjazdu zostało dwadzieścia minut. Kierowca pyta, kto jest najcięższy.',
    wybory: [
      { tekst: 'Wszyscy pchamy', skutki: [{ typ: 'kondycja', ile: -4 }, { typ: 'morale', ile: 4 }], epilog: 'Ruszył z górki. Lewy obrońca dogonił go dopiero przy krzyżu.' },
      { tekst: 'Zadzwoń po mechanika', skutki: [{ typ: 'saldo', ile: -80 }], epilog: 'Mechanik kopnął raz, dokładnie tam, gdzie trzeba. Za kopnięcie wystawił rachunek.' },
      { tekst: 'Jedźcie, jak kto może', skutki: [{ typ: 'morale', ile: -3 }, { typ: 'sila', ile: -0.5 }], epilog: 'Dojechali maluchem, traktorem i pekaesem. Bramkarz do dziś nie mówi, czym.' },
    ],
  },
  {
    id: 'g-autokar-wesele', poziomy: [8, 5], waga: 1, warunek: { gadzet: 'autokar' },
    tytul: 'Pożycz pan autokar', opis: 'Sołtys wydaje córkę za mąż i potrzebuje autokaru na sobotę. Obiecuje zatankować i nie śpiewać.',
    wybory: [
      { tekst: 'Pożycz', skutki: [{ typ: 'saldo', ile: 120 }, { typ: 'kibice', ile: 2 }, { typ: 'psuje', szansa: 0.3 }], epilog: 'Autokar wrócił z balonami. Balony zostają, bo podobno przynoszą punkty.' },
      { tekst: 'Odmów, to sprzęt sportowy', skutki: [{ typ: 'kibice', ile: -2 }], epilog: 'Goście pojechali przyczepą. Było, jak mówią, przewiewnie.' },
    ],
  },
];

export const OPIS_WSI: Record<MiejsceWsi, { nazwa: string; opis: string; skutek: string; otwarcie: string; gasnie: string; zamkniecie: string; ratunek: string }> = {
  przystanek: {
    nazwa: 'Przystanek przy boisku', opis: 'Wiata, ławka i rozkład, w który nikt nie wierzy.', skutek: 'Kibice +1,5%',
    otwarcie: 'Pekaes staje teraz przy boisku. Rozkład wisi, autobus czasem też.', gasnie: 'Pekaes zapowiada, że zlikwiduje kurs do nas. Wiata już przecieka.',
    zamkniecie: 'Autobus przy boisku już nie staje. Na wiacie suszy się pranie.', ratunek: 'Kurs pekaesu uratowany. Kierowca kibicuje nam od środy.',
  },
  sklep: {
    nazwa: 'Sklep „U Halinki”', opis: 'Chleb, gwoździe i bilety na mecz przy jednej kasie.', skutek: 'Raty sponsora +2%',
    otwarcie: 'Przy boisku otwarto sklep. Właścicielka daje rabat za znajomość składu.', gasnie: 'Sklep przy boisku skraca godziny i wyprzedaje oranżadę. Ruch już nie ten.',
    zamkniecie: 'Sklep zabity deskami. Na drzwiach kartka: „Wrócę po awansie”.', ratunek: 'Sklep zostaje. Halinka mówi, że wierzyła, ale towar miała już spakowany.',
  },
  plac: {
    nazwa: 'Plac zabaw', opis: 'Zjeżdżalnia, huśtawki i piaskownica z bramką z cegieł.', skutek: 'Juniorzy rozwijają się o 4% szybciej',
    otwarcie: 'Gmina postawiła plac zabaw. Dzieci grają na nim w piłkę, bo zjeżdżalnia robi za słupek.', gasnie: 'Huśtawka skrzypi, a gmina nie ma na smar. Plac zabaw niszczeje.',
    zamkniecie: 'Plac zabaw ogrodzono taśmą. Dzieci poszły grać w cudzej wsi.', ratunek: 'Rodzice sami odmalowali plac zabaw. Trochę też siebie.',
  },
  droga: {
    nazwa: 'Asfalt do samego boiska', opis: 'Równy jak stół. Wójt przejechał się po nim cztery razy.', skutek: 'Kibice +1,5%',
    otwarcie: 'Do boiska prowadzi nowy asfalt z pasami. Pierwszy mandat już wystawiono.', gasnie: 'Na drodze do boiska pojawiły się dziury. Gmina twierdzi, że to spowalniacze.',
    zamkniecie: 'Po asfalcie zostało wspomnienie i koleiny. Do boiska znowu jedzie się z duszą na ramieniu.', ratunek: 'Dziury załatane przed niedzielą. Ktoś zasadził w jednej bratek.',
  },
  mural: {
    nazwa: 'Mural na stodole', opis: 'Piłkarz w naszych barwach. Malarz twierdzi, że to nikt konkretny.', skutek: 'Kibice +1%, juniorzy +1%',
    otwarcie: 'Na stodole przy boisku powstał mural w barwach klubu. Krowy się przyzwyczajają.', gasnie: 'Mural na stodole blaknie. Z piłkarza został głównie but.',
    zamkniecie: 'Mural zamalowano na szaro. Podobno taniej wychodzi.', ratunek: 'Kibice odnowili mural w jedną noc. Piłkarz ma teraz sześć palców.',
  },
};

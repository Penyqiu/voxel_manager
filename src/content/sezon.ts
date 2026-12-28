import type { MiejsceObozu, NaciskObozu, Sedzia, Sparing, StanMurawy, Suwak } from '../sim/model/typy.ts';
import type { Zdarzenie } from './zdarzenia.ts';

export const OPIS_SEDZIEGO: Record<Sedzia, { nazwa: string; przydomek: string; opis: string; rada: string; ostrosc: Suwak }> = {
  aptekarz: { nazwa: 'Ryszard Miarka', przydomek: 'drobiazgowy', opis: 'Gwiżdże nawet za krzywe spojrzenie. Miejsce faulu odmierza krokami.', rada: 'Graj miękko. Każde dotknięcie skończy się gwizdkiem.', ostrosc: -1 },
  drzemka: { nazwa: 'Mieczysław Drzemka', przydomek: 'pobłażliwy', opis: 'Gwizdek nosi głównie dla ozdoby. Kartek zapomina z domu.', rada: 'Możesz grać ostro. Zanim gwizdnie, akcja się skończy.', ostrosc: 1 },
  kartonik: { nazwa: 'Roman Kartonik', przydomek: 'kartkowicz', opis: 'Kartki wyjmuje szybciej, niż inni wyjmują chusteczkę.', rada: 'Graj miękko i nie dyskutuj z nim. On tylko na to czeka.', ostrosc: -1 },
  swojak: { nazwa: 'Stefan Swojak', przydomek: 'gospodarski', opis: 'Po meczu zostaje na obiedzie u gospodarzy. Gościom gwiżdże wszystko.', rada: 'U siebie śmiało. Na wyjeździe nie szarżuj, bo każdy gwizdek będzie przeciw tobie.', ostrosc: 0 },
  wapno: { nazwa: 'Eugeniusz Wapno', przydomek: 'od karnych', opis: 'Na jedenasty metr pokazuje chętniej niż kelner na wolny stolik.', rada: 'Wyznacz dobrego strzelca karnych i nie fauluj przy własnej bramce.', ostrosc: -1 },
  rowniak: { nazwa: 'Halina Równiak', przydomek: 'sprawiedliwa', opis: 'Widzi wszystko i nie boi się nikogo. Nawet prezesów.', rada: 'Graj swoje. Z nią da się też normalnie porozmawiać.', ostrosc: 0 },
};

export const OSTROSC_OPIS: Record<Suwak, { nazwa: string; opis: string }> = {
  '-1': { nazwa: 'miękka', opis: 'Mniej fauli, kartek i karnych. Za to rozpędzonego rywala nikt nie zatrzyma faulem.' },
  0: { nazwa: 'zwykła', opis: 'Bez premii i bez kosztu.' },
  1: { nazwa: 'twarda', opis: 'Mocniejsza obrona, za to więcej fauli, kartek i rzutów wolnych.' },
};

export const OPIS_MURAWY: Record<StanMurawy, { nazwa: string; opis: string }> = {
  sucha: { nazwa: 'sucha', opis: 'Piłka toczy się, gdzie trzeba.' },
  mokra: { nazwa: 'mokra', opis: 'Śliska piłka ucieka bramkarzom. Szybkie tempo trochę pomaga.' },
  bloto: { nazwa: 'błoto', opis: 'Podania grzęzną, a nogi ważą dwa razy tyle. Lepiej grać szybko i do przodu. Wysoki pressing się nie opłaca.' },
  snieg: { nazwa: 'śnieg', opis: 'Kto się spieszy, ten leży. Zwolnij tempo i nie goń wysokim pressingiem.' },
};

/* ---------- Powracający rywal ---------- */

export const NEMEZISI = ['Ireneusz Pyszałek', 'Bonifacy Ważny', 'Waldemar Przechera', 'Kazimierz Najlepszy', 'Zdzisław Wiemlepiej', 'Leonard Bufoniak'] as const;

/** Jego słowa w gazecie. {klub} to nasz klub, a {jego} to klub, który prowadzi. */
export const SLOWA_NEMEZISA = {
  wita: ['Słyszałem, że {klub} ma nowego trenera. Współczuję. Trenerowi i klubowi.'],
  wygrana: ['Wygrali? Ślepej kurze też czasem piłka spadnie pod nogi.', 'Gratuluję. Naprawdę. Proszę to napisać drobnym drukiem.', 'Rywal grał w dziesięciu. A, w jedenastu? To jeszcze gorzej o nim świadczy.', 'Oglądałem. Zasnąłem w dwunastej minucie i nic nie straciłem.'],
  remis: ['Remis to wynik dla ludzi, którzy boją się podjąć decyzję.', 'Punkt? Ja za taki mecz oddałbym jeden z własnych.', 'Dwie drużyny chciały nie przegrać. Obie wygrały ze snem kibiców.'],
  porazka: ['Szkoda mi ich. Nie na tyle, żeby przestać się śmiać.', 'Mówiłem, że tak będzie. Mówię tak co tydzień i zwykle mam rację.', 'Trener rywali prosił mnie o radę. Poradziłem ogródek działkowy.', 'Moja babcia ustawiłaby ten mur lepiej. A babcia gra w kanastę.'],
  pokonal: ['Uczeń znów spóźnił się na lekcję. {jego} pozdrawia.', 'To nie był mecz, to był wykład. Proszę o notatki.'],
  przegral: ['Boisko było krzywe. W obie połowy, w naszą stronę.', 'Przegraliśmy tylko na tablicy. Moralnie prowadziliśmy.'],
  zremisowal: ['Daliśmy im punkt. Święta idą, trzeba być człowiekiem.'],
  kupil: ['{z} wreszcie będzie miał prawdziwego trenera. Dziękuję za wychowanie.'],
  odmowa: ['Nie chcieli sprzedać. Trudno, zapytam jeszcze raz, kiedy zbankrutują.'],
  nowyKlub: ['Tęskniliście? {jego} dostaje najlepszego trenera w tej lidze. Znowu się spotkamy.'],
  wyzej: ['Pozdrawiam z wyższej ligi. Widok jest piękny, was już prawie nie widać.'],
  nad: ['Skończyliśmy wyżej niż {klub}. Jak zawsze, kiedy liczy się naprawdę.'],
  pod: ['Tabela kłamie. Zresztą sezon to za mało, żeby ocenić geniusz.'],
} as const;

/** Tydzień przed meczem z nim. {nemezis} to jego nazwisko. Skutek `nemezis` podnosi stawkę spotkania. */
export const ZDARZENIA_NEMEZISA: readonly Zdarzenie[] = [
  { id: 'nemezis-wywiad', poziomy: [8, 1], waga: 1, tytul: 'Wywiad na całą stronę', opis: '{nemezis} opowiada w gazecie, że {klub} to „drużyna z plebiscytu na najsmutniejszą szatnię”. Obok jest jego zdjęcie z pucharem. Puchar jest za wędkarstwo.', wybory: [
    { tekst: 'Odpowiedz w tej samej gazecie', skutki: [{ typ: 'nemezis', ile: 1 }, { typ: 'kibice', ile: 4 }], epilog: 'Redakcja dodrukowała nakład. Gmina żyje jednym meczem.' },
    { tekst: 'Powieś wywiad w szatni', skutki: [{ typ: 'nemezis', ile: 1 }, { typ: 'sila', ile: 1 }, { typ: 'morale', ile: -2 }], epilog: 'Ktoś dorysował mu wąsy. Potem rogi. Trening był wyjątkowo głośny.' },
    { tekst: 'Zawiń w to śledzie', skutki: [{ typ: 'morale', ile: 2 }], epilog: 'Śledzie smakowały. Drużyna poszła spać spokojna.' }] },
  { id: 'nemezis-kawa', poziomy: [8, 1], waga: 1, tytul: 'Kawa na stacji', opis: '{nemezis} stoi przed Tobą w kolejce na stacji benzynowej. „O, kolega po fachu! Postawię kawę, bo po sobocie nie będzie Cię stać.”', wybory: [
    { tekst: 'Postaw mu dwie', skutki: [{ typ: 'portfel', ile: -1 }, { typ: 'nemezis', ile: 1 }, { typ: 'kibice', ile: 3 }], epilog: 'Pani z kasy opowiedziała to całej wsi. Wersja z trzecią kawą jest już legendą.' },
    { tekst: 'Spytaj, jak zagra', skutki: [{ typ: 'sila', ile: 0.7, szansa: 0.5 }, { typ: 'sila', ile: -0.4, szansa: 0.3 }], epilog: 'Mówił dwadzieścia minut. Połowa to prawda, tylko nie wiadomo która.' },
    { tekst: 'Zatankuj i jedź', skutki: [{ typ: 'zaufanie', ile: 1 }], epilog: 'Prezes ceni ludzi, którzy tankują i jadą.' }] },
  { id: 'nemezis-plakat', poziomy: [8, 1], waga: 1, tytul: 'Plakat na przystanku', opis: 'Na przystanku wisi plakat meczu. Na nim {nemezis} w rozmiarze naturalnym, a Ty w rozmiarze znaczka pocztowego.', wybory: [
    { tekst: 'Doklej swoje zdjęcie', skutki: [{ typ: 'nemezis', ile: 1 }, { typ: 'frekwencja', mnoznik: 1.1 }], epilog: 'Zdjęcie jest z dowodu, więc wyglądasz groźnie. Ludzie przyjdą zobaczyć.' },
    { tekst: 'Obiecaj zwycięstwo kibicom', skutki: [{ typ: 'nemezis', ile: 2 }, { typ: 'kibice', ile: 6 }], epilog: 'Obietnica poszła w wieś. Teraz lepiej jej dotrzymać.' },
    { tekst: 'Zostaw plakat w spokoju', skutki: [{ typ: 'morale', ile: 1 }], epilog: 'W nocy zdjął go wiatr. Wiatr też ma swoje zdanie.' }] },
];

/* ---------- Obóz ---------- */

export const OPIS_OBOZU: Record<MiejsceObozu, { nazwa: string; opis: string }> = {
  remiza: { nazwa: 'Boisko za remizą', opis: 'Nic nie kosztuje. Śpicie w domach, a syrena budzi wszystkich o szóstej.' },
  jezioro: { nazwa: 'Ośrodek nad jeziorem', opis: 'Domki, komary i miękka plaża. Mało urazów.' },
  gory: { nazwa: 'Schronisko w górach', opis: 'Podbiegi z plecakami. Duże zyski i większe ryzyko urazów.' },
  zagranica: { nazwa: 'Wyjazd do ciepłych krajów', opis: 'Trawa jak dywan i basen. Prezes blednie na widok rachunku.' },
};
export const OPIS_NACISKU: Record<NaciskObozu, { nazwa: string; opis: string }> = {
  bieganie: { nazwa: 'Bieganie', opis: 'Szybszy powrót kondycji po obozie. Męczy i grozi urazami.' },
  pilka: { nazwa: 'Zajęcia z piłką', opis: 'Rozwój cech jak za kilka dodatkowych tygodni treningu.' },
  ognisko: { nazwa: 'Zgranie i ognisko', opis: 'Lepsza gra razem i nastroje, szansa na zgodę w szatni. Czasem ktoś przesadzi.' },
};
export const OPIS_SPARINGU: Record<Sparing, { nazwa: string; opis: string }> = {
  brak: { nazwa: 'Bez sparingu', opis: 'Mniej ryzyka, mniej nauki.' },
  slabszy: { nazwa: 'Słabszy rywal', opis: 'Zwycięstwo poprawi humory, a wpadka zaboli.' },
  rowny: { nazwa: 'Równy rywal', opis: 'Uczciwy sprawdzian.' },
  mocniejszy: { nazwa: 'Mocniejszy rywal', opis: 'Najwięcej uczy. Porażki nikt nie weźmie do serca.' },
};
export const RELACJE_Z_OBOZU = {
  bieganie: ['Bieg na czas wygrał kucharz. Od jutra biega z drużyną.', 'Trasa miała mieć pięć kilometrów. Mapę trzymał bramkarz, więc wyszło dziewięć.', 'Pulsometr pokazał, że drużyna żyje. Nikt się nie spodziewał.'],
  pilka: ['Trzy godziny gry na małe bramki. Jedną zjadła koza.', 'Ćwiczyliście podania do upadłego. Upadli prawie wszyscy.', 'Piłek wyjechało dwadzieścia, wróciło czternaście. Bilans i tak najlepszy od lat.'],
  ognisko: ['Gitara miała cztery struny, a repertuar dwie piosenki. Śpiewali do drugiej.', 'Kiełbasa spadła w popiół. Kapitan zjadł ją pierwszy i zdobył szacunek.', 'Przy ogniu wyszło na jaw, kto chrapie. Pokoje podzielono od nowa.'],
  wpadka: ['{z} wracał z ogniska przez las i trafił do sąsiedniego powiatu. Wróci za tydzień.', '{z} założył się, że przepłynie jezioro. Przepłynął. Teraz leży z gorączką.'],
  wpadkaZimna: ['{z} zasnął przy ognisku bez czapki. Teraz leży z gorączką.'],
} as const;

/* ---------- Transparenty ---------- */

/** {r} to rywal, {w} to wynik, {n} to nazwisko trenera, który wciąż wraca. */
export const TRANSPARENTY = {
  derby: ['MIEDZA JEST NASZA', 'DZIŚ NIE POŻYCZAMY GRABI'],
  nemezis: ['{n}, WRACAJ DO DOMU', '{n}? NIE ZNAMY'],
  pogrom: ['{w}! OPRAWIĆ W RAMKĘ', 'JESZCZE JEDEN! PO {w}?'],
  wygrana: ['TAK TRZYMAĆ PO {w}', 'W NIEDZIELĘ PO SUMIE BYŁO {w}'],
  porazka: ['{w}? BYLIŚMY W TOALECIE', 'PO {w} JUŻ TYLKO LEPIEJ'],
  kleska: ['{w}. ODDAJCIE ZA BILET', 'NAWET KRET SIĘ WSTYDZI'],
  lider: ['LIDER JEST Z NASZEJ WSI', 'PROSIMY NIE BUDZIĆ LIDERA'],
  dol: ['WALCZYĆ, NIE SPACEROWAĆ', 'TABELA WISI DO GÓRY NOGAMI'],
  awans: ['NOWA LIGA, TA SAMA KIEŁBASA'],
  puchar: ['PUCHAR STOI NA LODÓWCE'],
  seria: ['{ile} MECZÓW BEZ PORAŻKI'],
  afera: ['SĘDZIA NIE JEST NA SPRZEDAŻ'],
  zle: ['ZARZĄD NA DRZEWO', 'GDZIE JEST DRUŻYNA?'],
  idol: ['{z} NA SOŁTYSA'],
  zima: ['ODŚNIEŻYLIŚMY WAM, TERAZ GRAĆ'],
  bloto: ['KTO NIE UPADNIE, STAWIA'],
  zwykle: ['CAŁA WIEŚ Z WAMI', 'GOL ALBO GRABIE', 'DO BOJU, KIEŁBASA CZEKA'],
} as const;

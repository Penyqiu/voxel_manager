import { wydarzenie } from './budowaZdarzen.ts';
import type { Zdarzenie } from './zdarzenia.ts';

/**
 * Dawni zawodnicy wracają jako rywale, trenerzy i sponsorzy. {d} to dawny zawodnik, {d-rok} to sezon, w którym odszedł,
 * {d-mecze} to jego dorobek u nas, a {d-klub} to klub, w którym teraz gra.
 */
const POWROTY: readonly Zdarzenie[] = [
  /* ---------- Gra przeciwko nam ---------- */
  wydarzenie('powrot-brawa', { dawny: { los: 'rywal', uczucie: 'cieple' }, mecz: 'dom' }, 'Stary znajomy w szatni gości',
    '{d} wraca na nasze boisko w koszulce rywala. U nas ma {d-mecze}. Odruchowo wszedł do naszej szatni i powiesił kurtkę na swoim haku.',
    ['Przywitaj go kwiatami przed meczem', 'Wzruszył się, kibice też. Kwiaciarka spod kościoła sprzedała wszystko.', { typ: 'saldo', ile: -60 }, { typ: 'kibice', ile: 4 }, { typ: 'uczucie', ile: 15 }],
    ['Zapytaj przy kawie, jak grają', 'Gadał dwadzieścia minut. Potem się zorientował i poprosił, żeby to zostało między wami.', { typ: 'sila', ile: 1.2, szansa: 0.6 }, { typ: 'uczucie', ile: -8 }],
    ['Zostaw mu hak, ale zamknij drzwi', 'Hak zostaje jego. Tak postanowiła szatnia, przez aklamację.', { typ: 'morale', ile: 2 }, { typ: 'uczucie', ile: 5 }]),
  wydarzenie('powrot-zadra', { dawny: { los: 'rywal', uczucie: 'zimne' }, mecz: 'dowolny' }, 'On to pamięta',
    '{d} gra teraz w klubie {d-klub} i od tygodnia opowiada w sklepie, co z nami zrobi. Od rozstania w sezonie {d-rok} minęło trochę czasu, ale nie dla niego.',
    ['Zadzwoń i przeproś', 'Milczał długo. Potem powiedział, że i tak strzeli, ale już bez złości.', { typ: 'uczucie', ile: 30 }, { typ: 'zaufanie', ile: -1 }],
    ['Przydziel mu osobistego opiekuna', 'Obrońca trenował całą noc. Głównie groźne miny.', { typ: 'sila', ile: 1 }, { typ: 'kondycja', ile: -2 }],
    ['Odpowiedz mu w gazecie', 'Gazeta dała to na pierwszą stronę, obok ceny żyta. Przyjdzie pół powiatu.', { typ: 'frekwencja', mnoznik: 1.15 }, { typ: 'uczucie', ile: -15 }, { typ: 'morale', ile: 2 }]),
  wydarzenie('powrot-busem', { dawny: { los: 'rywal', uczucie: 'cieple' }, mecz: 'wyjazd' }, 'Obiad u starego kolegi',
    'Jedziemy do klubu {d-klub}, a tam gra {d}. Zaprasza całą drużynę do siebie na rosół przed meczem. Twierdzi, że bez podtekstów.',
    ['Jedziemy na rosół', 'Rosół był znakomity. Dwóch zasnęło na rozgrzewce.', { typ: 'morale', ile: 5 }, { typ: 'kondycja', ile: -2 }, { typ: 'uczucie', ile: 10 }],
    ['Po meczu, nie przed', 'Zrozumiał. Rosół poczekał, kluski trochę mniej.', { typ: 'sila', ile: 0.4 }, { typ: 'morale', ile: 1 }]),

  /* ---------- Trener i pomocnik ---------- */
  wydarzenie('powrot-trener', { dawny: { los: 'trener', uczucie: 'cieple' } }, 'Ma gwizdek i dobre chęci',
    '{d} zrobił kurs trenerski i pyta, czy znajdzie się dla niego miejsce. Zna tu każdy kąt, łącznie z tym, gdzie chowaliście piłki przed kierownikiem.',
    ['Weź go do sztabu', 'Pierwszego dnia znalazł piłki, których szukano od jego odejścia.', { typ: 'doSztabu' }, { typ: 'uczucie', ile: 20 }, { typ: 'kibice', ile: 2 }],
    ['Niech poprowadzi jeden trening młodych', 'Pokazał im zwód z dawnych lat. Zwód wyszedł, kolano trochę mniej.', { typ: 'mlodzi', ile: 0.15 }, { typ: 'uczucie', ile: 5 }],
    ['Teraz nie mamy miejsca', 'Pokiwał głową i poszedł na trybunę. Na swoje dawne miejsce kibica.', { typ: 'uczucie', ile: -15 }]),
  wydarzenie('powrot-notes', { dawny: { los: 'trener', uczucie: 'zimne' }, mecz: 'dowolny' }, 'Podpowiada rywalom',
    'Na ławce klubu {rywal} usiądzie w tym tygodniu {d} jako doradca. Ma notes, a w nim wszystkie nasze rzuty rożne.',
    ['Zmień wszystkie ustalenia', 'Nowe znaki są tak tajne, że nasi też ich nie znają.', { typ: 'kondycja', ile: -3 }, { typ: 'sila', ile: 0.5 }],
    ['Zaproś go na rozmowę po latach', 'Przyszedł po przeprosiny, wyszedł z szalikiem. Notes zostawił na stole.', { typ: 'uczucie', ile: 30 }, { typ: 'reputacja', ile: -1 }],
    ['Niech czyta', 'Notes był z jego czasów. Połowa nazwisk już nie gra.', { typ: 'sila', ile: -0.6, szansa: 0.5 }]),
  wydarzenie('powrot-szkolka', { dawny: { los: 'trener', uczucie: 'cieple' } }, 'Szkółka pod lasem',
    '{d} prowadzi szkółkę dla dzieci i prosi o stare piłki. Obiecuje, że najzdolniejsi trafią najpierw do nas.',
    ['Oddaj piłki i dorzuć siatki', 'Dzieci wysłały laurkę. Kapitan powiesił ją nad swoim hakiem.', { typ: 'saldo', ile: -120 }, { typ: 'mlodzi', ile: 0.2 }, { typ: 'kibice', ile: 3 }, { typ: 'uczucie', ile: 10 }],
    ['Zrób u niego jeden trening pokazowy', 'Przyszło więcej rodziców niż na ligę. Zadawali trudniejsze pytania.', { typ: 'kondycja', ile: -3 }, { typ: 'reputacja', ile: 2 }, { typ: 'uczucie', ile: 8 }],
    ['Sami gramy starymi piłkami', 'Zrozumiał. Pamięta te piłki.', { typ: 'uczucie', ile: -5 }]),

  /* ---------- Firma i pieniądze ---------- */
  wydarzenie('powrot-firma', { dawny: { los: 'firma', uczucie: 'cieple' } }, 'Kiedyś boki, dziś okna',
    '{d} założył firmę i dobrze mu idzie. Mówi, że u nas nauczył się wszystkiego poza fakturami. Chce pomóc.',
    ['Poproś o przelew dla klubu', 'Przelew przyszedł tego samego dnia. W tytule: „za te wszystkie herbaty”.', { typ: 'saldo', ile: 450 }, { typ: 'uczucie', ile: -5 }],
    ['Niech dołoży się do raty sponsora', 'Jego reklama wisi obok zegara. Zegar stoi, firma działa.', { typ: 'stawkaSponsora', ile: 0.08 }, { typ: 'kibice', ile: 1 }],
    ['Zaproś go po prostu na mecz', 'Siedział na trybunie z synem i pokazywał mu, skąd kiedyś strzelił.', { typ: 'kibice', ile: 3 }, { typ: 'morale', ile: 3 }, { typ: 'uczucie', ile: 15 }]),
  wydarzenie('powrot-rachunek', { dawny: { los: 'firma', uczucie: 'zimne' } }, 'Rachunek sprzed lat',
    '{d} ma teraz firmę i działkę tuż za naszą bramką. Każda piłka, która tam spadnie, wraca z fakturą. Podobno ma to związek z rozstaniem w sezonie {d-rok}.',
    ['Zapłać i nie dyskutuj', 'Zapłacone. Piłki wróciły wypompowane, ale poskładane.', { typ: 'saldo', ile: -250 }, { typ: 'uczucie', ile: 5 }],
    ['Zanieś mu jego starą koszulkę', 'Otworzył drzwi, zobaczył numer i przestał liczyć piłki.', { typ: 'uczucie', ile: 35 }, { typ: 'kibice', ile: 2 }, { typ: 'morale', ile: -1 }],
    ['Postaw wyższą siatkę', 'Siatka stoi. On dokupił drabinę.', { typ: 'saldo', ile: -150 }, { typ: 'uczucie', ile: -10 }]),
  wydarzenie('powrot-chrzciny', { dawny: { los: 'firma', uczucie: 'cieple' } }, 'Wesele w klubie',
    '{d} wydaje córkę za mąż i pyta, czy może zrobić wesele na naszym obiekcie. Zapłaci, posprząta, a drużynę posadzi blisko orkiestry.',
    ['Zgoda, drużyna też przyjdzie', 'Bawili się do rana. Oczepiny wygrał rezerwowy bramkarz.', { typ: 'saldo', ile: 300 }, { typ: 'morale', ile: 5 }, { typ: 'kondycja', ile: -6 }, { typ: 'uczucie', ile: 15 }],
    ['Zgoda, ale drużyna śpi w domu', 'Spali. W niedzielę dostali tort pod drzwi szatni.', { typ: 'saldo', ile: 300 }, { typ: 'morale', ile: -2 }, { typ: 'uczucie', ile: 8 }],
    ['Murawa tego nie przeżyje', 'Wesele odbyło się w remizie. Nas posadzono przy wentylatorze.', { typ: 'uczucie', ile: -10 }]),

  /* ---------- Kibic ---------- */
  wydarzenie('powrot-trybuna', { dawny: { los: 'kibic', uczucie: 'cieple' } }, 'Najgłośniejszy na trybunie',
    '{d} przychodzi na każdy mecz i dyryguje dopingiem. Prosi tylko o bęben i o to, żeby go nie pytać, czy mógłby jeszcze zagrać.',
    ['Kup mu bęben', 'Bęben słychać w sąsiedniej gminie. Gmina przysłała pismo.', { typ: 'saldo', ile: -80 }, { typ: 'kibice', ile: 6 }, { typ: 'uczucie', ile: 10 }],
    ['Zapytaj, czy mógłby jeszcze zagrać', 'Wziął piłkę, podbił dwa razy i usiadł. Trybuna wstała.', { typ: 'morale', ile: 4 }, { typ: 'uczucie', ile: 3 }]),
  wydarzenie('powrot-gwizdy', { dawny: { los: 'kibic', uczucie: 'zimne' } }, 'Gwiżdże z pierwszego rzędu',
    '{d} siada na każdym meczu za naszą ławką i głośno przypomina, kogo się pozbyto. Ma dobrą pamięć i mocny głos.',
    ['Posadź go obok siebie na ławce', 'Przez pół godziny tłumaczył Ci mecz. W dwóch sprawach miał rację.', { typ: 'sila', ile: 0.5 }, { typ: 'uczucie', ile: 25 }, { typ: 'zaufanie', ile: -1 }],
    ['Załatw mu karnet na drugą stronę boiska', 'Z drugiej strony ma lepszą akustykę.', { typ: 'kibice', ile: -2 }, { typ: 'uczucie', ile: 3 }],
    ['Poproś orkiestrę, żeby grała głośniej', 'Trąbka kontra dawny zawodnik. Remis.', { typ: 'saldo', ile: -60 }, { typ: 'morale', ile: 2 }, { typ: 'uczucie', ile: -5 }]),
  wydarzenie('powrot-zdjecie', { dawny: { los: 'dowolny', uczucie: 'cieple' } }, 'Zdjęcie z szuflady',
    '{d} znalazł zdjęcie drużyny z sezonu {d-rok}. Wszyscy młodsi, trawa wyższa, a Ty z tym samym długopisem. Przysyła odbitkę i życzy powodzenia.',
    ['Powieś je w szatni', 'Młodzi pytają, kto to. Starsi opowiadają i za każdym razem strzelają gola więcej.', { typ: 'morale', ile: 4 }, { typ: 'uczucie', ile: 5 }],
    ['Daj je do gazety', 'Gazeta pomyliła podpisy. Kierownik drużyny wystąpił jako wicemistrz powiatu.', { typ: 'kibice', ile: 3 }, { typ: 'reputacja', ile: 1 }]),
];
/** Ta sama historia nie wraca szybciej niż po dwóch sezonach. */
export const ZDARZENIA_POWROTOW: readonly Zdarzenie[] = POWROTY.map((z) => ({ ...z, przerwa: 52 }));

/** Wiadomości bez decyzji. */
export const PO_MECZU_DAWNI = {
  golCieply: ['{d} strzelił nam gola i nie cieszył się. Podniósł ręce i przeprosił trybunę.', '{d} trafił do naszej bramki. Stary nawyk, mówi, na treningach też strzelał na tę stronę.'],
  golZimny: ['{d} strzelił nam gola i pobiegł prosto pod naszą ławkę. Pokazał na swoje nazwisko, literka po literce.', '{d} trafił i przyłożył dłoń do ucha. Nasza trybuna ucichła.'],
  przed: { cieple: 'W klubie {d-klub} gra {d}, nasz dawny zawodnik. Dostanie brawa.', zimne: 'W klubie {d-klub} gra {d}, którego się pozbyliśmy. Zagra z zadrą.' },
} as const;

/** Mecz pożegnalny: opis wyborów i to, co wydarzyło się na boisku. */
export const OPIS_GOSCI = {
  dawni: { nazwa: 'Stara paczka', opis: 'Dawni zawodnicy klubu. Brzuchy większe, podania te same.' },
  rywal: { nazwa: 'Rywal zza miedzy', opis: 'Przyjdą tłumy. Może też przyjść awantura.' },
  gwiazdy: { nazwa: 'Gwiazdy z telewizji', opis: 'Aktor, pogodynek i dwóch kabareciarzy. Drogo, ale każdy chce zdjęcie.' },
} as const;
export const GWIAZDY: readonly string[] = ['Pogodynek Bronisław Mżawka', 'Aktor Gustaw Kulisa', 'Raper MC Ziemniak', 'Kabareciarz Zenon Puenta', 'Prezenter Eligiusz Loteryjka', 'Kucharz Kazimierz Zasmażka'];
export const OPIS_PREZENTU = {
  zegarek: { nazwa: 'Zegarek z dedykacją', opis: 'Spóźnia się cztery minuty. Tak jak on na treningi.' },
  numer: { nazwa: 'Zastrzeżony numer', opis: 'Nikt już z nim nie zagra. Kibice to zapamiętają.' },
  posada: { nazwa: 'Posada w klubie', opis: 'Wejdzie do sztabu, jeśli jest wolne miejsce. Jeśli nie, dostanie słowo honoru.' },
} as const;
export const PRZEBIEG_POZEGNANIA = {
  ostatni: 'W ostatniej minucie obie drużyny stanęły, a {z} przeszedł z piłką przez całe boisko i strzelił. Bramkarz pomógł, jak umiał.',
  pudlo: 'W ostatniej minucie {z} dostał rzut karny i trafił w słupek. Powtarzał trzy razy, aż słupek się poddał. Sędzia uznał, że liczy się chęć.',
  burda: 'Po meczu ktoś przypomniał derby sprzed lat i zaczęła się przepychanka. Straty: trzy krzesła i jeden szalik.',
  zegarek: 'Prezes wręczył zegarek i przemawiał tak długo, że zegarek zdążył się spóźnić.',
  numer: 'Jego koszulka zawisła pod dachem. Pod tym numerem nikt już u nas nie zagra.',
  posada: 'Na koniec dostał gwizdek i klucze do magazynku. Od lata przychodzi do pracy bez korków.',
  obietnica: 'Na koniec dostał gwizdek i słowo prezesa, że miejsce w sztabie się znajdzie.',
  skromnie: '{z} pożegnał się po treningu: kwiaty, uścisk dłoni i sernik żony kierownika.',
} as const;

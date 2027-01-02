import type { Kraj } from '../sim/model/typy.ts';
import { wKraju as w } from './budowaZdarzen.ts';
import type { Zdarzenie } from './zdarzenia.ts';

/**
 * Nawiązania do kultury i piłki ośmiu krajów. To aluzje: bez prawdziwych nazwisk, klubów i marek.
 * Wydarzenia z `lata` czekają, aż rzecz, o której mówią, naprawdę się zdarzy.
 */
export const NAWIAZANIA_KRAJOW: readonly Zdarzenie[] = [
  /* ---------- Słowacja ---------- */
  w('slowacja', 'pierzyna', 'Babcia trzepie pierzynę', 'Nad stadionem stoi chata, a w niej babcia trzepie pierzynę. Za każdym razem pada śnieg. Mecz za dwie godziny.',
    ['Poproś babcię o przerwę', 'Babcia odłożyła trzepaczkę. Za bramką wyszło słońce.', { typ: 'kondycja', ile: 3 }, { typ: 'kibice', ile: 3 }],
    ['Pomóż jej trzepać', 'Napadało pół metra, a w szatni jest osiemnaście puchowych poduszek.', { typ: 'morale', ile: 6 }, { typ: 'kondycja', ile: -3 }], undefined, { tygodnie: [10, 18] }),
  w('slowacja', 'kolarz', 'Mistrz na jednym kole', '{z} naoglądał się mistrza świata z długimi włosami i na trening przyjechał na tylnym kole. Przednie ma w plecaku.',
    ['Niech uczy resztę', 'Trzech umie, czterech leży. Równowaga przy zastawianiu piłki dużo lepsza.', { typ: 'morale', ile: 5 }, { typ: 'kondycja', ile: -3 }],
    ['Dwa koła albo piechotą', 'Przyszedł piechotą. Na jednej nodze.', { typ: 'moraleZ', ile: -5 }, { typ: 'zaufanie', ile: 3 }], undefined, { bohater: 'dowolny', lata: [2015, 2100] }),
  w('slowacja', 'hokej', 'Lód zamiast murawy', 'Od złotego medalu hokeistów nikt tu nie chce grać w nic innego. Boisko zamarzło i połowa drużyny przyszła z kijami.',
    ['Trening na łyżwach', 'Wynik 14:11, w tym dwa gole obrońców na siedząco.', { typ: 'morale', ile: 7 }, { typ: 'kondycja', ile: -4 }],
    ['Posyp lód solą', 'Lód zniknął. Trawa też, ale wróci.', { typ: 'kondycja', ile: 2 }, { typ: 'kibice', ile: -4 }],
    ['Sprzedaj bilety na ślizgawkę', 'Cała dolina kręci piruety. Kasa kręci się razem z nią.', { typ: 'saldo', ile: 160 }, { typ: 'morale', ile: -1 }], { tygodnie: [12, 17], lata: [2002, 2100] }),
  w('slowacja', 'skarb', 'Skarb zbójnika', 'Przy kopaniu rowu znaleziono dzban. Legenda mówi, że to zbójnik schował, co zabrał bogatym. Skarbnik mówi, że klub jest biedny.',
    ['Rozdaj biednym, jak w legendzie', 'Rozdano. Legenda ma nowy rozdział i Pana w roli głównej.', { typ: 'kibice', ile: 9 }, { typ: 'reputacja', ile: 1 }],
    ['Weź do kasy klubu', 'Guziki, trzy talary i przepis na bryndzę. Przepis wart najwięcej.', { typ: 'saldo', ile: 170 }, { typ: 'kibice', ile: -3 }]),

  /* ---------- Czechy ---------- */
  w('czechy', 'majstrzy', 'Dwóch złotych rączek', 'Cieknący dach naprawia dwóch panów w beretach. Nie mówią ani słowa. Jeden piłuje drabinę, na której stoi drugi.',
    ['Nie przeszkadzaj', 'Dach stoi na boisku, boisko jest na dachu, a oni podają sobie ręce. Nie cieknie.', { typ: 'morale', ile: 6 }, { typ: 'saldo', ile: -60 }],
    ['Wezwij prawdziwą firmę', 'Firma przyjechała. Ci sami panowie, inny samochód.', { typ: 'saldo', ile: -130 }, { typ: 'kibice', ile: 3 }]),
  w('czechy', 'podcinka', 'Karny jak łyżeczką', '{z} chce strzelać karne tak jak pewien wąsaty rodak w finale mistrzostw: lekko, w środek, gdy bramkarz już leży.',
    ['Ćwiczcie codziennie', 'Bramkarz leży, piłka płynie, a starsi panowie na trybunie płaczą ze szczęścia.', { typ: 'silaZ', ile: 0.5 }, { typ: 'kibice', ile: 4 }],
    ['Strzelać mocno i nie filozofować', 'Mocno i w aut. Filozofia się obraziła.', { typ: 'moraleZ', ile: -5 }, { typ: 'zaufanie', ile: 2 }], undefined, { bohater: 'dowolny' }),
  w('czechy', 'wojak', 'Posłusznie melduję', '{z} na każde polecenie melduje posłusznie, że właśnie miał to zrobić, po czym opowiada historię o pewnym rzeźniku. Trening stoi od godziny.',
    ['Wysłuchaj do końca', 'Historia nie miała końca. Za to drużyna dawno się tak nie śmiała.', { typ: 'morale', ile: 7 }, { typ: 'kondycja', ile: -2 }],
    ['Dwadzieścia okrążeń', 'Melduje posłusznie, że zabłądził. Znaleziono go w gospodzie.', { typ: 'moraleZ', ile: -3 }, { typ: 'kibice', ile: 3 }],
    ['Mianuj go rzecznikiem klubu', 'Dziennikarze po konferencji nie wiedzą nic, ale są zachwyceni.', { typ: 'reputacja', ile: 1 }, { typ: 'zaufanie', ile: -2 }], { bohater: 'dowolny' }),
  w('czechy', 'geniusz', 'Geniusz, którego nikt nie widział', 'Miejscowi twierdzą, że spalonego, żarówkę i zmianę w przerwie wymyślił tutejszy geniusz. Spóźnił się tylko do urzędu patentowego. Chcą postawić mu pomnik.',
    ['Pomnik przy wejściu', 'Cokół jest, postaci brak. Podobno akurat wyszedł.', { typ: 'saldo', ile: -80 }, { typ: 'kibice', ile: 8 }],
    ['Zagraj jego ustawieniem', 'Notatki mówią: „Jedenastu z przodu, reszta z tyłu”. Zaskakująco działa.', { typ: 'sila', ile: 0.8 }, { typ: 'zaufanie', ile: -2 }]),

  /* ---------- Norwegia ---------- */
  w('norwegia', 'lis', 'Co mówi lis', 'Cały kraj śpiewa piosenkę o tym, jak robi lis. {z} podaje teraz w szatni wyłącznie lisie odgłosy.',
    ['Niech to będzie nasz okrzyk', 'Rywale nie wiedzą, co się dzieje. My też nie, ale głośniej.', { typ: 'kibice', ile: 7 }, { typ: 'reputacja', ile: -1 }],
    ['Zakaz lisa w szatni', 'Cisza trwała do obiadu. Potem ktoś zapytał, jak robi łoś.', { typ: 'moraleZ', ile: -4 }, { typ: 'kondycja', ile: 2 }], undefined, { bohater: 'dowolny', lata: [2013, 2100] }),
  w('norwegia', 'powolna', 'Telewizja pokaże wszystko', 'Telewizja, która nadawała na żywo siedem godzin jazdy pociągiem, chce pokazać schnięcie linii na naszym boisku. Bez reklam.',
    ['Zgoda, linia ma talent', 'Oglądała połowa kraju. W trzeciej godzinie przeszedł kot.', { typ: 'saldo', ile: 170 }, { typ: 'reputacja', ile: 1 }],
    ['Niech pokażą raczej mecz', 'Redakcja uznała, że w meczu dzieje się za dużo.', { typ: 'morale', ile: 3 }], undefined, { lata: [2009, 2100] }),
  w('norwegia', 'pokoj', 'Nagroda za święty spokój', '{z} pogodził dwóch sąsiadów kłócących się o odśnieżanie. Miasto chce mu za to wręczyć nagrodę pokojową: medal z czekolady.',
    ['Uroczysta gala w szatni', 'Przemówienie trwało minutę, medal pół minuty.', { typ: 'moraleZ', ile: 8 }, { typ: 'morale', ile: 2 }],
    ['Poproś, żeby pogodził też obrońców', 'Obrońcy podali sobie ręce. Piłki nadal nie.', { typ: 'morale', ile: 5 }, { typ: 'moraleZ', ile: -2 }], undefined, { bohater: 'dowolny' }),
  w('norwegia', 'robot', 'Blondyn ze stali', 'W sąsiednim mieście mieszkał kiedyś chłopak, który dziś strzela gole jak maszyna. Nasi juniorzy jedzą odtąd to, co on: sześć posiłków i ani jednego uśmiechu.',
    ['Kuchnia pracuje na trzy zmiany', 'Juniorzy urośli o rozmiar. Rachunek o dwa.', { typ: 'mlodzi', ile: 0.5 }, { typ: 'saldo', ile: -120 }],
    ['Gofry też są jedzeniem', 'Uśmiech wrócił. Gole przyjdą później.', { typ: 'morale', ile: 5 }], undefined, { lata: [2019, 2100] }),

  /* ---------- Szkocja ---------- */
  w('szkocja', 'lysina', 'Kamera i łysina', 'Mecze nagrywa teraz kamera, która sama śledzi piłkę. Ostatnie spotkanie to dziewięćdziesiąt minut głowy łysego sędziego liniowego.',
    ['Kup sędziemu czapkę', 'Kamera znalazła piłkę. Sędziemu jest ciepło i trochę smutno.', { typ: 'saldo', ile: -20 }, { typ: 'kibice', ile: 5 }],
    ['Sprzedaj nagranie', 'Cały świat ogląda głowę. Nikt nie pyta o wynik i dobrze.', { typ: 'saldo', ile: 190 }, { typ: 'reputacja', ile: -1 }], undefined, { lata: [2020, 2100] }),
  w('szkocja', 'niebieska', 'Wolność na rozgrzewce', '{z} obejrzał film o bohaterze z niebieską twarzą. Wjechał na rozgrzewkę konno, pół twarzy pomalował i krzyczy o wolności.',
    ['Pomaluj całą drużynę', 'Rywale grali ostrożnie. Farba schodzi trzeci tydzień.', { typ: 'sila', ile: 0.8 }, { typ: 'kibice', ile: 5 }, { typ: 'zaufanie', ile: -3 }],
    ['Wolność tak, koń nie', 'Koń wrócił na pastwisko, farba do puszki.', { typ: 'moraleZ', ile: -4 }, { typ: 'kondycja', ile: 2 }], undefined, { bohater: 'dowolny', mecz: 'dowolny' }),
  w('szkocja', 'pociag', 'Pociąg przez wiadukt', 'Drużyna jedzie na mecz parowozem po słynnym wiadukcie. W przedziałach siedzą dzieci w pelerynach i pytają bramkarza, do którego domu należy.',
    ['Do domu z kominem i garażem', 'Dzieci rozczarowane, bramkarz dumny. Kupił im po żabie z czekolady.', { typ: 'morale', ile: 5 }, { typ: 'portfel', ile: -1 }],
    ['Przydziel mu dom kapeluszem kierownika', 'Kapelusz długo myślał. Powiedział: „Ławka”.', { typ: 'kibice', ile: 6 }, { typ: 'morale', ile: 2 }], undefined, { mecz: 'wyjazd', lata: [2002, 2100] }),
  w('szkocja', 'owca', 'Dwie takie same owce', 'Po murawie chodzą dwie identyczne owce. Hodowca przysięga, że miał jedną, a obok mieszka profesor. {z} pyta, czy z napastnikiem też by się dało.',
    ['Zatrudnij obie do koszenia', 'Trawa równa. Zupełnie identyczna po obu stronach.', { typ: 'saldo', ile: 90 }, { typ: 'kibice', ile: 3 }],
    ['Zapytaj profesora o napastnika', 'Profesor prosi o sześć lat i włos. Napastnik jest łysy.', { typ: 'morale', ile: 6 }], undefined, { bohater: 'dowolny' }),

  /* ---------- Niemcy ---------- */
  w('niemcy', 'osmiornica', 'Ośmiornica typuje wynik', 'Miejscowe oceanarium ma ośmiornicę, która przed meczami wybiera małże z pudełek z herbami. Na mundialu jej koleżanka nie pomyliła się ani razu.',
    ['Poproś o typ na nasz mecz', 'Wybrała nas, potem rywali, a na końcu zjadła herb. Liczymy to za dobry znak.', { typ: 'morale', ile: 5 }, { typ: 'kibice', ile: 3 }],
    ['Dosyp małży do właściwego pudełka', 'Wybór jednomyślny, ośmioma głosami.', { typ: 'kibice', ile: 7 }, { typ: 'reputacja', ile: -1 }], undefined, { mecz: 'dowolny', lata: [2010, 2100] }),
  w('niemcy', 'tygrys', 'Ten sam skecz co roku', 'W sylwestra wszyscy oglądają ten sam skecz: starsza dama, lokaj i dywan z tygrysa. {z} odegrał go w szatni i osiem razy potknął się o bramkarza.',
    ['Ta sama procedura co roku', 'Tradycja uratowana. Bramkarz ma siniaki i brawa.', { typ: 'morale', ile: 7 }, { typ: 'kondycja', ile: -2 }],
    ['W tym roku bez lokaja', 'Szatnia zjadła kolację w ciszy. Nawet dywan był rozczarowany.', { typ: 'kondycja', ile: 3 }, { typ: 'morale', ile: -3 }], undefined, { bohater: 'dowolny', tygodnie: [12, 15] }),
  w('niemcy', 'pilki', 'Deszcz piłek tenisowych', 'Kibice nie chcą inwestora z zewnątrz i w dwunastej minucie rzucają na boisko piłki tenisowe. Obok przejechał samochodzik na pilota.',
    ['Stań po stronie kibiców', 'Trybuna śpiewa. Inwestor dziękuje i zabiera samochodzik.', { typ: 'kibice', ile: 9 }, { typ: 'zaufanie', ile: -4 }],
    ['Zbierz piłki i graj dalej', 'Zebrano trzysta sztuk. Klub otwiera sekcję tenisa.', { typ: 'saldo', ile: 120 }, { typ: 'kibice', ile: -3 }], undefined, { mecz: 'dom', lata: [2023, 2100] }),
  w('niemcy', 'balony', 'Dziewięćdziesiąt dziewięć balonów', 'Kibice chcą przed meczem wypuścić dziewięćdziesiąt dziewięć czerwonych balonów. Urząd pyta, dlaczego nie równo sto.',
    ['Puszczamy dziewięćdziesiąt dziewięć', 'Pięknie poleciały. Lotnisko dzwoniło tylko raz, za to równo o pełnej godzinie.', { typ: 'kibice', ile: 8 }, { typ: 'zaufanie', ile: -2 }],
    ['Dokup jeden dla porządku', 'Sto balonów, sto pieczątek. Urząd wzruszony.', { typ: 'saldo', ile: -40 }, { typ: 'zaufanie', ile: 4 }], undefined, { mecz: 'dom' }),

  /* ---------- Turcja ---------- */
  w('turcja', 'sol', 'Kucharz od soli', 'Przed stadionem kucharz w ciemnych okularach sypie sól po łokciu na stek. {z} zaczął tak sypać kredę na linię boczną.',
    ['Zaproś kucharza na mecz', 'Posolił murawę, sędziego i dwóch obrońców. Kolejka po autografy do rana.', { typ: 'kibice', ile: 8 }, { typ: 'saldo', ile: -90 }],
    ['Kreda prosto z wiadra', 'Linia prosta, zawodnik smutny i bez okularów.', { typ: 'moraleZ', ile: -4 }, { typ: 'zaufanie', ile: 2 }], undefined, { bohater: 'dowolny', lata: [2017, 2100] }),
  w('turcja', 'oko', 'Niebieskie oko', 'Babcia kapitana przyniosła wielkie szklane oko, które chroni przed urokiem. Chce je powiesić na poprzeczce.',
    ['Na poprzeczce', 'Strzał rywala trafił w oko i wrócił. Babcia skinęła głową.', { typ: 'sila', ile: 0.6 }, { typ: 'kibice', ile: 4 }, { typ: 'reputacja', ile: -1 }],
    ['Po małym dla każdego', 'Każdy ma swoje oko. Urok nie wie, od kogo zacząć.', { typ: 'saldo', ile: -50 }, { typ: 'morale', ile: 6 }]),
  w('turcja', 'hodza', 'Mędrzec tyłem na ośle', 'Na trening wjechał starzec siedzący na ośle tyłem do przodu. Twierdzi, że to osioł patrzy w złą stronę. Ma radę dla obrony.',
    ['Posłuchaj rady', '„Kto gubi krycie, niech szuka tam, gdzie jasno”. Nikt nie rozumie, wszyscy notują.', { typ: 'morale', ile: 5 }, { typ: 'mlodzi', ile: 0.2 }],
    ['Zapytaj o radę osła', 'Osioł milczał. Starzec uznał to za najmądrzejszą odpowiedź dnia.', { typ: 'kibice', ile: 6 }]),
  w('turcja', 'strzelec', 'Z ręką w kieszeni', 'Od igrzysk wszyscy mówią o strzelcu, który zdobył medal w zwykłej koszulce i z ręką w kieszeni. {z} chce tak wykonywać rzuty karne.',
    ['Spodenki z kieszenią dla niego', 'Spokój niesamowity. Kieszeń trzeba było doszyć.', { typ: 'moraleZ', ile: 8 }, { typ: 'kibice', ile: 3 }],
    ['Ręce przy sobie, okulary też', 'Strzela jak wszyscy. Czyli nerwowo.', { typ: 'moraleZ', ile: -4 }, { typ: 'zaufanie', ile: 2 }], undefined, { bohater: 'dowolny', lata: [2024, 2100] }),

  /* ---------- Włochy ---------- */
  w('wlochy', 'oferta', 'Propozycja nie do odrzucenia', 'W ciemnym gabinecie pan z kotem na kolanach mówi cicho, że jego siostrzeniec bardzo by chciał zagrać. Proponuje coś, czego się nie odrzuca: ciasteczka.',
    ['Weź ciasteczka i siostrzeńca na trening', 'Siostrzeniec biegał w garniturze. Ciasteczka wybitne.', { typ: 'saldo', ile: 130 }, { typ: 'morale', ile: -3 }],
    ['Odrzuć z szacunkiem', 'Pan pokiwał głową. Kot też. Rano w łóżku kierownika leżał pluszowy koń.', { typ: 'reputacja', ile: 2 }, { typ: 'zaufanie', ile: -1 }],
    ['Zapytaj, czy kot gra w obronie', 'Zapadła cisza, a potem śmiech. Kot dostał numer 13.', { typ: 'kibice', ile: 7 }]),
  w('wlochy', 'hydraulik', 'Hydraulik z wąsem', 'W szatni pękła rura. Przyszedł hydraulik w czerwonej czapce, skacze po skrzynkach i twierdzi, że szuka księżniczki. Rura sama się naprawiła.',
    ['Zapłać w monetach', 'Każda moneta robiła „dzyń”. Zostawił grzyba na szczęście.', { typ: 'saldo', ile: -60 }, { typ: 'morale', ile: 6 }],
    ['Zapytaj, czy pogra na skrzydle', 'Przez połowę skakał jak nikt. Potem wszedł do rury i tyle go widziano.', { typ: 'kibice', ile: 7 }, { typ: 'kondycja', ile: -2 }]),
  w('wlochy', 'pojedynek', 'W samo południe', '{z} i trener bramkarzy stoją naprzeciw siebie na pustym placu. Wiatr toczy suchy krzak, ktoś gwiżdże melodię, zbliżenie na oczy. Poszło o pożyczony suszarnik.',
    ['Niech rozstrzygną to karnymi', 'Trzy strzały, trzy spojrzenia. Suszarnik zmienił właściciela z honorem.', { typ: 'silaZ', ile: 0.3 }, { typ: 'morale', ile: 4 }],
    ['Kup drugi suszarnik', 'Muzyka ucichła. Krzak potoczył się do domu.', { typ: 'saldo', ile: -30 }, { typ: 'kondycja', ile: 2 }], undefined, { bohater: 'dowolny' }),
  w('wlochy', 'telefony', 'Telefon w sprawie sędziego', 'Od wielkiej afery każdy boi się telefonów. Dzwoni sekretarka: pyta, jakiego sędziego życzy sobie Pan na niedzielę. Po namyśle dodaje, że to ankieta.',
    ['Uczciwego', 'W słuchawce długa cisza. „Takiej rubryki nie mam”.', { typ: 'reputacja', ile: 2 }, { typ: 'kibice', ile: 3 }],
    ['Odłóż słuchawkę i nagraj to', 'Gazeta wydrukowała całą rozmowę. Zwłaszcza ciszę.', { typ: 'kibice', ile: 6 }, { typ: 'zaufanie', ile: -3 }], undefined, { mecz: 'dowolny', lata: [2006, 2100] }),

  /* ---------- Hiszpania ---------- */
  w('hiszpania', 'faks', 'Faks o północy', 'Ostatni dzień okna. Dokumenty wielkiego transferu utknęły w faksie, bo zabrakło minuty i papieru. Teraz cały kraj kupuje nowe faksy. Prezes pyta, czy my też.',
    ['Kup dwa', 'Jeden wysyła, drugi odbiera od pierwszego. Działa bezbłędnie.', { typ: 'saldo', ile: -90 }, { typ: 'zaufanie', ile: 5 }],
    ['Wyślij kierownika rowerem', 'Dojechał dzień wcześniej, na wszelki wypadek.', { typ: 'kibice', ile: 5 }, { typ: 'zaufanie', ile: -1 }], undefined, { lata: [2015, 2100] }),
  w('hiszpania', 'wiatraki', 'Rycerz i wiatraki', '{z} uparł się, że wiatraki za stadionem to rywale, i od rana na nie naciera. Masażysta jedzie za nim na osiołku.',
    ['Ustaw wiatraki w murze', 'Rzuty wolne nad wiatrakami. Dwa trafione, jedno skrzydło do wymiany.', { typ: 'silaZ', ile: 0.5 }, { typ: 'saldo', ile: -50 }],
    ['Nie odbieraj człowiekowi marzeń', 'Wrócił wieczorem, pokonany i szczęśliwy. Szatnia biła brawo.', { typ: 'moraleZ', ile: 7 }, { typ: 'kondycja', ile: -2 }], undefined, { bohater: 'dowolny' }),
  w('hiszpania', 'pomidory', 'Bitwa na pomidory', 'Miasto obrzuca się pomidorami i zaprasza drużynę. Bramkarz zapowiada czyste konto.',
    ['Idziemy w starych strojach', 'Bramkarz puścił osiemdziesiąt cztery. Stroje są teraz wyjazdowe.', { typ: 'morale', ile: 8 }, { typ: 'kondycja', ile: -3 }],
    ['Sprzedawaj bilety i ręczniki', 'Ręczniki poszły w kwadrans. Zupa też.', { typ: 'saldo', ile: 160 }, { typ: 'kibice', ile: 2 }], undefined, { tygodnie: [2, 8] }),
  w('hiszpania', 'maski', 'Napad w czerwonych strojach', 'Do kasy klubu weszło ośmiu ludzi w czerwonych kombinezonach i maskach malarza z wąsem. Kasjerka zapytała, czy to na zakupy, bo w kasie jest dwanaście monet.',
    ['To nasi, robią próbę oprawy', 'Oprawa wyszła świetnie. Śpiewali o partyzancie, nikt nie znał drugiej zwrotki.', { typ: 'kibice', ile: 8 }, { typ: 'zaufanie', ile: -2 }],
    ['Zaproponuj im kredyt', 'Popatrzyli na księgi i zostawili dwieście od siebie.', { typ: 'saldo', ile: 140 }, { typ: 'reputacja', ile: -1 }], undefined, { lata: [2017, 2100] }),
];

export interface SmaczkiKraju {
  /** Zmyślone firmy, które mogą zostać sponsorem. */
  firmy: readonly string[];
  /** Transparenty na naszym stadionie. */
  transparenty: readonly string[];
  /** Zdania komentatora: pudło i gol. Jak w `KOMENTARZ`: {z} strzelec, {w} wynik, {d} drużyna. */
  pudlo: readonly string[];
  gol: readonly string[];
  /** Jedno wydarzenie prywatne zamiast świniobicia. */
  zamiastSwiniobicia: { tytul: string; opis: string; uklad: string; epilogi: { zgoda: string; uklad: string; odmowa: string; ucieczka: string } };
}

export const SMACZKI: Record<Kraj, SmaczkiKraju> = {
  slowacja: {
    firmy: ['Bryndza u Bacy', 'Ciupagi Hurt', 'Kolejka na Szczyt', 'Korbacze Supeł', 'Wełna i Owca', 'Źródło Bąbelek'],
    transparenty: ['OWCE TEŻ KIBICUJĄ', 'BACA PATRZY'], pudlo: ['{z} posłał piłkę w dolinę. Przyniesie ją owczarek.', 'Nad bramką! {z} celował w szczyt i trafił.'], gol: ['{z} trafia! Echo w górach liczy to trzy razy, a jest {w}.'],
    zamiastSwiniobicia: { tytul: 'Redyk', opis: 'Owce schodzą z hal i cała rodzina idzie za nimi z dzwonkami. {z} prosi o wolne i obiecuje ser.', uklad: 'Przypilnuj pierwszej setki i wracaj',
      epilogi: { zgoda: '{z} wrócił z serem i dzwonkiem. Dzwonek wisi w szatni.', uklad: '{z} przybiegł na mecz, a za nim trzy owce.', odmowa: '{z} zagrał. Przez cały mecz liczył rywali, jak owce.', ucieczka: '{z} poszedł za stadem. Stado wiedziało, dokąd.' } },
  },
  czechy: {
    firmy: ['Browar Pod Kretem', 'Knedliki na Parze', 'Kapcie Domek', 'Beret i Młotek', 'Grzyby Kosz', 'Szkło Brzdęk'],
    transparenty: ['POHODA ALBO ŚMIERĆ', 'PO MECZU GOSPODA'], pudlo: ['{z} spudłował, ale bez nerwów. Tu nikt się nie denerwuje.', '{z} uderza wysoko. Dwaj panowie w beretach już piłują poprzeczkę.'], gol: ['{z} lekko, środkiem, jak łyżeczką! Jest {w}.'],
    zamiastSwiniobicia: { tytul: 'Świeża beczka', opis: 'Teść otwiera pierwszą beczkę własnego piwa. {z} twierdzi, że bez zięcia piana nie siądzie.', uklad: 'Jedno kółko i prosto na mecz',
      epilogi: { zgoda: 'Piana siadła. {z} też, na trzy godziny.', uklad: '{z} zagrał wesoło. Podawał głównie do sędziego.', odmowa: '{z} przyszedł trzeźwy i smutny.', ucieczka: 'Beczka wygrała z trenerem jeden do zera.' } },
  },
  norwegia: {
    firmy: ['Dorsz i Synowie', 'Swetry Renifer', 'Prom na Czas', 'Drewno Powoli', 'Gofrownia Fiord', 'Parasole Zawsze'],
    transparenty: ['NIE MA ZŁEJ POGODY', 'ŁOŚ JEST Z NAMI'], pudlo: ['{z} strzela do fiordu. Dorsz przyjął na klatkę.', '{z} obok. Łoś za bramką pokręcił głową.'], gol: ['{z} trafia! Kibice klaszczą w rękawicach, więc słychać mało, ale jest {w}.'],
    zamiastSwiniobicia: { tytul: 'Ławica przyszła', opis: 'Dorsze przypłynęły pod sam dom i wujek woła do sieci. {z} mówi, że ławica nie czeka na terminarz.', uklad: 'Jedna sieć i na mecz',
      epilogi: { zgoda: '{z} przywiózł dorsza dla każdego. Szatnia pachnie morzem do świąt.', uklad: '{z} zagrał w kaloszach. Przyczepność znakomita.', odmowa: '{z} zagrał, patrząc w stronę wody.', ucieczka: '{z} wypłynął. Zasięgu na morzu brak.' } },
  },
  szkocja: {
    firmy: ['Krata i Plisa', 'Płaszcze Mżawka', 'Dudy Serwis', 'Herbatniki Maślak', 'Wełna Zwarta', 'Owsianka Gęsta'],
    transparenty: ['PADA NA WSZYSTKICH', 'WOLNOŚĆ I HERBATNIKI'], pudlo: ['{z} posłał piłkę do jeziora. Coś ją odrzuciło.', '{z} nad poprzeczką. Dudziarz zagrał to na smutno.'], gol: ['{z} trafia! Trybuny szaleją, spódnice też. Jest {w}.'],
    zamiastSwiniobicia: { tytul: 'Zawody w rzucaniu pniem', opis: 'W rodzinnej dolinie są igrzyska górali, a {z} co roku rzuca pniem. Rekord dziadka sam się nie pobije.', uklad: 'Jeden rzut i na mecz',
      epilogi: { zgoda: '{z} rzucił dalej niż dziadek. Pień stoi przed szatnią.', uklad: '{z} wrzucał auty jak pniem. Jeden doleciał do rogu.', odmowa: '{z} zagrał i z żalu podniósł ławkę rezerwowych.', ucieczka: '{z} wybrał pień.' } },
  },
  niemcy: {
    firmy: ['Precel Punktualny', 'Kaucja Plus', 'Ogrody Krasnal', 'Pieczątki Stempel', 'Autostrada Korek', 'Musztarda Środek'],
    transparenty: ['O 15:30, NIE O 15:31', 'PORZĄDEK W POLU KARNYM'], pudlo: ['{z} pudłuje. Protokół wypełniono w trzech egzemplarzach.', '{z} obok bramki, o jedenaście centymetrów. Zmierzono.'], gol: ['{z} trafia punktualnie! Jest {w}, proszę podbić.'],
    zamiastSwiniobicia: { tytul: 'Święto piwa u wuja', opis: 'Wuj roznosi piwo w wielkim namiocie i liczy na pomoc. {z} jako jedyny w rodzinie unosi dwanaście kufli naraz.', uklad: 'Jedna kolejka i na mecz',
      epilogi: { zgoda: '{z} uniósł czternaście. Teraz nosi tak pachołki.', uklad: '{z} zagrał w skórzanych spodenkach. Regulamin milczy.', odmowa: '{z} przyszedł o czasie. Z wyrzutem, też o czasie.', ucieczka: '{z} został w namiocie. Orkiestra go nie wypuściła.' } },
  },
  turcja: {
    firmy: ['Czajnik i Spółka', 'Dywany Latające', 'Baklawa Warstwa', 'Lody na Długiej Łyżce', 'Bębny Grom', 'Kocie Sprawy'],
    transparenty: ['WITAJCIE W HAŁASIE', 'KOT JEST NASZ'], pudlo: ['{z} obok! Sprzedawca lodów też tak robi: podaje i zabiera.', '{z} wysoko, aż bębny zamilkły. Na sekundę.'], gol: ['{z} trafia! Race, bębny, herbata dla wszystkich. Jest {w}.'],
    zamiastSwiniobicia: { tytul: 'Wesele na osiemset osób', opis: '{z} prosi o wolne, bo żeni się kuzyn. Zaproszono osiemset osób, czyli tylko najbliższych, a taniec trwa trzy dni.', uklad: 'Pierwszy dzień i prosto na mecz',
      epilogi: { zgoda: '{z} wrócił z baklawą na cały miesiąc i trzema nowymi kuzynami.', uklad: '{z} zagrał w rytmie bębna. Obrońcy rywali nie znali kroków.', odmowa: '{z} zagrał. Osiemset osób pyta, gdzie mieszka trener.', ucieczka: '{z} tańczy. Drugi dzień z trzech.' } },
  },
  wlochy: {
    firmy: ['Makaron Niełamany', 'Skutery Trąbka', 'Kawa na Stojąco', 'Parmezan Ciężki', 'Krawaty Gest', 'Sos u Nonny'],
    transparenty: ['MAMA PATRZY', 'NIE ŁAMAĆ MAKARONU'], pudlo: ['{z} pudłuje i rozkłada ręce. Ręce mówią przez minutę.', '{z} obok. Nonna na trybunie zakryła oczy fartuchem.'], gol: ['{z} trafia! Całuje palce, herb i kucharza. Jest {w}.'],
    zamiastSwiniobicia: { tytul: 'Niedziela u babci', opis: '{z} ma w niedzielę obiad u babci. Dań jest dziewięć. Nieobecność trzeba usprawiedliwić na piśmie, a pisma nie przyjmuje.', uklad: 'Trzy dania i na mecz',
      epilogi: { zgoda: '{z} zjadł dziewięć dań. Babcia pyta, czemu tak mało.', uklad: '{z} zagrał po trzech daniach. Biegał jak po siedmiu.', odmowa: '{z} zagrał. Babcia dzwoni do trenera codziennie o szóstej.', ucieczka: 'Babcia wygrała z trenerem dziewięć do zera.' } },
  },
  hiszpania: {
    firmy: ['Sjesta Materace', 'Wachlarze Bryza', 'Oliwa Kropla', 'Churros o Świcie', 'Pomidor Dojrzały', 'Gitary Struna'],
    transparenty: ['JUTRO TEŻ WYGRAMY', 'GOL PRZED SJESTĄ'], pudlo: ['{z} pudłuje. Jutro na pewno trafi. Albo pojutrze.', '{z} obok. Wachlarze na trybunach przyspieszyły.'], gol: ['{z} trafia! Komentator krzyczy „gooool” i skończy po przerwie. Jest {w}.'],
    zamiastSwiniobicia: { tytul: 'Bieg przed bykiem', opis: 'W rodzinnym mieście biegnie się dziś uliczką przed bykiem. {z} mówi, że byk ma osiemnaście lat i astmę, ale tradycja to tradycja.', uklad: 'Przebiegnij raz i wracaj',
      epilogi: { zgoda: '{z} wygrał z bykiem o dwie długości. Byk prosi o rewanż.', uklad: '{z} wpadł na stadion z rozpędu. Zagrał świetną pierwszą połowę.', odmowa: '{z} zagrał. Byk czekał na niego do wieczora.', ucieczka: '{z} biegnie. Byk odpoczywa.' } },
  },
};

/** Wieści z prawdziwych lat, które czyta się tylko w danym kraju. `rok` to początek sezonu. */
export const WIESCI_KRAJOW: readonly { kraj: Kraj; rok: number; tydzien: number; tekst: string }[] = [
  { kraj: 'slowacja', rok: 2001, tydzien: 24, tekst: 'Nasi hokeiści są mistrzami świata! Prezydent, premier i baca płaczą w jednym kadrze.' },
  { kraj: 'slowacja', rok: 2008, tydzien: 14, tekst: 'Od Nowego Roku płacimy euro. Kasjerka stadionu liczy na palcach i na liczydle, wyniki ma różne.' },
  { kraj: 'slowacja', rok: 2010, tydzien: 1, tekst: 'Na mundialu ograliśmy obrońców tytułu 3:2. W dolinie zabrakło haluszek, a potem głosu.' },
  { kraj: 'slowacja', rok: 2016, tydzien: 1, tekst: 'Na pierwszych w historii mistrzostwach Europy wyszliśmy z grupy. Baca rozdał po owcy.' },
  { kraj: 'slowacja', rok: 2024, tydzien: 1, tekst: 'Na Euro padła Belgia, choć ma tylu gwiazdorów, ile my przełęczy.' },
  { kraj: 'czechy', rok: 2004, tydzien: 1, tekst: 'Na Euro graliśmy najpiękniej ze wszystkich i odpadliśmy po srebrnym golu. Gospody zamknięto z żalu, na kwadrans.' },
  { kraj: 'czechy', rok: 2009, tydzien: 24, tekst: 'Hokeiści są mistrzami świata, choć nikt na nich nie stawiał. Najbardziej zdziwieni byli sami hokeiści.' },
  { kraj: 'czechy', rok: 2017, tydzien: 16, tekst: 'Jedna dziewczyna wygrała na igrzyskach na nartach i na desce. Na mecie nie zdjęła gogli, bo nie miała makijażu. Nasz bramkarz też już nie zdejmuje.' },
  { kraj: 'czechy', rok: 2021, tydzien: 1, tekst: 'Na Euro nasz napastnik strzelił gola prawie z połowy boiska. Bramkarz rywali zaplątał się w siatkę razem z piłką.' },
  { kraj: 'norwegia', rok: 1998, tydzien: 1, tekst: 'Na mundialu ograliśmy Brazylię 2:1! Komentator stracił głos, kraj stracił powagę. Jedno i drugie wraca powoli.' },
  { kraj: 'norwegia', rok: 2008, tydzien: 23, tekst: 'Chłopak ze skrzypcami wygrał europejski konkurs piosenki z rekordem punktów. W sklepach zabrakło smyczków.' },
  { kraj: 'norwegia', rok: 2009, tydzien: 16, tekst: 'Nasi curlerzy pojechali na igrzyska w spodniach w kolorową kratę. Kierownik zamówił takie same, ale do kompletu z kurtką.' },
  { kraj: 'norwegia', rok: 2012, tydzien: 16, tekst: 'Telewizja pokazała dwunastogodzinny program o drewnie. Przyszły skargi: połowa widzów uważa, że układano je korą w złą stronę.' },
  { kraj: 'norwegia', rok: 2018, tydzien: 24, tekst: 'Młody blondyn strzelił dziewięć goli w jednym meczu mistrzostw juniorów. Protokół miał za mało linijek.' },
  { kraj: 'norwegia', rok: 2025, tydzien: 12, tekst: 'Po dwudziestu ośmiu latach jedziemy na mundial! Fiordy świecą, promy trąbią, łoś uciekł do lasu.' },
  { kraj: 'szkocja', rok: 2001, tydzien: 16, tekst: 'Nasze dziewczyny wygrały igrzyska w curlingu. Cały kraj oglądał o północy, jak ktoś zamiata lód.' },
  { kraj: 'szkocja', rok: 2012, tydzien: 2, tekst: 'Jeden z dwóch największych klubów zbankrutował i zaczyna od czwartej ligi. Wioskowe kluby dostawiają krzesła z kuchni.' },
  { kraj: 'szkocja', rok: 2020, tydzien: 12, tekst: 'Po dwudziestu dwóch latach zagramy na wielkim turnieju. Bramkarz obronił karnego i zapytał sędziego, czy już wolno się cieszyć.' },
  { kraj: 'szkocja', rok: 2025, tydzien: 12, tekst: 'Jedziemy na mundial! W ostatnim meczu padł gol przewrotką i gol z połowy boiska. Zapas chusteczek wykupiono do wiosny.' },
  { kraj: 'niemcy', rok: 2004, tydzien: 15, tekst: 'Sędzia przyznał się, że ustawiał mecze, między innymi za telewizor plazmowy. Nasz kierownik schował swój do piwnicy.' },
  { kraj: 'niemcy', rok: 2006, tydzien: 1, tekst: 'Mundial u nas był jak bajka: słońce, flagi na autach i trzecie miejsce. Nawet urząd zamknięto pięć minut wcześniej.' },
  { kraj: 'niemcy', rok: 2010, tydzien: 1, tekst: 'Ośmiornica z oceanarium wytypowała bezbłędnie osiem meczów mundialu. Eksperci telewizyjni proszą o jej adres.' },
  { kraj: 'niemcy', rok: 2014, tydzien: 2, tekst: 'Jesteśmy mistrzami świata, a w półfinale było 7:1 z gospodarzami. Przeprosiny wysłano w siedmiu kopiach.' },
  { kraj: 'niemcy', rok: 2018, tydzien: 1, tekst: 'Mistrzowie świata odpadli w grupie. Powołano komisję, która ustali, kto zgubił formularz awansu.' },
  { kraj: 'niemcy', rok: 2020, tydzien: 11, tekst: 'W stolicy otwarto lotnisko, spóźnione o dziewięć lat. Pierwszy samolot był punktualny i nikt nie wiedział, co z tym zrobić.' },
  { kraj: 'turcja', rok: 1999, tydzien: 24, tekst: 'Nasz klub pierwszy raz zdobył europejski puchar! Bębny słychać na dwóch kontynentach.' },
  { kraj: 'turcja', rok: 2002, tydzien: 1, tekst: 'Trzecie miejsce na świecie, a nasz napastnik strzelił gola w jedenastej sekundzie. Połowa kraju nalewała wtedy herbatę.' },
  { kraj: 'turcja', rok: 2008, tydzien: 1, tekst: 'Na Euro trzy razy przegrywaliśmy i trzy razy wygraliśmy w ostatnich minutach. Kardiolodzy proszą o spokojniejszą taktykę.' },
  { kraj: 'turcja', rok: 2010, tydzien: 15, tekst: 'Cały kraj ogląda serial o sułtanie. Prezes klubu zamówił większy kapelusz.' },
  { kraj: 'turcja', rok: 2023, tydzien: 13, tekst: 'Prezes jednego klubu uderzył sędziego i zatrzymano całą ligę. Nasz prezes ćwiczy trzymanie rąk w kieszeniach.' },
  { kraj: 'wlochy', rok: 2006, tydzien: 1, tekst: 'Jesteśmy mistrzami świata! W finale gwiazda rywali uderzyła obrońcę głową w pierś. Obrońca opowiada o tym bez przerwy.' },
  { kraj: 'wlochy', rok: 2006, tydzien: 3, tekst: 'Wielki klub spada do drugiej ligi za telefony do sędziowskich szefów. W całym kraju ludzie boją się podnieść słuchawkę.' },
  { kraj: 'wlochy', rok: 2017, tydzien: 12, tekst: 'Pierwszy raz od sześćdziesięciu lat nie jedziemy na mundial. Kraj ogłosił żałobę, makaron rozgotowano.' },
  { kraj: 'wlochy', rok: 2021, tydzien: 1, tekst: 'Wygraliśmy Euro po karnych, na stadionie rywali! Podobno futbol wrócił do domu, tylko do innego.' },
  { kraj: 'wlochy', rok: 2022, tydzien: 24, tekst: 'Mistrzem został klub spod wulkanu, pierwszy raz od trzydziestu trzech lat. Wulkan jako jedyny zachował spokój.' },
  { kraj: 'hiszpania', rok: 2008, tydzien: 1, tekst: 'Mistrzostwo Europy po czterdziestu czterech latach! Sjestę odwołano. Pierwszy raz w historii.' },
  { kraj: 'hiszpania', rok: 2010, tydzien: 1, tekst: 'Jesteśmy mistrzami świata po golu w dogrywce! Tysiąc podań, jeden strzał i trzy dni tańca.' },
  { kraj: 'hiszpania', rok: 2012, tydzien: 1, tekst: 'Trzeci wielki turniej z rzędu wygrany, tym razem bez napastnika. Nasz napastnik prosi, żeby tego nie drukować.' },
  { kraj: 'hiszpania', rok: 2023, tydzien: 5, tekst: 'Nasze piłkarki są mistrzyniami świata! Cały kraj tańczy, a szkółki dostawiają drugą szatnię.' },
  { kraj: 'hiszpania', rok: 2024, tydzien: 1, tekst: 'Mistrzostwo Europy! Najmłodszy bohater turnieju wraca do szkoły, a nauczyciel prosi o autograf na sprawdzianie.' },
];

/** Dodatkowe nagłówki miejscowej gazety. */
export const NOWE_NAGLOWKI: Record<Kraj, readonly string[]> = {
  slowacja: ['Babcia znad stadionu prosi, żeby nie wiązać śniegu z jej pierzyną.', 'Turysta zgubił szlak i kupił karnet. Z widoku jest zadowolony.', 'Dzwonek owcy pomylono z końcem lekcji. Szkoła świętuje.'],
  czechy: ['Dwaj majstrzy naprawili zegar na wieży. Chodzi teraz wokół rynku.', 'Kapcie uznano za obuwie wyjściowe. Wniosek przeszedł jednogłośnie.', 'Bajkę na dobranoc przedłużono o minutę. Dorośli dziękują.'],
  norwegia: ['Brązowy ser zajął się ogniem w tunelu. Strażacy przyszli z chlebem.', 'Trolla przy moście poproszono o bilet. Pokazał karnet.', 'Transmisja z ogniska pobiła rekord. Dołożono jedno polano.'],
  szkocja: ['Kamera na stadionie znów śledziła łysinę. Łysina prosi o honorarium.', 'Ostatni herbatnik w bufecie ma już trzech prawników.', 'Zamek nawiedzony przez ducha szuka drugiego, do pary.'],
  niemcy: ['Ośmiornica odmówiła typowania. Woli ekspertów.', 'Sąsiad skosił trawę w ciszy niedzielnej. Trwa obława.', 'Pociąg przyjechał przed czasem. Dyrektor przeprasza.'],
  turcja: ['Lodziarz podał loda za pierwszym razem. Klient nie wie, co robić.', 'Kot przeszedł przez konferencję prasową i dostał najwięcej pytań.', 'Dywan sprzedano po sześciu godzinach. Obie strony czują się zwycięzcami.'],
  wlochy: ['Krzywa wieża sąsiadów wyprostowała się o centymetr. Turyści żądają zwrotu.', 'Trąbienie na rondzie uznano za rozmowę.', 'Ananas na pizzy. Policja zabezpieczyła ślady.'],
  hiszpania: ['Kolacja o północy uznana za zbyt wczesną.', 'Byk z plakatu przy drodze dostał urlop.', 'Pomidory drożeją przed bitwą. Handlarze mówią o wyścigu zbrojeń.'],
};

import type { Kraj } from '../sim/model/typy.ts';

export interface OpisKraju {
  nazwa: string;
  /** „Praca w …” */
  gdzie: string;
  liga: string;
  /** Nazwa drugiej ligi. */
  druga: string;
  /** Tytuł na ekranie mistrzostwa. */
  mistrz: string;
  /** Zdanie prezesa w ofercie pracy. */
  zaproszenie: string;
  /** Zapis „Nazwa|Miejscowość”: pierwsze 10 zaczyna w najwyższej lidze, drugie 10 w drugiej. */
  kluby: readonly string[];
  puchar: string;
  gazeta: string;
  /** Miejscowe wiadomości, które drukuje gazeta. */
  naglowki: readonly string[];
  imiona: readonly string[];
  nazwiska: readonly string[];
}

/** Zmyślone ligi zagraniczne. Prawdziwe są tylko nazwy krajów. */
export const KRAJE: Record<Kraj, OpisKraju> = {
  slowacja: {
    nazwa: 'Słowacja', gdzie: 'na Słowacji', liga: 'Liga Haluszkowa', druga: 'Liga Oszczypkowa', mistrz: 'Mistrz Słowacji!',
    zaproszenie: '„Do granicy macie bliżej niż do powiatu. Haluszki po każdym meczu, także przegranym.”',
    puchar: 'Puchar Bacy', gazeta: 'Hlas Doliny',
    naglowki: [
      'Niedźwiedź znów zajrzał na trening. Trener bramkarzy chwali jego refleks.',
      'Baca policzył owce i kibiców. Wyszło po równo.',
      'Kolejka na halę stanęła, więc goście zeszli na mecz pieszo.',
      'W kasie stadionu można płacić serem. Reszty nie wydają.',
      'Halny zabrał dwie bandy reklamowe. Znaleziono je w sąsiedniej dolinie.',
    ],
    kluby: ['Tatran|Halušky', 'Bryndza|Horná Lúka', 'Žinčica|Ovčia', 'Drevár|Smrekov', 'Baran|Zvonica', 'Sokol|Dolná Kapusta', 'Medveď|Jaskyňa', 'Potok|Kamienok', 'Salaš|Vrchovina', 'Lokomotíva|Úzkokoľajka',
      'Oštiepok|Údolná', 'Kozub|Lieskovec', 'Valaška|Zbojníkovo', 'Čučoriedka|Kopanica', 'Lavína|Snežné', 'Kolárik|Dymová', 'Pirohy|Smotanová', 'Fujara|Ozvena', 'Kamzík|Skalná', 'Mlynček|Bystrička'],
    imiona: ['Ján', 'Peter', 'Jozef', 'Milan', 'Marek', 'Ľuboš', 'Juraj', 'Matúš', 'Rastislav', 'Igor', 'Ondrej', 'Šimon'],
    nazwiska: ['Halušák', 'Bryndzák', 'Syrovátka', 'Kapustík', 'Ovčiarik', 'Lyžička', 'Pastierik', 'Klobúčnik', 'Drevko', 'Potôčik', 'Zvonček', 'Hríbik', 'Medvedík', 'Rázcestník'],
  },
  czechy: {
    nazwa: 'Czechy', gdzie: 'w Czechach', liga: 'Liga Knedlikowa', druga: 'Liga Rohlikowa', mistrz: 'Mistrz Czech!',
    zaproszenie: '„U nas trening zaczyna się o piątej, a kończy w gospodzie. Pana to nie powinno zdziwić.”',
    puchar: 'Puchar Kufla', gazeta: 'Ranní Knedlík',
    naglowki: [
      'Kret wykopał trzeci tunel pod polem karnym. Zarząd prosi, żeby chociaż wracał na noc.',
      'Gospoda obok stadionu przesunęła mecz, bo gulasz jeszcze nie doszedł.',
      'Pociąg z kibicami spóźnił się dwie godziny. Nikt się nie zdziwił.',
      'Klub ogłosił zbiórkę grzybów. Zebrano więcej niż z biletów.',
      'Rada miasta debatuje, czy piwo na trybunach może być zimniejsze.',
    ],
    kluby: ['Svíčková|Omáčkov', 'Knedlík|Houskov', 'Pivovar|Pěnice', 'Krteček|Podzemí', 'Smažák|Tatarkov', 'Trdelník|Skořicov', 'Švejk|Pohodov', 'Utopenec|Nálevna', 'Kolej|Zpožděnov', 'Houbař|Lesní Lhota',
      'Rohlík|Pekařov', 'Bramborák|Majoránka', 'Buchta|Povidlov', 'Kofila|Cukrárna', 'Chmelař|Šišticov', 'Vodník|Rybníček', 'Kačena|Zelňany', 'Pantofle|Papučín', 'Tramvaj|Konečná', 'Tvarůžek|Vůněves'],
    imiona: ['Jiří', 'Pavel', 'Zdeněk', 'Vlastimil', 'Tomáš', 'Bohumil', 'Radek', 'Luboš', 'Vojtěch', 'Miloš', 'Karel', 'Ctirad'],
    nazwiska: ['Knedlíček', 'Houska', 'Pěnička', 'Smažil', 'Omáčka', 'Pohodička', 'Rohlíček', 'Hospodář', 'Nedojedl', 'Zpožděný', 'Vomáčka', 'Hříbek', 'Kapustka', 'Tlačenka'],
  },
  norwegia: {
    nazwa: 'Norwegia', gdzie: 'w Norwegii', liga: 'Liga Fiordów', druga: 'Liga Swetrowa', mistrz: 'Mistrz Norwegii!',
    zaproszenie: '„Boisko odśnieżamy od września do maja. Na mecz wyjazdowy płynie się promem, ale z gofrem.”',
    puchar: 'Puchar Gofra', gazeta: 'Fjordposten',
    naglowki: [
      'Łoś wszedł na boisko i nie chciał zejść. Dostał żółtą kartkę.',
      'Prom z kibicami krąży po fiordzie, bo na przystani dają gofry.',
      'Słońce wzeszło na jedenaście minut. Drużyna zdążyła zrobić zdjęcie.',
      'Miasto kupiło nowy pług. Ma już przydomek i własnych kibiców.',
      'Pada osiemdziesiąty dzień z rzędu. Rekord uczczono pod parasolem.',
    ],
    kluby: ['Torsk|Fjordvik', 'Brunost|Skårdal', 'Elg|Granskogen', 'Troll|Mosefjell', 'Laks|Strømnes', 'Vaffel|Sukkerøy', 'Nordlys|Mørkvær', 'Regn|Alltidvåt', 'Snø|Måkerud', 'Ferge|Venteby',
      'Lusekofte|Ullvik', 'Sild|Tønneby', 'Kvikk|Påskedal', 'Måke|Skrikholmen', 'Støvel|Sølevåg', 'Rein|Viddamo', 'Hytte|Peisbu', 'Lefse|Smørstad', 'Isbjørn|Kaldfjord', 'Trebåt|Naustdalen'],
    imiona: ['Lars', 'Bjørn', 'Eirik', 'Sven', 'Håkon', 'Øyvind', 'Knut', 'Leif', 'Trygve', 'Sigurd', 'Gunnar', 'Odd'],
    nazwiska: ['Torskesen', 'Brunostad', 'Fjordmoen', 'Elgstrand', 'Snømåker', 'Vaffelrud', 'Regnvær', 'Fergesen', 'Laksevik', 'Mosebakk', 'Trollhaug', 'Skistad', 'Bølgesen', 'Lusekoft'],
  },
  szkocja: {
    nazwa: 'Szkocja', gdzie: 'w Szkocji', liga: 'Liga Kraciasta', druga: 'Liga Owsiana', mistrz: 'Mistrz Szkocji!',
    zaproszenie: '„Pada tylko dwa razy w tygodniu: raz trzy dni i raz cztery. Spódnicę klubową dajemy gratis.”',
    puchar: 'Puchar Kobzy', gazeta: 'The Soggy Herald',
    naglowki: [
      'W jeziorze za bramką znów widziano coś dużego. Tym razem to była piłka.',
      'Owce skosiły murawę przed terminem. Gospodarz obiektu prosi o premię dla nich.',
      'Klubowy dudziarz grał całą przerwę. Goście poddali się w drugiej połowie.',
      'Zapowiadają słońce. Apteki sprowadzają krem.',
      'Radny zgubił kraciasty szalik. Poznano go na trybunie rywali.',
    ],
    kluby: ['Haggis|Glenporridge', 'Bagpipe|Loudmuir', 'Tartan|Kiltmore', 'Shortbread|Butterburn', 'Loch|Monsterness', 'Thistle|Prickhill', 'Oatcake|Drymuir', 'Drizzle|Mistlochty', 'Sporran|Emptyburgh', 'Sheepdog|Woolhope',
      'Porridge|Lumpyburn', 'Caber|Tossmuir', 'Heather|Purplehill', 'Midge|Itchglen', 'Ferry|Delayness', 'Scone|Jamkirk', 'Cairn|Wobblestone', 'Otter|Splashburgh', 'Umbrella|Insideout', 'Kipper|Smokehaven'],
    imiona: ['Angus', 'Hamish', 'Callum', 'Ewan', 'Fergus', 'Gordon', 'Duncan', 'Rory', 'Alasdair', 'Craig', 'Murdo', 'Lachlan'],
    nazwiska: ['McPorridge', 'McDrizzle', 'Kiltson', 'Oatfield', 'McSheep', 'Bagpiper', 'Woolmuir', 'McPuddle', 'Heatherby', 'McTartan', 'Shortcrust', 'Lochhead-Smith', 'McWindy', 'Thistlewood'],
  },
  niemcy: {
    nazwa: 'Niemcy', gdzie: 'w Niemczech', liga: 'Liga Preclowa', druga: 'Liga Kartoflana', mistrz: 'Mistrz Niemiec!',
    zaproszenie: '„Trening zaczyna się o 9:00. To znaczy o 8:50. To znaczy, że już jest Pan spóźniony.”',
    puchar: 'Puchar Precla', gazeta: 'Der Pünktliche Bote',
    naglowki: [
      'Mecz zaczął się o 15:30:04. Trwa ustalanie winnych.',
      'Krasnal ogrodowy przed stadionem stoi krzywo. Zwołano posiedzenie.',
      'Kibice posegregowali po meczu śmieci, a potem także szaliki.',
      'Oddano most, który miał być gotowy dziewięć lat temu. W piątek zamykają go na przegląd.',
      'Ręcznik na trybunie zajął miejsce już we wtorek.',
    ],
    kluby: ['Brezel|Salzhausen', 'Pünktlich|Neunuhr', 'Kartoffel|Knollenfeld', 'Wurst|Senfstadt', 'Gartenzwerg|Heckental', 'Pfand|Flaschenau', 'Autobahn|Staubach', 'Ordnung|Stempelburg', 'Kuckuck|Uhrwald', 'Sauerkraut|Fassbruch',
      'Kloß|Soßenheim', 'Bierdeckel|Stammtisch', 'Regenschirm|Vorsorge', 'Strudel|Apfelau', 'Feierabend|Sofaberg', 'Schraube|Lockerhausen', 'Fahrplan|Umstieg', 'Dackel|Kurzbein', 'Wanderweg|Schildern', 'Gurke|Glasbach'],
    imiona: ['Jürgen', 'Klaus', 'Uwe', 'Dieter', 'Stefan', 'Torsten', 'Heiko', 'Matthias', 'Günter', 'Sven', 'Holger', 'Detlef'],
    nazwiska: ['Brezelmann', 'Pünktlich', 'Kartoffler', 'Senfkorn', 'Gartenzaun', 'Stempelmeier', 'Kuckucksuhr', 'Wurstinger', 'Staubsauger', 'Flaschenpfand', 'Handtuch', 'Rasenmäher', 'Sockenberg', 'Krautwickel'],
  },
  turcja: {
    nazwa: 'Turcja', gdzie: 'w Turcji', liga: 'Liga Bosforska', druga: 'Liga Herbaciana', mistrz: 'Mistrz Turcji!',
    zaproszenie: '„Na lotnisku czeka na Pana cztery tysiące ludzi z racami. To tylko komitet powitalny, kibice przyjdą jutro.”',
    puchar: 'Puchar Czajnika', gazeta: 'Çay Postası',
    naglowki: [
      'Kotka mieszkająca na stadionie ma cztery kociaki. Trening przeniesiono, żeby nie budzić.',
      'Tłum witał drużynę na lotnisku. Drużyna przyjechała autobusem.',
      'Rozmowy ze sponsorem trwały dziewiętnaście herbat.',
      'Trenerzy pokłócili się o przyprawy. Pogodziła ich baklawa.',
      'Bęben kibiców słychać na drugim brzegu. Drugi brzeg odpowiedział.',
    ],
    kluby: ['Çayspor|Bardakköy', 'Lokumspor|Şekerli', 'Balıkspor|Oltakent', 'Simitspor|Susamlı', 'Kedispor|Mırıldak', 'Halıspor|Düğümlü', 'Davulspor|Gürültepe', 'Ayranspor|Köpüklü', 'Fındıkspor|Kabuklu', 'Rüzgarspor|Yelkenli',
      'Dönerspor|Ustaköy', 'Mandalspor|Çamaşırlı', 'Zeytinspor|Çekirdek', 'Martıspor|Vapurköy', 'Keçispor|Kayalık', 'Baklavaspor|Şerbetli', 'Terlikspor|Kapıönü', 'Nazarspor|Mavigöz', 'Karpuzspor|Dilimköy', 'Semaverspor|Buharlı'],
    imiona: ['Mehmet', 'Ahmet', 'Emre', 'Burak', 'Hakan', 'Cem', 'Serkan', 'Volkan', 'Kemal', 'Orhan', 'Yusuf', 'Tolga'],
    nazwiska: ['Çaydanlık', 'Lokumcu', 'Simitoğlu', 'Balıkçıoğlu', 'Halıcı', 'Fındıkkıran', 'Kediseven', 'Rüzgarlı', 'Davulcuoğlu', 'Bardakçı', 'Yelkenoğlu', 'Şekerpare', 'Köpükoğlu', 'Güneşlik'],
  },
  wlochy: {
    nazwa: 'Włochy', gdzie: 'we Włoszech', liga: 'Liga Makaronowa', druga: 'Liga Oliwkowa', mistrz: 'Mistrz Włoch!',
    zaproszenie: '„Prezes zwalnia trenera co miesiąc, ale z uczuciem. I nikt tu nie łamie spaghetti.”',
    puchar: 'Puchar Parmezanu', gazeta: 'Corriere del Sugo',
    naglowki: [
      'Kucharz klubu odszedł, bo ktoś przełamał makaron. Trwa żałoba.',
      'Prezes zwolnił trenera rezerw, przeprosił i zatrudnił go ponownie.',
      'Skutery zablokowały wjazd na stadion. Autokar też zaparkował na trzeciego.',
      'Konferencja trwała cztery godziny. Trzy z nich zajęły gesty.',
      'Mama kapitana oceniła mecz na sześć. Kapitan prosi o drugą szansę.',
    ],
    kluby: ['Spaghetti|Al Dente', 'Calcio|Cappuccina', 'Virtus|Mozzarella', 'Vespa|Parcheggio', 'Atletico|Gelato', 'Real|Pesto', 'Sporting|Tiramisù', 'Unione|Risotto', 'Fortitudo|Focaccia', 'Audace|Limoncello',
      'Ravioli|San Ripieno', 'Gondola|Remo Alto', 'Espresso|Tazzina', 'Basilico|Orto Vecchio', 'Mandolino|Serenata', "Pomodoro|Sant'Umido", 'Grissino|Croccante', 'Panettone|Natale Scalo', 'Motorino|Curva Stretta', 'Carciofo|Spinara'],
    imiona: ['Marco', 'Paolo', 'Giuseppe', 'Salvatore', 'Enzo', 'Luca', 'Fabio', 'Massimo', 'Dario', 'Renato', 'Tullio', 'Ettore'],
    nazwiska: ['Spaghettini', 'Mozzarelli', 'Cappuccino', 'Focaccini', 'Parmigiani', 'Gelatini', 'Pestocchi', 'Risottini', 'Vesparelli', 'Limoncini', 'Tortellotti', 'Pomodorini', 'Gnocchetti', 'Biscottini'],
  },
  hiszpania: {
    nazwa: 'Hiszpania', gdzie: 'w Hiszpanii', liga: 'Liga Sjesty', druga: 'Liga Wachlarzowa', mistrz: 'Mistrz Hiszpanii!',
    zaproszenie: '„Kontrakt podpiszemy jutro. Albo pojutrze. Po obiedzie na pewno.”',
    puchar: 'Puchar Wachlarza', gazeta: 'El Diario de la Siesta',
    naglowki: [
      'Trening przełożono na 23:00. Przyszło więcej kibiców niż zwykle.',
      'Fiesta patrona miasta trwa trzeci tydzień. Patron prosi o ciszę.',
      'Gospodarz obiektu zasnął przy zraszaczach. Boisko ma teraz jezioro.',
      'Paella na czterysta osób pobiła frekwencją mecz rezerw.',
      'Radni przegłosowali dłuższą sjestę. Protokół podpiszą jutro.',
    ],
    kluby: ['Atlético|Paella', 'Real|Siesta', 'Deportivo|Churros', 'Racing|Gazpacho', 'Unión|Tortilla', 'Sporting|Aceituna', 'Castaña|La Sombra', 'Fiesta|Medianoche', 'Mañana|Quizás', 'Naranja|El Zumo',
      'Croqueta|Abuela', 'Molino|Gigantes', 'Sangría|Hielo Alto', 'Abanico|Brisa', 'Flamenco|Zapateado', 'Turrón|Almendral', 'Cigarra|Mediodía', 'Botijo|Agua Fresca', 'Sandía|Pepitas', 'Sobremesa|Larga'],
    imiona: ['Pablo', 'Javier', 'Manolo', 'Diego', 'Álvaro', 'Rafael', 'Ignacio', 'Curro', 'Emilio', 'Joaquín', 'Rubén', 'Gonzalo'],
    nazwiska: ['Siestero', 'Tortillez', 'Paellado', 'Churrero', 'Gazpachez', 'Aceituno', 'Naranjero', 'Sombrilla', 'Mañanero', 'Castañuelas', 'Abaniquez', 'Limonero', 'Croqueta', 'Guitarrero'],
  },
};

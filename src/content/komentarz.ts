import type { TypZdarzeniaMeczu } from '../sim/model/typy.ts';

/** {z} zawodnik, {z2} drugi zawodnik, {d} drużyna, {w} wynik, {k} stan karnych. Nazwa klubu stoi zawsze w mianowniku i bez czasownika, bo bywa w liczbie mnogiej. */
export const KOMENTARZ: Record<Exclude<TypZdarzeniaMeczu, 'moment' | 'akcja'>, readonly string[]> = {
  poczatek: ['Gramy! Sędzia schował kanapkę i gwiżdże początek.', 'Pierwszy gwizdek. Ostatni kibic kończy parkować ciągnik.', 'Zaczynamy! Kapitanowie wylosowali połowy, wiatr wylosował resztę.'],
  przerwa: ['Przerwa, {w}. Kolejka po kiełbasę sięga chorągiewki.', 'Koniec pierwszej połowy, {w}. W szatni herbata i rozmowa wychowawcza.', 'Do przerwy {w}. Trawa odpoczywa.'],
  koniec: ['Koniec! {w}. Sędzia idzie do szatni bardzo szybkim krokiem.', 'Ostatni gwizdek, {w}. Można wracać do żniw.', 'To już koniec. {w} i nikt nie zgubił korków.'],
  gol: ['GOL! Strzela {z}, {d}! {w}.', 'JEST! {z} i siatka zatrzepotała. {w}!', '{z} strzela i nie pyta o drogę. {w}!', 'Gol, {d}! {z} zrobił to, o czym opowiadał cały tydzień. {w}.', 'Piłka w siatce! {z}, {w}. Ktoś na trybunie wylał barszcz.', '{z}! Bramkarz jeszcze leci, piłka już leży. {w}.', 'GOL! {z}! Komentator radiowy właśnie zgubił głos i sąsiada. {w}.', '{z} minął pół drużyny jak pewien mały Argentyńczyk Anglików. Tylko nogą. {w}!', 'Turlała się, turlała i wpadła! {z}, {d}. {w}.'],
  obrona: ['{z} strzela, {z2} broni!', '{z2} wyciąga się jak kot na piecu i broni strzał, który oddał {z}.', 'Mocny strzał, {z} próbował. {z2} na miejscu.', '{z2} odbija piłkę. {z} łapie się za głowę.', 'Dobra okazja, {z}! Jeszcze lepszy {z2}.', '{z2} broni jak na Wembley! {z} nie wierzy.', '{z} strzela, a {z2} tańczy na linii i łapie.', '{z2} ucieka z bramki kopnięciem skorpiona. {z} bije brawo.'],
  pudlo: ['{z} strzela obok. Piłki szuka pies sołtysa.', '{z} wysoko nad bramką. Bociany zmieniły kurs.', 'Niecelnie. {z} ogląda swój but, jakby to on zawinił.', '{z} pudłuje. Słupek nawet nie drgnął.', 'Obok! {z} miał za dużo czasu, żeby się zdenerwować.', '{z} do pustej i obok! Tego nie wymyśliłby żaden scenarzysta.', '{z} posłał piłkę w kosmos. Astronauci proszą o ostrożność.', 'Pudło! {z} zasłania twarz koszulką. Miał tam napisać coś mądrego.'],
  blok: ['{z} strzela, obrońca przyjmuje to na siebie.', 'Strzał zablokowany. {z} trafił prosto w nogi.', '{z} uderza w mur z żywych ludzi.', '{z} strzela, a tam zaparkowany autobus.'],
  faul: ['{z} fauluje. {z2} liczy guzy.', 'Gwizdek. {z} spóźnił się o pół kroku i jedną modę.', '{z} zatrzymuje rywala metodą gospodarską.', 'Faul. {z} rozkłada ręce, że to niby samo.', '{z2} turla się już trzeci metr. Brazylia patrzy z uznaniem.', '{z} trafia w piłkę, ale najpierw w {z2}. Kolejność ma znaczenie.', '{z} fauluje i pokazuje, że nabrał powietrza. {z2} też nabrał.', 'Gwizdek! {z} zagrał ostro jak w filmie o karate z kasety.'],
  cofniety: ['Gol! Nie, czekajcie. Sędzia rysuje w powietrzu telewizor. {z} był na spalonym o czubek buta, bramki nie ma.', 'Piłka w siatce, ale wóz z powtórkami mówi: spalony. {z} oddaje radość z powrotem.', 'Trzy minuty przy monitorze i gol {z} znika z tablicy. Trybuny proszą o pilota.'],
  reka: ['Sędzia biegnie do monitora. Obrońca zablokował strzał ręką!', 'Powtórka wideo: strzał {z} zatrzymała ręka. Obrońca zapewnia, że to nie jego.'],
  spalony: ['Spalony! Chorągiewka w górze, {z} wybiegł za wcześnie.', 'Gwizdek, spalony. {z} był szybszy od podania o dobre dwa metry.', '{z} na spalonym. Tłumaczy liniowemu, że to obrońcy stali za daleko.', 'Liniowy podnosi chorągiewkę: spalony, {z}. Trybuna zna przepisy lepiej i mówi to głośno.', 'Spalony. {z} czekał za plecami obrońców jak na autobus.', '{z} ucieka obronie, a potem sędziemu tłumaczy dlaczego. Spalony.'],
  zolta: ['Żółta kartka: {z}.', '{z} dostaje żółtą i pyta, za co. Wszyscy wiedzą, za co.', 'Sędzia sięga do kieszeni. Żółta: {z}.'],
  czerwona: ['CZERWONA! {z} wylatuje z boiska!', '{z} idzie pod prysznic przed czasem. Czerwona kartka.'],
  kontuzja: ['{z} leży i nie wstaje. Biegnie masażysta z wiadrem.', '{z} kuleje. Dalej nie pogra.', 'Uraz: {z}. Ławka się podrywa.'],
  zmiana: ['Zmiana, {d}: wchodzi {z}, schodzi {z2}.', 'Świeże nogi, {d}. Wchodzi {z}, {z2} siada na ławce.'],
  karny: ['RZUT KARNY! Do piłki: {d}. Cisza jak na wywiadówce.', 'Karny! {d} przed wielką szansą. Bramkarz sprawdza, czy ma dwie ręce.', 'Karny! {d} ustawia piłkę. Wąsaty Czech z 1976 roku kiwa głową.'],
  rozny: ['Rzut rożny: {d}.', 'Rożny, {d}. W pole karne idą wszyscy powyżej metra osiemdziesiąt.'],
  wolny: ['Rzut wolny w groźnym miejscu: {d}.', 'Wolny, {d}. Mur ustawia się dłużej niż ten na budowie u wójta.'],
  taktyka: ['{d}: nowe ustawienie.', 'Trener krzyczy z ławki. {d} po nowemu.'],
  okrzyk: ['{d}: trener krzyczy z ławki.'],
  lawka: ['{d}: trener rozmawia przy linii.'],
  rozmowa: ['{d}: rozmowa w szatni zakończona.', '{d} wychodzi z szatni. Suszarka jeszcze ciepła.'],
  seria: ['Remis, a w pucharze ktoś musi odpaść. RZUTY KARNE!', '{w} po 90 minutach. O awansie zdecydują karne, a o zdrowiu kibiców nic już nie zdecyduje.'],
  karnyGol: ['{z} trafia! W karnych {k}.', '{z} pewnie i bez namysłu. Karne: {k}.', 'Siedzi! {z}, karne {k}.'],
  karnyPudlo: ['{z} nie trafia! Karne: {k}.', '{z} i jęk trybun. W karnych {k}.', 'Nie ma gola! {z} patrzy w ziemię. Karne: {k}.', '{z} posłał piłkę nad stodołę, jak pewien Włoch z kucykiem. Karne: {k}.'],
  walkower: ['Za mało zawodników na boisku. Sędzia kończy mecz: walkower, {w}.'],
};

export const KOMENTARZ_SLUPKA: Record<'slupek' | 'poprzeczka', readonly string[]> = {
  slupek: ['Słupek! {z} był o grubość farby od gola.', '{z} trafia w słupek. Dzwoni jak na sumę.', 'Słupek ratuje bramkarza! {z} klęka i liczy centymetry.', '{z} w słupek. Gospodarz obiektu sprawdza, czy jeszcze stoi prosto.'],
  poprzeczka: ['Poprzeczka! {z} obija bramkę, aż spada rdza.', '{z} trafia w poprzeczkę. Bramkarz dziękuje spawaczowi.', 'W poprzeczkę! {z} patrzy w niebo, piłka też tam była.'],
};

/** Krótkie wiadomości w menu głównym. */
export const ZAJAWKI: readonly string[] = [
  'Sołtys obiecuje nowe siatki. Trzeci rok z rzędu.',
  'Kret znów przeszedł do pierwszego składu.',
  'Kiełbasa meczowa podrożała. Kibice w szoku, pies zadowolony.',
  'Linie boczne odmalowane. Są prawie proste.',
  'Sędzia liniowy przyjechał rowerem. Odjechał na piechotę.',
  'Golibroda zaprasza: strzyżenie, golenie, terminarz.',
  'W wypożyczalni kaset oddano film o statku. Nieprzewinięty.',
  'Dyskoteka w remizie odwołana. Zjadł ją pies razem z kasetą.',
  'Kącik porad: jak nakarmić elektronicznego pisklaka w czasie rożnego.',
];

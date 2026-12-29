import type { PowodProsby, Transport, WadaAsystenta } from '../sim/model/typy.ts';

export interface Prosba {
  tytul: string;
  opis: string;
  /** Pośrednie wyjście: zawodnik gra, ale przyjeżdża zmęczony. */
  uklad: string;
  kondycja: number;
  epilogi: { zgoda: string; uklad: string; odmowa: string; ucieczka: string };
  waga: number;
  /** Tygodnie sezonu, zawody i wiek, przy których prośba ma sens. */
  tygodnie?: readonly [number, number];
  zawody?: readonly string[];
  zmianowy?: boolean;
  wiek?: readonly [number, number];
}

export const PROSBY_TEKSTY: Record<PowodProsby, Prosba> = {
  zniwa: {
    tytul: 'Żniwa', opis: '{z} stoi w progu w słomkowym kapeluszu. Zboże dojrzało, a kombajn jest wypożyczony tylko do niedzieli.', uklad: 'Rano pole, po południu mecz', kondycja: -20, waga: 3, tygodnie: [3, 6], zawody: ['rolnik', 'uczeń', 'mechanik', 'bezrobotny', 'tartak'],
    epilogi: { zgoda: '{z} zwiózł wszystko przed deszczem. Drużyna dostała worek mąki.', uklad: '{z} przyjechał na mecz kombajnem. Zajął cztery miejsca parkingowe.', odmowa: '{z} przyszedł, ale przez cały mecz patrzył w niebo.', ucieczka: '{z} nie odebrał telefonu. W tle słychać było kombajn.' },
  },
  wykopki: {
    tytul: 'Wykopki', opis: '{z} mówi, że ziemniaki same się nie wykopią. Sprawdzał przez dwa tygodnie.', uklad: 'Wykop połowę, resztę po meczu', kondycja: -18, waga: 2, tygodnie: [7, 11],
    epilogi: { zgoda: 'Ziemniaki wykopane. {z} przywiózł po worku dla każdego obrońcy.', uklad: '{z} wyszedł na boisko z motyką. Sędzia kazał ją zostawić.', odmowa: '{z} zagrał. Ziemniaki wykopały dziki.', ucieczka: '{z} wybrał ziemniaki. Podobno dorodne.' },
  },
  nocka: {
    tytul: 'Nocna zmiana', opis: '{z} ma nocną zmianę przed meczem, a brygadzista nie jest kibicem. Prosi, żeby mógł potem pospać.', uklad: 'Prosto z pracy na mecz', kondycja: -24, waga: 4, zmianowy: true,
    epilogi: { zgoda: '{z} spał szesnaście godzin. Rodzina dwa razy sprawdzała puls.', uklad: '{z} przyjechał w kasku ochronnym. Główkował w nim na rozgrzewce.', odmowa: '{z} zamienił się zmianą. Teraz jest winien przysługę trzem osobom.', ucieczka: '{z} zasnął w autobusie i dojechał do pętli.' },
  },
  wesele: {
    tytul: 'Wesele kuzynki', opis: '{z} jest świadkiem na weselu kuzynki. Orkiestra gra do białego rana, a poprawiny są w dzień meczu.', uklad: 'Idź, ale wyjdź po oczepinach', kondycja: -22, waga: 4,
    epilogi: { zgoda: '{z} złapał muszkę pana młodego. Kuzynka przysłała szatni pół tortu.', uklad: '{z} wyszedł po oczepinach. Oczepiny były o czwartej.', odmowa: '{z} zagrał w garniturowych skarpetach. Kuzynka już się nie odzywa.', ucieczka: 'Na meczu był tylko SMS: „gorzko, gorzko”.' },
  },
  egzamin: {
    tytul: 'Egzamin', opis: '{z} ma w poniedziałek ważny egzamin, a zeszyt pożyczył dopiero wczoraj.', uklad: 'Ucz się w autobusie', kondycja: -9, waga: 4, tygodnie: [17, 25], wiek: [16, 24],
    epilogi: { zgoda: '{z} zdał. Mama zawodnika przyniosła do klubu sernik.', uklad: '{z} rozwiązywał zadania na ławce. Bramkarz sprawdził wyniki.', odmowa: '{z} zagrał, a potem pisał poprawkę. Pytali o spalonego.', ucieczka: '{z} został z książkami. Podobno pierwszy raz w życiu.' },
  },
  prawko: {
    tytul: 'Egzamin na prawo jazdy', opis: '{z} siódmy raz zdaje na prawo jazdy. Termin wypadł w dniu meczu, a następny jest za pół roku.', uklad: 'Zdaj i przyjedź na mecz', kondycja: -10, waga: 2, wiek: [17, 27],
    epilogi: { zgoda: '{z} zdał! Od poniedziałku wszyscy omijają rynek.', uklad: '{z} oblał na łuku, ale na mecz zdążył. Autobusem.', odmowa: '{z} przełożył egzamin. Pachołki na placu odetchnęły.', ucieczka: '{z} pojechał na egzamin. Szukano go potem na rondzie.' },
  },
  chrzciny: {
    tytul: 'Chrzciny', opis: '{z} zostaje ojcem chrzestnym. Ksiądz wyznaczył godzinę i nie zmieni jej nawet dla wicelidera.', uklad: 'Po kościele prosto na boisko', kondycja: -12, waga: 3,
    epilogi: { zgoda: 'Dziecko dostało na imię po stadionie. {z} twierdzi, że to żart.', uklad: '{z} wbiegł na boisko ze świecą. Kapitan ją zgasił.', odmowa: 'Zastępczym chrzestnym został listonosz. {z} długo tego nie zapomni.', ucieczka: '{z} trzymał dziecko do chrztu, gdy my trzymaliśmy wynik.' },
  },
  swiniobicie: {
    tytul: 'Świniobicie u teścia', opis: 'Teść woła na świniobicie, a teściowi się nie odmawia. {z} prosi o zrozumienie i obiecuje kaszankę.', uklad: 'Zdążysz przed rozgrzewką', kondycja: -15, waga: 2, tygodnie: [8, 20], wiek: [23, 45],
    epilogi: { zgoda: '{z} dotrzymał słowa. Przez tydzień szatnia pachniała majerankiem.', uklad: '{z} zagrał na pełnym żołądku. Przeciwnik bał się podejść.', odmowa: '{z} przyszedł bez kaszanki i bez humoru.', ucieczka: 'Teść wygrał z trenerem jeden do zera.' },
  },
  remiza: {
    tytul: 'Zawody strażackie', opis: 'Gminne zawody straży ochotniczej są w dniu meczu. {z} biega w sztafecie z prądownicą i nie ma zmiennika.', uklad: 'Sztafeta, prysznic i mecz', kondycja: -17, waga: 2, tygodnie: [3, 25], zawody: ['strażak', 'stolarz', 'elektryk', 'murarz', 'dekarz', 'mechanik'],
    epilogi: { zgoda: 'Straż zajęła drugie miejsce. {z} pokazał medal nawet bramkarzowi rywali.', uklad: '{z} przyjechał na sygnale. Dosłownie.', odmowa: '{z} zagrał, ale na dźwięk syreny wybiegł poza boisko.', ucieczka: '{z} wybrał sikawkę.' },
  },
  krowa: {
    tytul: 'Krowa się cieli', opis: '{z} dzwoni z obory. Krowa Mućka wybrała sobie ten weekend i nie negocjuje terminu.', uklad: 'Niech sąsiad popilnuje', kondycja: -14, waga: 2, zawody: ['rolnik', 'uczeń', 'masarz', 'listonosz'],
    epilogi: { zgoda: 'Cielak zdrowy. {z} nazwał go Trener.', uklad: '{z} co kwadrans pytał ławkę o wieści z obory.', odmowa: 'Krowa poradziła sobie sama. {z} nie poradził sobie z żalem.', ucieczka: '{z} odbiera poród. Zwycięstwa odbierze innym razem.' },
  },
};
export const ODPOWIEDZI = { zgoda: 'Masz wolne', odmowa: 'Mecz jest ważniejszy' } as const;

export const OPIS_TRANSPORTU: Record<Transport, { nazwa: string; opis: string }> = {
  autokar: { nazwa: 'Autokar', opis: 'Rozkładane fotele i film o karate. Nogi dojeżdżają wypoczęte.' },
  busy: { nazwa: 'Dwa busy', opis: 'Tak jeżdżą wszyscy. Ani wygodnie, ani strasznie.' },
  auta: { nazwa: 'Prywatne auta', opis: 'Pięciu w maluchu, torba na kolanach. Tanio, ale ktoś może źle skręcić.' },
};
export const ZABLADZIL = [
  '{z} skręcił za kapliczką w lewo zamiast w prawo. Dojechał, gdy sędzia patrzył na zegarek.',
  '{z} pojechał do wsi o tej samej nazwie, ale w innym powiecie. Zdążył bez rozgrzewki.',
  '{z} zapytał o drogę kibica rywali. Zwiedził dzięki temu trzy żwirownie.',
  '{z} stanął za pochodem krów. Wbiegł na boisko prosto z auta.',
] as const;

export const OPIS_WADY: Record<WadaAsystenta, { nazwa: string; opis: string; mowi: string }> = {
  koledzy: { nazwa: 'forsuje kolegów', opis: 'Ma w kadrze kilku znajomych i widzi w nich gwiazdy. Gdy mówi, że kogoś dobrze zna, sprawdź go na boisku treningowym.', mowi: 'Znam go od lat, na nim się nie zawiedziesz.' },
  weterani: { nazwa: 'wierzy tylko starym', opis: 'Zawodnik przed trzydziestką to dla niego junior. Gdy chwali doświadczenie, spójrz na kondycję.', mowi: 'Doświadczenia nie kupisz. On już wszystko widział.' },
  mlodziez: { nazwa: 'zakochany w młodzieży', opis: 'Każdego nastolatka porównuje do mistrza świata. Gdy mówi o talencie, policz do dziesięciu.', mowi: 'Młody aż się pali. Drugi taki talent nieprędko się trafi.' },
  twardziel: { nazwa: 'nie widzi zmęczenia', opis: 'Za jego czasów grało się ze złamaną nogą. Kondycję sprawdzaj samodzielnie.', mowi: 'Zmęczony? Za moich czasów to się nazywało rozgrzewka.' },
  pamiec: { nazwa: 'pamięta tylko ostatni mecz', opis: 'Jeden dobry występ i widzi reprezentanta, jeden słaby i skreśla. Patrz na średnią ocen.', mowi: 'Widziałeś go ostatnio? Taki musi grać.' },
};
/** Co mówi, gdy naprawdę coś zauważył. */
export const DOBRE_RADY = { gaz: 'Na treningu wszystko mu wchodzi. Jest w gazie.', dol: '{s} dziś chodzi jak struty. Zostawiłbym go na ławce.', zmeczenie: '{s} ledwo wchodzi po schodach. Trzeba dać mu odpocząć.', lepszy: 'Na tę pozycję pasuje dziś lepiej. Sprawdź sam.' } as const;

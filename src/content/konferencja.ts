import type { OkazjaKonferencji, TonKonferencji, TypTrenera } from '../sim/model/typy.ts';
import type { Skutek } from './zdarzenia.ts';

export interface OdpowiedzNaKonferencji { tekst: string; ton: TonKonferencji; skutki: Skutek[] }
export interface PytanieKonferencji {
  id: string;
  /** Bez okazji pytanie pasuje do każdego ważnego meczu. */
  okazja?: OkazjaKonferencji;
  pytanie: string;
  odpowiedzi: [OdpowiedzNaKonferencji, OdpowiedzNaKonferencji, OdpowiedzNaKonferencji];
}

export const OKAZJE_KONFERENCJI: Record<OkazjaKonferencji, string> = {
  europa: 'Przyjechała nawet zagraniczna prasa. Jeden dziennikarz, ale z walizką.',
  derby: 'Przed derbami sala w remizie jest pełna. Połowa przyszła dla ciastek.',
  nemezis: 'Wszyscy wiedzą, kto siedzi na ławce rywala. Długopisy już piszą.',
  puchar: 'Mecz pucharowy. Redakcja pożyczyła mikrofon od księdza.',
  szczyt: 'Mecz na szczycie. Przyszło dwóch dziennikarzy i ktoś, kto szukał toalety.',
  utrzymanie: 'Robi się nerwowo na dole tabeli. Redaktor przyniósł chusteczki.',
  inauguracja: 'Pierwszy mecz sezonu. Wszyscy opaleni i pełni nadziei.',
};

/** Co wynika z tonu. Pokazujemy to przy odpowiedzi, żeby ryzyko było widoczne. */
export const OPIS_TONU: Record<TonKonferencji, { nazwa: string; opis: string }> = {
  obietnica: { nazwa: 'Obietnica', opis: 'wygrana ją potwierdzi, porażka zaboli' },
  skromnie: { nazwa: 'Skromnie', opis: 'mało do stracenia' },
  zaczepka: { nazwa: 'Zaczepka', opis: 'trener rywala odpowie po swojemu' },
  zart: { nazwa: 'Żart', opis: 'rozluźnia szatnię' },
};

/** Jak trener rywala znosi zaczepki. Kto zna jego charakter, wie, kogo warto drażnić. */
export const REAKCJA_TRENERA: Record<TypTrenera, string> = {
  rzemieslnik: '{t} wzruszył ramionami i wrócił do pachołków. Zaczepka nic nie dała.',
  murarz: '{t} powiesił te słowa nad bramką. Jego obrona będzie jeszcze ciaśniejsza.',
  ostry: '{t} przeczytał to drużynie dwa razy. Korki już są naostrzone.',
  hazardzista: '{t} rzucił słuchawką i zmienił skład trzy razy. O to chodziło.',
  kameleon: '{t} notował każde słowo. Teraz wie o nas trochę więcej.',
};

export const PYTANIA_KONFERENCJI: readonly PytanieKonferencji[] = [
  { id: 'd1', okazja: 'derby', pytanie: 'Za miedzą mówią, że to oni rządzą w gminie. Co Pan na to?', odpowiedzi: [
    { tekst: 'W niedzielę pokażemy, czyja jest gmina.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'Oni rządzą? Nawet krowy od nich uciekają.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'To dobry zespół. Będzie ciężko.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 2 }, { typ: 'kibice', ile: -2 }] }] },
  { id: 'd2', okazja: 'derby', pytanie: 'Czy w derbach liczy się styl, czy tylko wynik?', odpowiedzi: [
    { tekst: 'Wynik. I on będzie nasz.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Liczy się, kto pierwszy dojdzie do grilla.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Liczy się, żeby wszyscy wrócili zdrowi.', ton: 'skromnie', skutki: [{ typ: 'morale', ile: 1 }] }] },
  { id: 'n1', okazja: 'nemezis', pytanie: 'Znów spotyka się Pan ze starym znajomym. Podacie sobie ręce?', odpowiedzi: [
    { tekst: 'Podam mu rękę po naszym zwycięstwie.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'Podam. Ktoś musi go z tej ławki podnieść.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 6 }] },
    { tekst: 'Oczywiście. Po meczu wszyscy jesteśmy kolegami.', ton: 'skromnie', skutki: [{ typ: 'reputacja', ile: 1 }] }] },
  { id: 'e1', okazja: 'europa', pytanie: 'Czy nie boicie się tak silnego rywala z zagranicy?', odpowiedzi: [
    { tekst: 'Niech oni się boją. Awansujemy ich kosztem.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 6 }] },
    { tekst: 'Boimy się tylko jedzenia w samolocie.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Przyjechaliśmy się uczyć.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 2 }, { typ: 'kibice', ile: -2 }] }] },
  { id: 'c1', okazja: 'puchar', pytanie: 'Puchar gminny to przygoda czy cel?', odpowiedzi: [
    { tekst: 'Cel. Półka na puchar już wisi.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Przygoda. Jak każda wyprawa z naszym kierowcą.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Najważniejsza jest liga.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }, { typ: 'kibice', ile: -1 }] }] },
  { id: 's1', okazja: 'szczyt', pytanie: 'To mecz o fotel lidera. Kto go wygodniej wysiedzi?', odpowiedzi: [
    { tekst: 'My. Prezes już zamówił poduszkę.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Na pewno nie oni, im się nogi trzęsą.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'Do końca sezonu jeszcze daleko.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 2 }, { typ: 'kibice', ile: -1 }] }] },
  { id: 's2', okazja: 'szczyt', pytanie: 'Czy drużyna wytrzyma presję?', odpowiedzi: [
    { tekst: 'Wytrzyma i wygra. Zapisał Pan?', ton: 'obietnica', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: 3 }] },
    { tekst: 'Presję mamy tylko w oponach busa.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Zobaczymy. To młodzi ludzie, dajmy im grać.', ton: 'skromnie', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: -2 }] }] },
  { id: 'u1', okazja: 'utrzymanie', pytanie: 'Tabela wygląda groźnie. Czy spadek zagląda Wam w oczy?', odpowiedzi: [
    { tekst: 'Nie spadniemy. Zaczynamy od tego meczu.', ton: 'obietnica', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'zaufanie', ile: 2 }] },
    { tekst: 'Zagląda, ale mamy zaciągnięte zasłony.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Trzeba spokojnie zbierać punkty.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 'i1', okazja: 'inauguracja', pytanie: 'Nowy sezon, nowe nadzieje. Na co stać tę drużynę?', odpowiedzi: [
    { tekst: 'Na dużo. Zobaczycie już w pierwszym meczu.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'Na nowe siatki do bramek. Ledwo.', ton: 'zart', skutki: [{ typ: 'morale', ile: 1 }, { typ: 'kibice', ile: 1 }] },
    { tekst: 'Na ciężką pracę. Reszta przyjdzie sama.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 2 }] }] },
  { id: 'o1', pytanie: 'Jak Pan ocenia trenera rywali?', odpowiedzi: [
    { tekst: 'Fachowiec. Mam do niego szacunek.', ton: 'skromnie', skutki: [{ typ: 'reputacja', ile: 1 }] },
    { tekst: 'Ma ładny dres. Na tym kończę pochwały.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 4 }] },
    { tekst: 'Nie wiem. Zawsze pożycza ode mnie długopis.', ton: 'zart', skutki: [{ typ: 'morale', ile: 1 }] }] },
  { id: 'o2', pytanie: 'Co powie Pan kibicom, którzy jeszcze się wahają, czy przyjść?', odpowiedzi: [
    { tekst: 'Niech przyjdą. Zobaczą zwycięstwo.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'Kiełbasa będzie ciepła. Za resztę nie ręczę.', ton: 'zart', skutki: [{ typ: 'kibice', ile: 2 }] },
    { tekst: 'Będziemy wdzięczni za każde gardło.', ton: 'skromnie', skutki: [{ typ: 'kibice', ile: 2 }] }] },
  { id: 'o3', pytanie: 'Zdradzi Pan, w jakim składzie zagracie?', odpowiedzi: [
    { tekst: 'W zwycięskim.', ton: 'obietnica', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: 2 }] },
    { tekst: 'W jedenastu. Tyle mogę potwierdzić.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Najpierw dowie się drużyna.', ton: 'skromnie', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: -1 }] }] },
  { id: 'o4', pytanie: 'Rywale podobno zlekceważyli ten mecz i trenowali tylko raz. Skomentuje Pan?', odpowiedzi: [
    { tekst: 'Raz? To już wiem, skąd ta forma.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Nie wierzę plotkom, nawet dobrym.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] },
    { tekst: 'My też raz. Ale od poniedziałku do piątku.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] }] },
  { id: 'o5', pytanie: 'Ostatnie pytanie, redakcja nalega: jaki będzie wynik?', odpowiedzi: [
    { tekst: 'Trzy punkty dla nas, resztę niech Pan dopisze.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'zaufanie', ile: -1 }] },
    { tekst: 'Okrągły, jak piłka.', ton: 'zart', skutki: [{ typ: 'morale', ile: 1 }] },
    { tekst: 'Nie jestem wróżką. Zagramy najlepiej, jak umiemy.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 'd3', okazja: 'derby', pytanie: 'Połowa Pana drużyny ma za miedzą rodzinę. To pomaga czy przeszkadza?', odpowiedzi: [
    { tekst: 'W niedzielę rodziny nie ma. Jest wygrana.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Pomaga. Wiemy, co jedli na śniadanie.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Najważniejsze, żeby potem dało się usiąść przy jednym stole.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 2 }] }] },
  { id: 'n2', okazja: 'nemezis', pytanie: 'Pana stary znajomy mówi, że zna Pana na pamięć. Jest się czego bać?', odpowiedzi: [
    { tekst: 'Zna tylko te mecze, które wygrał. To krótka lista.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 6 }] },
    { tekst: 'Niech zna. Wynik i tak go zaskoczy.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Ja też go znam. Będzie ciekawie.', ton: 'skromnie', skutki: [{ typ: 'reputacja', ile: 1 }] }] },
  { id: 'n3', okazja: 'nemezis', pytanie: 'Zacznijmy od niego. Tęskni Pan, gdy długo nie gracie?', odpowiedzi: [
    { tekst: 'Jak za bólem zęba.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'Tęsknię za jego termosem. Dobra herbata.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Lubię mecze z dobrymi trenerami.', ton: 'skromnie', skutki: [{ typ: 'reputacja', ile: 1 }] }] },
  { id: 'e2', okazja: 'europa', pytanie: 'W ich mieście jest więcej ludzi niż w całym naszym powiecie. Robi to wrażenie?', odpowiedzi: [
    { tekst: 'Na boisku jest jedenastu. Tylu ogramy.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Robi. Zwłaszcza że mają dwie piekarnie.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Szanujemy ich i zagramy swoje.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 2 }] }] },
  { id: 'c2', okazja: 'puchar', pytanie: 'Finał pucharu jest coraz bliżej. Śni się Panu po nocach?', odpowiedzi: [
    { tekst: 'Śni się. I w śnie zawsze go wygrywamy.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'Śni mi się kret. Od trzech lat ten sam.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Najpierw ten mecz, potem sny.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 's3', okazja: 'szczyt', pytanie: 'Obie drużyny są w czubie tabeli. Kto jest faworytem?', odpowiedzi: [
    { tekst: 'My. Nie będę udawał.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 2 }] },
    { tekst: 'Oni. Tak im powiedzcie, niech się rozluźnią.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 4 }] },
    { tekst: 'Faworyta poznamy po meczu.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 'u2', okazja: 'utrzymanie', pytanie: 'Gracie z drużyną, która też broni się przed spadkiem. To mecz o życie?', odpowiedzi: [
    { tekst: 'O życie. I my przeżyjemy.', ton: 'obietnica', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: 3 }] },
    { tekst: 'O życie to jest wykopki. To jest mecz.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'To mecz o trzy punkty, jak każdy.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 'i2', okazja: 'inauguracja', pytanie: 'Jak minęło lato? Drużyna jest gotowa?', odpowiedzi: [
    { tekst: 'Gotowa na trzy punkty.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Gotowa. Znaleźliśmy już prawie wszystkie buty.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Dowiemy się po pierwszym gwizdku.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 'i3', okazja: 'inauguracja', pytanie: 'Czego życzyć drużynie na ten sezon?', odpowiedzi: [
    { tekst: 'Niczego. Wszystko weźmiemy sami.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Suchych skarpet i ślepego sędziego.', ton: 'zart', skutki: [{ typ: 'kibice', ile: 2 }] },
    { tekst: 'Zdrowia. Reszta zależy od nas.', ton: 'skromnie', skutki: [{ typ: 'morale', ile: 1 }] }] },
  { id: 'o7', pytanie: 'Mówi się, że Pana drużyna gra brzydko. Zgadza się Pan?', odpowiedzi: [
    { tekst: 'Brzydko? Proszę zobaczyć rywali.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 4 }] },
    { tekst: 'Ładnie to gra orkiestra. My gramy skutecznie i wygramy.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }] },
    { tekst: 'Nad stylem jeszcze pracujemy.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 'o8', pytanie: 'Co je drużyna przed takim meczem?', odpowiedzi: [
    { tekst: 'To samo co zawsze: rosół i nerwy.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Nieważne co. Ważne, że głodna jest wygranej.', ton: 'obietnica', skutki: [{ typ: 'morale', ile: 1 }, { typ: 'kibice', ile: 3 }] },
    { tekst: 'To, co zaleci masażysta. Czyli kanapki.', ton: 'skromnie', skutki: [{ typ: 'morale', ile: 1 }] }] },
  { id: 'o9', pytanie: 'Którego z rywali boi się Pan najbardziej?', odpowiedzi: [
    { tekst: 'Szukałem długo. Nie znalazłem.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'morale', ile: 1 }] },
    { tekst: 'Kierowcy autobusu. Parkuje jak chce.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Każdego trzeba pilnować.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 'o10', pytanie: 'Prezes siedzi w pierwszym rzędzie. Coś by mu Pan przekazał?', odpowiedzi: [
    { tekst: 'Niech szykuje premie. Będą potrzebne.', ton: 'obietnica', skutki: [{ typ: 'morale', ile: 3 }, { typ: 'zaufanie', ile: -1 }] },
    { tekst: 'Że krzesło ma złamaną nogę.', ton: 'zart', skutki: [{ typ: 'morale', ile: 1 }] },
    { tekst: 'Podziękowania za cierpliwość.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 3 }] }] },
  { id: 'o11', pytanie: 'Rywale mają nowe dresy. Wy wciąż w starych. Komentarz?', odpowiedzi: [
    { tekst: 'Dres nie strzela. Oni zresztą też nie.', ton: 'zaczepka', skutki: [{ typ: 'kibice', ile: 5 }] },
    { tekst: 'Stare są sprawdzone. Mają nawet kieszeń.', ton: 'zart', skutki: [{ typ: 'morale', ile: 2 }] },
    { tekst: 'Dresy przyjdą z czasem.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 1 }] }] },
  { id: 'o12', pytanie: 'Ile osób przyjdzie na mecz, gdy pada, a w telewizji leci serial?', odpowiedzi: [
    { tekst: 'Komplet. A wyjdą zadowoleni, bo wygramy.', ton: 'obietnica', skutki: [{ typ: 'kibice', ile: 4 }] },
    { tekst: 'Tyle, ile mamy parasoli.', ton: 'zart', skutki: [{ typ: 'kibice', ile: 2 }] },
    { tekst: 'Rozumiem tych, którzy zostaną. Serial jest dobry.', ton: 'skromnie', skutki: [{ typ: 'morale', ile: 1 }] }] },
  { id: 'o6', pytanie: 'Sędzia, pogoda, murawa: czego obawia się Pan najbardziej?', odpowiedzi: [
    { tekst: 'Niczego. To rywal powinien się obawiać.', ton: 'zaczepka', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: 2 }] },
    { tekst: 'Kreta. On nie zna się na przepisach.', ton: 'zart', skutki: [{ typ: 'kibice', ile: 2 }] },
    { tekst: 'Że sami sobie utrudnimy.', ton: 'skromnie', skutki: [{ typ: 'zaufanie', ile: 2 }, { typ: 'morale', ile: -1 }] }] },
];

/** Gazeta po meczu wraca do najgłośniejszych słów. {c} to cytat z konferencji. */
export const ECHO: Record<TonKonferencji, Record<'wygrana' | 'remis' | 'porazka', readonly [string, string]>> = {
  obietnica: {
    wygrana: ['„{c}” Powiedział i dotrzymał. Redakcja zjadła kapelusz.', 'Słowny trener! „{c}” wisi już w sklepie nad kasą.'],
    remis: ['„{c}” Wyszło w połowie. Redakcja przyznaje pół racji.', 'Obietnica zremisowana. „{c}” wydrukujemy jeszcze raz za tydzień.'],
    porazka: ['„{c}” Przypominamy te słowa na pierwszej stronie, dużą czcionką.', 'Miało być inaczej: „{c}”. Kibice wycinają cytat i pytają, komu oddać.'],
  },
  skromnie: {
    wygrana: ['Trener skromny, wynik nie. „{c}”, mówił przed meczem.', '„{c}” A potem wygrali. Skromność w cenie.'],
    remis: ['„{c}” Punkt pasuje do tych słów jak ulał.', 'Spokojne słowa, spokojny remis. „{c}”'],
    porazka: ['„{c}” Przynajmniej nikt niczego nie obiecywał.', 'Porażka bez skandalu. „{c}”, uprzedzał trener.'],
  },
  zaczepka: {
    wygrana: ['„{c}” Zakpił i wygrał. Rywal wyjechał bocznym wyjściem.', 'Kto się śmieje ostatni? „{c}” powtarza dziś cała wieś.'],
    remis: ['„{c}” Po remisie obie strony udają, że tego nie było.', 'Miało być śmiesznie, było po równo. „{c}”'],
    porazka: ['„{c}” Rywal prosi o autograf pod tym zdaniem.', 'Zaczepka wróciła jak bumerang. „{c}”'],
  },
  zart: {
    wygrana: ['„{c}” Śmieszny trener, poważny wynik.', 'Humor dopisał, punkty też. „{c}”'],
    remis: ['„{c}” Żart był lepszy niż mecz.', 'Remis z uśmiechem. „{c}”'],
    porazka: ['„{c}” Po porażce ten żart już nie śmieszy.', 'Kabaret przed meczem, dramat po. „{c}”'],
  },
};

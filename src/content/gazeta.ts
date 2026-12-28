import type { Wybor } from './zdarzenia.ts';

export type Okazja = 'wygrana' | 'remis' | 'porazka' | 'pogrom' | 'kleska' | 'derby';

export interface Pytanie {
  id: string;
  okazja: Okazja;
  pytanie: string;
  odpowiedzi: [Wybor, Wybor, Wybor];
}

export const TYTUL_GAZETY = 'Głos Gminy';

/** Epilog to nagłówek w następnym wydaniu. */
export const PYTANIA: readonly Pytanie[] = [
  { id: 'w1', okazja: 'wygrana', pytanie: 'Panie trenerze, komu zawdzięcza Pan to zwycięstwo?', odpowiedzi: [
    { tekst: 'Chłopakom. Zostawili na boisku płuca.', skutki: [{ typ: 'morale', ile: 3 }], epilog: 'Trener chwali drużynę. Płuc na boisku nie znaleziono.' },
    { tekst: 'Zarządowi, który daje nam spokój.', skutki: [{ typ: 'zaufanie', ile: 3 }, { typ: 'morale', ile: -1 }], epilog: 'Prezes wyciął artykuł i oprawił w ramkę.' },
    { tekst: 'Kibicom. Było ich słychać w sąsiedniej gminie.', skutki: [{ typ: 'kibice', ile: 4 }], epilog: 'Trener dziękuje kibicom. Kibice stracili głos.' }] },
  { id: 'w2', okazja: 'wygrana', pytanie: 'Czy to już drużyna na awans?', odpowiedzi: [
    { tekst: 'Oczywiście. Proszę szykować szampana.', skutki: [{ typ: 'kibice', ile: 6 }, { typ: 'zaufanie', ile: -3 }], epilog: '„Szykujcie szampana!” Sklep zamówił dwie butelki.' },
    { tekst: 'Liczy się tylko następny mecz.', skutki: [{ typ: 'sila', ile: 0.5 }], epilog: 'Trener ostrożny. Redakcja ziewnęła.' },
    { tekst: 'O to proszę pytać prezesa.', skutki: [{ typ: 'zaufanie', ile: 2 }, { typ: 'kibice', ile: -2 }], epilog: 'Prezes odpowiadał dwie godziny. Druk w odcinkach.' }] },
  { id: 'w3', okazja: 'wygrana', pytanie: 'Rywal twierdzi, że mieliście szczęście. Co Pan na to?', odpowiedzi: [
    { tekst: 'Szczęście trzeba wytrenować.', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: 1 }], epilog: 'Trener zdradza sekret: trening szczęścia w każdy wtorek.' },
    { tekst: 'Niech lepiej nauczą się bronić.', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'reputacja', ile: -1 }], epilog: 'Wojna na słowa! Rywal odpowie, gdy znajdzie słownik.' },
    { tekst: 'Mieli rację. Zagraliśmy słabo.', skutki: [{ typ: 'morale', ile: -3 }, { typ: 'sila', ile: 1 }], epilog: 'Trener niezadowolony po wygranej. Drużyna biegała karne kółka.' }] },
  { id: 'w4', okazja: 'wygrana', pytanie: 'Niektórzy trenerzy mówią o sobie, że są wyjątkowi. A Pan?', odpowiedzi: [
    { tekst: 'Ja jestem zwyczajny. Wyjątkowi są oni.', skutki: [{ typ: 'morale', ile: 4 }, { typ: 'kibice', ile: -1 }], epilog: 'Trener zwyczajny. Płaszcz też z komisu.' },
    { tekst: 'Nie jestem jednym z wielu.', skutki: [{ typ: 'kibice', ile: 6 }, { typ: 'morale', ile: -2 }], epilog: 'Trener wyjątkowy! Żona prosi o sprostowanie.' },
    { tekst: 'Wyjątkowy to jest nasz prezes.', skutki: [{ typ: 'zaufanie', ile: 4 }, { typ: 'kibice', ile: -3 }], epilog: 'Prezes wyjątkowy. Nakład wykupił prezes.' }] },
  { id: 'r1', okazja: 'remis', pytanie: 'Punkt zdobyty czy dwa stracone?', odpowiedzi: [
    { tekst: 'Zdobyty. Szanujemy każdy punkt.', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: -2 }], epilog: 'Trener szanuje punkt. Punkt odwzajemnia szacunek.' },
    { tekst: 'Stracone. Mieliśmy ich na widelcu.', skutki: [{ typ: 'morale', ile: -2 }, { typ: 'kibice', ile: 3 }], epilog: '„Mieliśmy ich na widelcu”. Widelca szukamy do dziś.' },
    { tekst: 'Proszę spytać sędziego.', skutki: [{ typ: 'kibice', ile: 4 }, { typ: 'reputacja', ile: -1 }], epilog: 'Sędzia nie odbiera telefonu.' }] },
  { id: 'r2', okazja: 'remis', pytanie: 'Kibice trochę się nudzili. Będzie ciekawiej?', odpowiedzi: [
    { tekst: 'Obiecuję fajerwerki.', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'zaufanie', ile: -2 }], epilog: 'Będą fajerwerki! Straż pożarna prosi o szczegóły.' },
    { tekst: 'Nudę mamy przećwiczoną.', skutki: [{ typ: 'sila', ile: 0.5 }, { typ: 'kibice', ile: -3 }], epilog: 'Trener dumny z nudy. Redaktor zasnął nad notatkami.' },
    { tekst: 'Wprowadzę kilku młodych.', skutki: [{ typ: 'kibice', ile: 2 }, { typ: 'morale', ile: -1 }], epilog: 'Młodzież na boisko! Mamy już pakują kanapki.' }] },
  { id: 'r3', okazja: 'remis', pytanie: 'Czy to był zwycięski remis, jak ten na Wembley?', odpowiedzi: [
    { tekst: 'Tak. Bramkarz zatrzymał Anglię.', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'zaufanie', ile: -2 }], epilog: 'Bramkarz zatrzymał Anglię. Anglia nie wiedziała, że gra.' },
    { tekst: 'Remis to remis. Piłka jest okrągła.', skutki: [{ typ: 'morale', ile: 2 }], epilog: 'Trener: piłka jest okrągła. Redakcja sprawdziła, zgadza się.' },
    { tekst: 'Dopóki gramy, wszystko się może zdarzyć.', skutki: [{ typ: 'morale', ile: 3 }, { typ: 'kibice', ile: -2 }], epilog: 'Wszystko się może zdarzyć. Zdarzył się remis.' }] },
  { id: 'p1', okazja: 'porazka', pytanie: 'Kto zawinił?', odpowiedzi: [
    { tekst: 'Ja. Biorę to na siebie.', skutki: [{ typ: 'morale', ile: 4 }, { typ: 'zaufanie', ile: -3 }], epilog: 'Trener bierze winę na siebie. Ciężka, ale uniósł.' },
    { tekst: 'Kilku zawodników przeszło obok meczu.', skutki: [{ typ: 'morale', ile: -5 }, { typ: 'zaufanie', ile: 3 }], epilog: 'Trener ma pretensje. Zawodnicy przeszli obok trenera.' },
    { tekst: 'Boisko. Kret znowu był aktywny.', skutki: [{ typ: 'kibice', ile: 2 }, { typ: 'reputacja', ile: -1 }], epilog: 'Kret odmawia komentarza.' }] },
  { id: 'p2', okazja: 'porazka', pytanie: 'Czy boi się Pan o posadę?', odpowiedzi: [
    { tekst: 'Boję się tylko teściowej.', skutki: [{ typ: 'kibice', ile: 3 }, { typ: 'zaufanie', ile: -1 }], epilog: 'Teściowa trenera przysłała sprostowanie.' },
    { tekst: 'Prezes wie, że budujemy coś trwałego.', skutki: [{ typ: 'zaufanie', ile: 3 }], epilog: 'Budowa trwa. Pozwolenia na razie brak.' },
    { tekst: 'Następny mecz pokaże, kto tu się boi.', skutki: [{ typ: 'sila', ile: 1 }, { typ: 'zaufanie', ile: -3 }], epilog: 'Trener grozi następnym meczem.' }] },
  { id: 'p3', okazja: 'porazka', pytanie: 'Co powiedział Pan drużynie w szatni?', odpowiedzi: [
    { tekst: 'Że w nich wierzę.', skutki: [{ typ: 'morale', ile: 3 }], epilog: 'Trener wierzy. Drużyna sprawdza, czy to na poważnie.' },
    { tekst: 'Tego nie da się wydrukować.', skutki: [{ typ: 'morale', ile: -3 }, { typ: 'sila', ile: 1 }], epilog: 'Cytat trenera zastąpiliśmy przepisem na ciasto.' },
    { tekst: 'Szatnia zostaje w szatni.', skutki: [{ typ: 'morale', ile: 1 }, { typ: 'kibice', ile: -1 }], epilog: 'Tajemnice szatni. Wiemy tylko o zapachu.' }] },
  { id: 'p4', okazja: 'porazka', pytanie: 'Kibice pytają, czy sędzia nie był przypadkiem świeżo ostrzyżony.', odpowiedzi: [
    { tekst: 'Ja tylko zauważyłem, że pachniał wodą kolońską.', skutki: [{ typ: 'kibice', ile: 6 }, { typ: 'reputacja', ile: -3 }], epilog: 'Zapach skandalu! Redakcja kupiła tę samą wodę.' },
    { tekst: 'Przegraliśmy sami, bez pomocy fryzjera.', skutki: [{ typ: 'reputacja', ile: 3 }, { typ: 'morale', ile: -2 }], epilog: 'Trener uczciwy do bólu. Bolało drużynę.' },
    { tekst: 'Bez mojego mecenasa nie rozmawiam.', skutki: [{ typ: 'kibice', ile: 2 }, { typ: 'zaufanie', ile: -2 }], epilog: 'Mecenas trenera też nie rozmawia. Jest na rybach.' }] },
  { id: 'g1', okazja: 'pogrom', pytanie: 'Rozgromiliście ich! Nie było Panu żal rywala?', odpowiedzi: [
    { tekst: 'Było. Dlatego skończyliśmy na tylu.', skutki: [{ typ: 'kibice', ile: 6 }, { typ: 'reputacja', ile: -1 }], epilog: 'Trener bez litości. Rywal prosi o rewanż za kilka lat.' },
    { tekst: 'Szacunek dla rywala, walczył do końca.', skutki: [{ typ: 'reputacja', ile: 2 }], epilog: 'Klasa po meczu. Rywal otarł łzy szalikiem.' },
    { tekst: 'To nic. Mogliśmy strzelić więcej.', skutki: [{ typ: 'morale', ile: -2 }, { typ: 'sila', ile: 1 }], epilog: 'Trener chciał więcej. Siatka w bramce też ma granice.' }] },
  { id: 'g2', okazja: 'pogrom', pytanie: 'Taki wynik u nas w lidze? Niektórzy mówią o niedzieli cudów.', odpowiedzi: [
    { tekst: 'Cud to był drugi gol. Reszta to trening.', skutki: [{ typ: 'morale', ile: 3 }, { typ: 'reputacja', ile: -1 }], epilog: 'Trening zamiast cudu. Proboszcz zawiedziony.' },
    { tekst: 'Proszę sprawdzić. Nic nie mamy do ukrycia.', skutki: [{ typ: 'reputacja', ile: 2 }], epilog: 'Redakcja sprawdziła. Znalazła tylko skarpetę.' },
    { tekst: 'Zazdrość to brzydka rzecz.', skutki: [{ typ: 'kibice', ile: 5 }, { typ: 'reputacja', ile: -2 }], epilog: '„Zazdrość!” Kibice zrobili z tego transparent.' }] },
  { id: 'k1', okazja: 'kleska', pytanie: 'To była katastrofa. Jak się po czymś takim podnieść?', odpowiedzi: [
    { tekst: 'Zapraszam kibiców na piwo i przeprosiny.', skutki: [{ typ: 'portfel', ile: -6 }, { typ: 'kibice', ile: 9 }], epilog: 'Trener stawia! Kibice wybaczyli przed trzecią kolejką.' },
    { tekst: 'Od jutra trenujemy dwa razy dziennie.', skutki: [{ typ: 'kondycja', ile: -6 }, { typ: 'zaufanie', ile: 5 }], epilog: 'Kara: dwa treningi dziennie. Pachołki też są zmęczone.' },
    { tekst: 'Zapominamy. Tego meczu nie było.', skutki: [{ typ: 'morale', ile: 5 }, { typ: 'kibice', ile: -4 }], epilog: 'Tego meczu nie było. Redakcja usuwa zdjęcia.' }] },
  { id: 'k2', okazja: 'kleska', pytanie: 'Kiedyś cała Brazylia płakała na własnym stadionie. Pocieszy to kibiców?', odpowiedzi: [
    { tekst: 'Skoro im się zdarza, to nam też wolno.', skutki: [{ typ: 'morale', ile: 5 }, { typ: 'zaufanie', ile: -4 }], epilog: 'Trener porównał nas do Brazylii. Brazylia prosi, żeby nie.' },
    { tekst: 'Mecz trwa 90 minut, a potem wygrywają inni.', skutki: [{ typ: 'kibice', ile: 3 }, { typ: 'zaufanie', ile: -2 }], epilog: 'Mecz trwa 90 minut. Nam wystarczyło dwadzieścia.' },
    { tekst: 'Zwracam za bilety z własnej kieszeni.', skutki: [{ typ: 'portfel', ile: -8 }, { typ: 'kibice', ile: 11 }], epilog: 'Trener oddał za bilety. Zgłosili się też ci, którzy nie przyszli.' }] },
  { id: 'd1', okazja: 'derby', pytanie: 'Derby zawsze budzą emocje. Co powie Pan sąsiadom?', odpowiedzi: [
    { tekst: 'Granicę gminy widać po poziomie gry.', skutki: [{ typ: 'kibice', ile: 7 }, { typ: 'reputacja', ile: -2 }], epilog: 'Sąsiedzi obrażeni. Na granicy stanął transparent.' },
    { tekst: 'Do zobaczenia w rewanżu. Z szacunkiem.', skutki: [{ typ: 'reputacja', ile: 2 }, { typ: 'kibice', ile: -2 }], epilog: 'Szacunek między sąsiadami. Pożyczona kosiarka wciąż nie wróciła.' },
    { tekst: 'To mecz jak każdy inny.', skutki: [{ typ: 'morale', ile: 2 }, { typ: 'kibice', ile: -4 }], epilog: '„Mecz jak każdy inny”. Kibice nie wiedzą, czy to żart.' }] },
];

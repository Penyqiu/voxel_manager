# B-klasa: plan projektu

Voxelowy menedżer piłkarski: od B-klasy do Ekstraklasy, start w sezonie 1998/99.
Tytuł roboczy. Dokument jest źródłem prawdy dla Claude Code.

## Jak pracować z tym planem

1. Przeczytaj cały dokument i `PROGRESS.md` przed pierwszą zmianą w kodzie.
2. Realizuj etapy w kolejności z rozdziału 14, bez czekania na akceptację.
3. Po etapie: testy, lint, kontrola typów, kryterium „Gotowe, gdy”, odhaczenie tutaj, commit.
4. Wątpliwości i sprzeczności rozstrzygaj samodzielnie: prostsze rozwiązanie zgodne z filarami. Decyzję zapisz w rozdziale 17.
5. Po 3 nieudanych próbach zastosuj prostszy wariant i zapisz to. Nie osłabiaj testów.
6. Nie dodawaj funkcji spoza zakresu. Nową zależność najpierw uzasadnij w rozdziale 17.
7. `PROGRESS.md` mówi, co działa, co zostało, jakie są błędy i jaki jest następny krok.

---

## 1. Wizja

Prowadzisz klub, w którym napastnik ma w sobotę wesele, a budżet zależy od sprzedaży kiełbasek.
Wybierasz skład i taktykę, oglądasz mecz, liczysz pieniądze i patrzysz, jak boisko za remizą zmienia się w stadion.

**Filary, które rozstrzygają spory projektowe:**

1. **Decyzja ma widoczny skutek.** Gracz rozumie, dlaczego wygrał lub przegrał.
2. **Mały klub, konkretni ludzie.** Lepiej 20 zawodników, których się pamięta, niż 2000 rekordów.
3. **Stadion pokazuje postęp.** Rozwój klubu widać w 3D, nie tylko w tabeli.
4. **Szybka kolejka.** Od meczu do meczu 5-10 minut.

**Pętla tygodnia:** trening → zdarzenie → skład i taktyka → mecz → raport → pieniądze → transfery i stadion

**Cel gracza:** mistrzostwo Ekstraklasy. Po nim można grać dalej.
**Porażka:** bankructwo albo rozwiązanie klubu po dwóch ostatnich miejscach z rzędu w B-klasie.
**Potknięcia, po których gra trwa:** spadek i zwolnienie przez zarząd.

## 2. Zakres wersji 1.0

| W zakresie | Poza zakresem |
|---|---|
| 8 lig po 10 stałych klubów, 18 kolejek, awanse i spadki | Puchary krajowe i europejskie |
| Kadra 18-22 zawodników | Drużyny młodzieżowe, sztab |
| 3 formacje, 3 suwaki taktyki | Indywidualne role i rozkazy |
| Mecz tekstowy i voxelowy 3D | Sterowanie zawodnikami |
| Trening, transfery, kontrakty, finanse | Skauting, agenci, wypożyczenia |
| 7 rozbudów stadionu | Swobodny edytor stadionu |
| 15 zdarzeń dla niskich lig i co najmniej 10 dla poziomów 5-1 | Rozgałęziona fabuła |
| Komputer, przeglądarka, język polski | Telefon, multiplayer, inne języki |

Kluby, zawodnicy, miejscowości i sponsorzy są zmyśleni. Bez prawdziwych nazw, herbów i nazwisk znanych osób.

## 3. Technologia

| Obszar | Wybór | Powód |
|---|---|---|
| Język | TypeScript, tryb strict | Dużo danych i reguł |
| Budowanie | Vite | Szybki start |
| Interfejs | React | Tabele i formularze |
| Stan interfejsu | Zustand | Mało kodu, działa poza Reactem |
| 3D | Three.js bez nakładki na React | Pełna kontrola nad pętlą renderowania |
| Zapis | IndexedDB przez `idb` | Miejsce na historię sezonów |
| Walidacja zapisu | Zod | Wykrywa uszkodzone pliki |
| Testy | Vitest, Playwright | Logika oraz główne ścieżki |

Bez backendu, kont i silnika fizyki. Tor piłki wynika z osi czasu meczu.

## 4. Architektura

```text
src/
  sim/          czysta logika, zero importów z React, Three.js i DOM
    rng/        losowość z seedem
    model/      typy i generator danych
    match/      silnik meczu
    season/     terminarz, tabela, kalendarz
    club/       finanse, trening, transfery, stadion
    events/     zdarzenia
    ai/         decyzje innych klubów
  config/       wszystkie liczby balansu
  state/        stan gry i akcje gracza
  save/         zapis, odczyt, migracje
  worker/       symulacja w Web Workerze
  view3d/       scena, modele, animacje, kamery
  ui/           ekrany i komponenty
  content/      teksty, imiona, nazwy, zdarzenia
scripts/        balans meczu i ekonomii
tests/
```

**Twarde reguły:**

- `sim/` nie importuje niczego z `ui/`, `view3d/` ani `state/`. Pilnuje tego lint.
- W `sim/` nie wolno używać `Math.random()` ani `Date.now()`.
- Widok 3D i relacja tekstowa tylko odtwarzają wynik. Nigdy go nie zmieniają.
- Stan gry zmienia się wyłącznie przez akcje, np. `ustawSklad`, `zlozOferte`, `rozegrajKolejke`.
- Kwoty są liczbami całkowitymi w złotych.

**Losowość:** osobne strumienie dla generatora, meczu, zdarzeń i transferów, wyprowadzane z seeda gry. Dodanie losowania w zdarzeniach nie może zmienić wyników meczów.

## 5. Model danych

| Typ | Najważniejsze pola |
|---|---|
| `Zawodnik` | id, imię, nazwisko, wiek, pozycja główna i poboczne, cechy, potencjał, kondycja, morale, forma, kontuzja, kartki, zawód, premia, kontrakt, wygląd |
| `Klub` | id, nazwa, miejscowość, poziom ligi, barwy, kadra, taktyka, saldo, reputacja, stadion, styl AI, historia miejsc |
| `Taktyka` | formacja, pressing, tempo, nastawienie, skład 11, rezerwowi, wykonawca karnych |
| `Mecz` | id, kolejka, gospodarz, gość, seed, wynik, statystyki, zdarzenia |
| `OsCzasu` | zdarzenia i klatki pozycji, tylko dla meczu gracza |
| `Sezon` | rok, terminarze i wyniki 8 lig, bieżący tydzień |
| `Transakcja` | tydzień, kwota, kategoria, opis |
| `StanGry` | wersja zapisu, seed, stan strumieni losowości, sezon, 80 klubów, zawodnicy, cel zarządu, historia |

**Cechy w skali 1-100:** szybkość, technika, podania, strzał, obrona, bramkarstwo, wytrzymałość.
W B-klasie typowy zawodnik ma 30-50 w cechach ważnych dla swojej pozycji, w Ekstraklasie 72-92.

**Pozycje:** bramkarz, obrońca, pomocnik, napastnik. Gra na pobocznej pozycji daje -10% do cech, na obcej -25%.

**Stany:**

| Stan | Skala | Działanie |
|---|---|---|
| Kondycja | 0-100 | Spada w meczu, wraca w tygodniu |
| Morale | 0-100, środek 50 | Od -5% do +5% do cech |
| Forma | średnia ocen z 5 meczów | Od -5% do +5% do cech |

## 6. Silnik meczu

### 6.1 Przebieg

Mecz to 120 faz posiadania, około 45 sekund każda. Każda faza przechodzi przez kroki:

```text
kto ma piłkę → rozegranie → atak → strzał → gol / obrona / pudło
                    ↓          ↓
                  strata    faul lub stały fragment
```

Szansa powodzenia kroku:

```text
szansa = sigmoid( logit(baza) + k * (siła atakujących - siła broniących) )
```

### 6.2 Liczby startowe

| Parametr | Wartość |
|---|---|
| Liczba faz | 120 |
| Rozegranie, baza | 0,50 |
| Atak do strzału, baza | 0,36 |
| Strzał do gola, baza | 0,175 |
| Współczynnik `k` | 0,02 |
| Przewaga gospodarza | +2 punkty siły |

Wartości sprawdzono uproszczoną symulacją: 10 000 meczów na wiersz, jedna ogólna siła drużyny, bez taktyki, zmęczenia i kartek, gospodarz na zmianę.

| Różnica siły | Wygrana silniejszego | Remis | Porażka | Gole na mecz |
|---|---|---|---|---|
| 0 | 39% | 21% | 40% | 3,8 |
| 5 | 56% | 19% | 25% | 3,9 |
| 10 | 72% | 15% | 13% | 4,1 |
| 15 | 85% | 10% | 6% | 4,5 |

Średnia goli maleje z poziomem ligi: 3-4,5 w B-klasie, 2,3-3,2 w Ekstraklasie. Baza strzału zależy więc od poziomu.

To punkt wyjścia. Po dodaniu taktyki, zmęczenia i kartek zestrojenie trzeba powtórzyć w etapie 6.

### 6.3 Siła w poszczególnych krokach

| Krok | Atakujący | Broniący |
|---|---|---|
| Posiadanie | podania i technika pomocy | podania i technika pomocy |
| Rozegranie | podania, technika obrony i pomocy | obrona i szybkość pomocy |
| Atak | szybkość, technika ataku i pomocy | obrona i szybkość obrońców |
| Strzał | strzał wykonawcy | bramkarstwo, w mniejszym stopniu obrona |

### 6.4 Taktyka

| Ustawienie | Zysk | Koszt |
|---|---|---|
| 4-4-2 | Równowaga | Brak wyraźnej przewagi |
| 4-3-3 | Silniejszy atak | Słabszy środek i boki obrony |
| 5-3-2 | Silniejsza obrona | Mniej strzałów |
| Wysoki pressing | Więcej odbiorów | Szybsze zmęczenie, luki za obroną |
| Szybkie tempo | Więcej faz dla obu drużyn | Więcej strat |
| Wolne tempo | Mniej faz, mniej ryzyka | Trudniej odrobić wynik |
| Ofensywne nastawienie | Więcej strzałów | Groźniejsze kontry |
| Defensywne nastawienie | Mniej strzałów rywala | Mniej własnych |

Suwaki mają trzy poziomy. Pojedyncze ustawienie zmienia siłę kroku o najwyżej 4 punkty.

### 6.5 Zmęczenie, faule, kontuzje

- Poniżej 70 kondycji cechy zaczynają spadać, przy 40 są niższe o 20%.
- Cel na drużynę i mecz: 8-14 fauli, 1-3 żółte kartki.
- Czerwona kartka lub druga żółta: gra w osłabieniu i pauza w następnym meczu.
- Cztery żółte kartki w sezonie: jeden mecz pauzy.
- Cel: jedna kontuzja drużyny na 4-5 meczów, zwykle na 1-4 tygodnie.
- Karny: baza 0,75. Rzuty rożne i wolne to osobne fazy ze strzałem.
- Ławka: do 7 rezerwowych, do 5 zmian. To reguła gry, nie odtworzenie przepisów z epoki.
- Kontuzja bez dostępnej zmiany oznacza grę w osłabieniu. Gdy wypada bramkarz, do bramki wchodzi zawodnik z pola.
- Poniżej 7 zawodników na boisku mecz kończy się walkowerem 0:3.

### 6.6 Zmiany w trakcie meczu

- Silnik zapisuje pełny stan po każdej fazie, razem ze stanem losowości.
- Korekta gracza działa od początku następnej fazy. Wcześniejszy przebieg się nie zmienia.
- Ten sam seed i te same decyzje w tych samych fazach dają identyczny mecz.
- Interfejs nie zdradza przyszłości: wynik obliczony na zapas nie trafia do widoku.

### 6.7 Oś czasu dla 3D

- Silnik zwraca zdarzenia. Osobny moduł zamienia je na pozycje 22 zawodników i piłki, 4 klatki na sekundę czasu odtwarzania.
- Pozycje wynikają z formacji, strefy piłki i zdarzenia. Mają własny strumień losowości.
- Pełny mecz trwa niecałe 9 minut przy x1. Tryb ważnych akcji, włączony domyślnie, skraca go do około 105 sekund.
- Mecze innych klubów nie tworzą pozycji.

### 6.7.1 Decyzje na boisku

W kluczowych sytuacjach gra oddaje graczowi głos: najwyżej 3 razy w ataku i 2 razy w obronie na mecz. Zasady są w `src/sim/match/akcje.ts`, liczby w `src/config/akcje.ts`.

- Silnik zagląda do następnej fazy na kopii stanu. Gdy ma w niej paść ważny strzał z gry (kontra, końcówka przy bliskim wyniku albo część zwykłych), faza czeka na wybór.
- Atak: strzał (dołem, górą, podkręcony), podanie do kolegi, drybling, dośrodkowanie. Udane zagranie oddaje następną decyzję, razem najwyżej trzy.
- Obrona: wślizg, krycie, wyjście bramkarza. Jedna decyzja na sytuację.
- O szansie decyduje miejsce zawodników, kąt, moc i cechy. Dobry strzelec ma mniejszy rozrzut, obrońca na torze blokuje, spóźniony wślizg to faul.
- Punktem wyjścia jest szansa gola z silnika, więc taktyka i siła drużyny nadal są najważniejsze.
- Bez wyboru albo po „Zostaw zawodnikom” na pierwszym pytaniu mecz jest identyczny jak bez tej funkcji. Oddaną akcję widz i tak ogląda do końca, z tego samego kadru.

### 6.8 Raport po meczu

Każdy mecz zapisuje wkład czynników w powodzenie faz: siła formacji, taktyka, zmęczenie, osłabienie, skuteczność, bramkarz.
Raport pokazuje 2-3 największe odchylenia od oczekiwań. Przykład: „Po 70. minucie pomoc miała średnio 48 kondycji, rywal oddał wtedy 6 z 11 strzałów”.
Jeśli zdecydował głównie los, raport mówi to wprost.

## 7. Ligi i sezon

### 7.1 Osiem lig

Każda liga ma jedną grupę, 10 klubów i 18 kolejek. Razem 80 zmyślonych klubów i 40 meczów w kolejce. Wszystkie ligi są symulowane równolegle. Kluby są stałe, mają historię i przechodzą między ligami.

| Poziom | Liga | Średnia siła | Widzów | Przychód klubu na sezon |
|---|---|---|---|---|
| 8 | B-klasa | 40 | 120 | 16 tys. zł |
| 7 | A-klasa | 46 | 200 | 30 tys. zł |
| 6 | Okręgówka | 52 | 350 | 60 tys. zł |
| 5 | IV liga | 58 | 600 | 150 tys. zł |
| 4 | III liga | 64 | 1 000 | 400 tys. zł |
| 3 | II liga | 70 | 2 000 | 1,2 mln zł |
| 2 | I liga | 76 | 4 000 | 4 mln zł |
| 1 | Ekstraklasa | 82 | 8 000 | 15 mln zł |

To założenia do gry, a nie dane historyczne. Kluby w lidze różnią się siłą o około ±4 punkty.

### 7.2 Kalendarz i tabela

| Element | Reguła |
|---|---|
| Terminarz | Każdy z każdym, mecz i rewanż: 18 kolejek, 90 meczów w lidze |
| Lato | 3 tygodnie: transfery, trening, remonty |
| Jesień | 9 kolejek, sierpień-październik |
| Zima | 5 tygodni przerwy: transfery, trening, remonty |
| Wiosna | 9 kolejek, kwiecień-czerwiec |
| Punkty | 3 / 1 / 0 |
| Kolejność w tabeli | punkty, mecze bezpośrednie, różnica goli, gole strzelone, losowanie z seedem |
| Tydzień gry | Jedna kolejka to jeden tydzień |

### 7.3 Awanse i spadki

- Z każdej ligi awansują 2 najlepsze kluby, a spadają 2 ostatnie. Każda liga zawsze ma 10 klubów.
- Z Ekstraklasy nie ma awansu. Mistrzostwo to główny cel gry.
- Z B-klasy nie ma dokąd spaść. Ostatnie miejsce oznacza utratę sponsora i reputacji, a dwa razy z rzędu: rozwiązanie klubu.
- Spadek obniża przychody i morale, najlepsi mogą chcieć odejść. Klauzule spadkowe obniżają pensje, więc spadek nie oznacza automatycznie bankructwa.
- Beniaminek utrzymuje się w 35-65% przypadków.
- Tabela pokazuje strefy awansu i spadku kolorem, znakiem i podpisem. Gracz może przeglądać wszystkie 8 lig.

### 7.4 Zarząd

Zarząd stawia cel na sezon. Dwa wyraźnie niespełnione cele z rzędu to zwolnienie. Gracz wybiera wtedy jeden z 3 słabszych klubów.

**Koniec sezonu:** awanse i spadki, ocena zarządu, nagrody, starzenie, odejścia, juniorzy, nowy terminarz, streszczenie statystyk.

## 8. Rozwój zawodników

**Trening tygodnia, jeden do wyboru:**

| Trening | Efekt | Koszt kondycji |
|---|---|---|
| Kondycja | wytrzymałość, szybkość | wysoki |
| Technika | technika, podania | średni |
| Atak | strzał | średni |
| Obrona | obrona, bramkarstwo | średni |
| Taktyka | premia do zgrania formacji w następnym meczu | niski |
| Luz | morale, szybsza regeneracja | brak |

- Wzrost zależy od wieku, różnicy do potencjału i minut na boisku.
- Do 23 lat rozwój szybki, 24-29 powolny, od 31 spadek zaczyna się od szybkości.
- Frekwencja na treningu zależy od zawodu i morale. Kto pracuje na zmiany, czasem nie przyjdzie.
- Zmiany są ułamkowe, ale interfejs pokazuje strzałkę trendu, żeby efekt był widoczny.
- Po każdym sezonie odchodzi 1-3 zawodników i przychodzi 2-4 juniorów.
- Kadra nie może spaść poniżej 14. W razie potrzeby zgłasza się ktoś z wioski.

**Morale** rośnie po wygranych, grze w składzie i wypłacie premii. Spada po seriach porażek, siedzeniu na ławce i złamanych obietnicach.

## 9. Finanse

**Poziomy 8-6:** zawodnicy są amatorami i mają tylko premię za wygraną.
**Poziomy 5-1:** dochodzą pensje i kontrakty na 1-3 sezony.
Przeciętny klub kończy sezon z wynikiem od 0 do +15% przychodu na poziomach 7-1. W B-klasie obowiązują liczby poniżej, stawki pozostałych lig są w `config/`.

| Pozycja | Kwota startowa |
|---|---|
| Saldo początkowe | 3000 zł |
| Bilet | 5 zł |
| Zysk z kiełbasek na widza | 1 zł |
| Sponsor | 6000 zł na sezon, w ratach |
| Dotacja gminy | 4000 zł na sezon |
| Sędziowie, mecz u siebie | 250 zł |
| Wyjazd | 200 zł |
| Utrzymanie boiska | 300 zł miesięcznie |
| Premia za wygraną | 30 zł na zawodnika, 14 osób |
| Sprzęt i leczenie | 1000 zł na sezon |

**B-klasa, wynik całego sezonu bez transferów, zdarzeń i rozbudowy:**

| Scenariusz | Widzów na mecz | Wygrane | Przychód | Koszt | Wynik |
|---|---|---|---|---|---|
| Słaby | 80 | 3 | 14 320 zł | 9 910 zł | +4 410 zł |
| Średni | 120 | 7 | 16 480 zł | 11 590 zł | +4 890 zł |
| Dobry | 200 | 12 | 20 800 zł | 13 690 zł | +7 110 zł |

Samo trwanie nie prowadzi do bankructwa. Prowadzą do niego inwestycje ponad stan, transfery i skutki zdarzeń.

- **Frekwencja** zależy od miejsca w tabeli, reputacji, pogody, rywala, ceny biletu i stadionu.
- **Cena biletu:** 3-10 zł w B-klasie, wyżej proporcjonalnie do stawki ligi. Za drogo oznacza puste ławki.
- **Bankructwo:** saldo poniżej progu przez 4 kolejne tygodnie. Próg to -3000 zł w B-klasie i skaluje się z przychodami ligi. Ostrzeżenie pojawia się w każdym z nich.
- **Ratunek:** raz w grze pożyczka od prezesa, 3000 zł w B-klasie i proporcjonalnie więcej wyżej, spłacana w następnym sezonie.
- Każda zmiana salda tworzy transakcję. Suma transakcji zawsze równa się saldu.

## 10. Transfery i inne kluby

- Okna: przed sezonem i zimą. Wolnych zawodników można brać zawsze.
- Na liście jest 15-25 zawodników. Cechy obcych są widoczne jako przedziały, które zwężają się po meczu przeciwko nim.
- Kwota zależy od siły, wieku, kontraktu i ligi. W B-klasie typowo 200-3000 zł. Do tego premia lub pensja i obietnica, np. gra w pierwszym składzie.
- Klub i zawodnik odpowiadają osobno, z powodem odmowy.
- Inne kluby kupują, gdy brakuje im pozycji. Nie schodzą poniżej 16 zawodników, 2 bramkarzy i zera na koncie.
- Kluby z wyższych lig mogą podkupić zawodników gracza, ale nigdy bez jego zgody.
- AI wybiera skład według siły, kondycji i kar, a taktykę według swojego stylu i różnicy siły. Nie zna ustawień gracza.
- AI reaguje w meczu: gdy przegrywa po 60. minucie, gra odważniej.

## 11. Stadion

| Rozbudowa | Koszt | Wymagana od | Budowa | Efekt |
|---|---|---|---|---|
| Start | - | B-klasa | - | Murawa z łatami, lina wokół boiska |
| Ławki | 1 500 zł | A-klasa | 1 tydzień | frekwencja |
| Trybuna | 8 000 zł | Okręgówka | 6 tygodni | frekwencja, przewaga gospodarza +1 |
| Szatnia | 15 000 zł | IV liga | 4 tygodnie | szybsza regeneracja, łatwiejsze transfery |
| Oświetlenie | 40 000 zł | III liga | 8 tygodni | mecze wieczorne, frekwencja |
| Krzesełka i druga trybuna | 150 000 zł | II liga | 8 tygodni | frekwencja |
| Zadaszenie | 600 000 zł | I liga | 10 tygodni | pogoda mniej szkodzi frekwencji |
| Cztery trybuny | 2,5 mln zł | Ekstraklasa | 12 tygodni | frekwencja, przewaga gospodarza +1 |

- Kolejność jest stała. Dokładne premie są w `config/`.
- Brak wymaganej rozbudowy nie blokuje awansu. Klub gra u siebie na wynajętym stadionie: płaci czynsz i traci przewagę gospodarza.
- W trakcie budowy widać rusztowanie, stos cegieł i betoniarkę.
- Stadion w meczu 3D zawsze odpowiada faktycznemu poziomowi obiektu, na którym odbywa się mecz.

## 12. Zdarzenia

Najwyżej jedno na tydzień, średnio co drugi tydzień. Każde ma 2-3 wybory, a przed decyzją widać prawdopodobny skutek.
To samo zdarzenie nie wraca przez co najmniej 10 tygodni.

1. Napastnik ma w dniu meczu wesele.
2. Bramkarz dostał nocną zmianę w tartaku.
3. Krowy weszły na boisko.
4. Sponsor chce logo na całych plecach koszulek.
5. Sędzia nie dojechał, zastępstwo proponuje miejscowy leśniczy.
6. Zawodnik prosi o miejsce w składzie dla brata.
7. Kosiarka padła w piątek.
8. Rywal proponuje przełożenie meczu.
9. Kibice chcą orkiestry strażackiej na trybunie.
10. Dwóch zawodników pokłóciło się o pożyczoną wiertarkę.
11. Lokalna gazeta prosi o wywiad.
12. Ulewa zalała murawę.
13. Kapitan dostał ofertę pracy za granicą.
14. Ktoś ukradł siatki z bramek.
15. Szkoła prosi o wspólny trening z dziećmi.

Te 15 zdarzeń występuje na niskich poziomach. Dla poziomów 5-1 jest co najmniej 10 osobnych, np. telewizja, premie, presja mediów.

Zdarzenia są danymi: warunki, waga, wybory, skutki. Dodanie nowego nie wymaga zmiany kodu.

## 13. Interfejs, 3D, dźwięk, zapis

### 13.1 Ekrany

| Ekran | Zawartość |
|---|---|
| Menu | Nowa gra, wczytaj, ustawienia, import i eksport |
| Nowa gra | Nazwa klubu, miejscowość, barwy, opcjonalny seed |
| Klub | Następny mecz, wiadomości, saldo, najważniejsze braki, prośby o wolne, konferencja przed ważnym meczem, wybór dojazdu na wyjazd, przycisk „Dalej” |
| Kadra | Sortowana tabela, filtry, karta zawodnika |
| Taktyka | Boisko z przeciąganiem, suwaki, ławka, automatyczny wybór, rady asystenta |
| Sztab i kibice | Szatnia w 3D, sztab, dziennik asystenta, sprzęty, wyprawy skauta, nastroje |
| Mecz | Widok 3D lub tekst, wynik, statystyki, pauza, zmiany |
| Raport | Statystyki, oceny, przyczyny wyniku, mapa strzałów, przebieg przewagi i analiza po porażce |
| Liga | Tabela, terminarz, wyniki, strzelcy każdej z 8 lig |
| Historia | Sezony klubu, kariera trenera, mistrzowie |
| Ekrany przełomowe | Po awansie, mistrzostwie i pucharze scena z przyczepą jadącą przez wieś. Awans, spadek, mistrzostwo, zwolnienie, bankructwo, rozwiązanie klubu |
| Trening | Wybór tygodnia, trendy |
| Transfery | Lista, oferta, stół negocjacji, historia |
| Juniorzy | Juniorzy i drużyna rezerw z tabelą |
| Finanse | Saldo, transakcje, prognoza do końca sezonu |
| Stadion | Widok 3D, rozbudowa, postęp prac |
| Turniej w hali | Wybór piątki i stylu, mecz 3D albo z góry, grupy i drabinka. Dostępny tylko w jednym zimowym tygodniu |
| Ustawienia | Głośność, grafika, tempo meczu, rozmiar tekstu |

**Zasady:** „Dalej” prowadzi do następnej wymaganej decyzji. Zablokowany przycisk mówi dlaczego. Nieodwracalne decyzje wymagają potwierdzenia. Całość da się obsłużyć klawiaturą, a kolor nigdy nie jest jedynym nośnikiem informacji. Przy podobnych barwach drużyn gość dostaje strój zapasowy. Minimalna szerokość okna: 1280 px.

### 13.2 Mecz w 3D

- Modele z brył generowanych w kodzie: zawodnik ma głowę, tułów, ręce i nogi jako osobne części.
- `InstancedMesh` dla części ciała, kibiców, drzew i płotu. Bez osobnego materiału na zawodnika.
- Animacje w kodzie: postój, bieg, podanie, strzał, wolej, główka, wybicie, przyjęcie nogą i klatką, zwód, wyrzut z autu, wślizg, interwencja, radość, upadek.
- Kopiący najpierw obraca się z piłką w stronę celu. Podanie tyłem jest błędem i pilnuje tego test.
- Kolizje: zawodnicy i sędzia nie przenikają się, a rywale po zderzeniu się chwieją. Faulowany przechodzi w ragdoll i sam wstaje.
- Kamery: telewizyjna z boku i taktyczna z góry. Powtórka gola z bliska.
- Prędkość x1, x2, x4, pauza i tryb ważnych akcji.
- Otoczenie: remiza, kościół w tle, pola, maluchy na parkingu. Pora roku i pogoda zmieniają wygląd.
- Gdy WebGL nie działa, gra przechodzi na mecz tekstowy.

| Cel wydajności | Wartość |
|---|---|
| Płynność meczu 3D | 60 FPS w 1080p na zintegrowanej grafice |
| Wywołania rysowania | poniżej 100 |
| Cała kolejka, 40 meczów | poniżej 1 s w workerze |
| 10 000 meczów w skrypcie | poniżej 60 s |
| Start gry | poniżej 3 s |
| Plik zapisu po 10 sezonach | poniżej 10 MB |

Wyniki trzeba zmierzyć i podać razem ze sprzętem. Jeśli pomiar jest niemożliwy, napisz to wprost.

### 13.3 Dźwięk

Gwizdek, kopnięcie, siatka, tłum zależny od frekwencji i przebiegu, kliknięcia, krótki motyw w menu.
Pliki własne albo na licencji pozwalającej na użycie komercyjne. Źródła spisane w `CREDITS.md`.
Dźwięk startuje po pierwszym kliknięciu gracza, bo tego wymagają przeglądarki.

### 13.4 Zapis

- Trzy miejsca zapisu i osobny autozapis po każdej kolejce oraz przed meczem.
- Zapis zawiera numer wersji. Każda zmiana formatu ma migrację i test na starym pliku.
- Nowy zapis nie nadpisuje poprzedniego, dopóki nie przejdzie walidacji.
- Uszkodzony plik daje czytelny komunikat i propozycję poprzedniego autozapisu.
- Eksport i import do pliku JSON chroni przed wyczyszczeniem przeglądarki.
- Osie czasu nie są zapisywane. Mecz odtwarza się z seeda i decyzji tylko w tej samej wersji silnika.
- Zamknięcie gry w trakcie meczu wraca do autozapisu sprzed meczu.

---

## 14. Etapy

Etap jest skończony, gdy spełnia swoje kryterium i ogólną definicję z rozdziału 15.

### A. Silnik meczu w konsoli

- [x] **1. Szkielet.** Vite, TypeScript, React, Vitest, lint z granicami modułów, CI, losowość z seedem i strumieniami.
  **Gotowe, gdy:** ten sam seed daje te same liczby, a import Reacta w `sim/` psuje lint.
- [x] **2. Dane i generator.** Typy z rozdziału 5, imiona, nazwy, 8 lig i 80 klubów, plik balansu.
  **Gotowe, gdy:** skrypt wypisuje ligi, każda kadra ma 18-22 osoby i co najmniej 2 bramkarzy.
- [x] **3. Prosty mecz.** Fazy, kroki, strzały, gole, zdarzenia, statystyki.
  **Gotowe, gdy:** konsola pokazuje przebieg, a suma goli ze zdarzeń równa się wynikowi.
- [x] **4. Taktyka i zmęczenie.** Formacje, suwaki, kondycja, gra na obcej pozycji.
  **Gotowe, gdy:** każde ustawienie mierzalnie poprawia jedną statystykę i pogarsza inną.
- [x] **5. Przerwania gry.** Faule, kartki, kontuzje, karne, rożne, wolne, zmiany, stan po fazie, wznowienie.
  **Gotowe, gdy:** testy obejmują osłabienie, brak zmian, kontuzję bramkarza i walkower, a wznowiony mecz bez zmian ma ten sam wynik.
- [x] **6. Balans.** Skrypt na 10 000 meczów z raportem, strojenie.
  **Gotowe, gdy:** pada 3-4,5 gola na mecz w B-klasie i 2,3-3,2 w Ekstraklasie, przewaga 10 punktów daje 65-80% wygranych, a żadne z ustawień nie wygrywa ponad 55% meczów przeciwko wszystkim innym przy równych kadrach.

### B. Pierwsza grywalna wersja

- [x] **7. Kadra i taktyka.** Szkielet interfejsu, nowa gra, ekrany kadry i taktyki, automatyczny skład.
  **Gotowe, gdy:** nie da się zatwierdzić składu z zawodnikiem kontuzjowanym, zawieszonym lub wystawionym dwa razy.
- [x] **8. Mecz tekstowy.** Relacja, prędkość, pauza, zmiany, korekta taktyki, raport.
  **Gotowe, gdy:** korekta zmienia tylko dalszą część meczu, a raport podaje przyczyny z danych.
- [x] **9. Ligi.** Osiem równoległych lig, terminarz, tabela, kolejki, AI składu, worker, kary między meczami, przerwa zimowa.
  **Gotowe, gdy:** da się rozegrać 18 kolejek, a każda para gra raz u siebie i raz na wyjeździe.
- [x] **10. Zapis.** Miejsca zapisu, autozapis, walidacja, migracje, eksport i import.
  **Gotowe, gdy:** po odświeżeniu strony stan jest identyczny, a uszkodzony plik nie zawiesza gry.

> **Bramka 1.** Automat rozgrywa pełne sezony, a test w przeglądarce robi zrzuty ekranów do obejrzenia.

### C. Mecz w voxelach

- [x] **11. Boisko.** Scena, murawa, linie, bramki, otoczenie, dwie kamery, licznik wydajności.
  **Gotowe, gdy:** scena osiąga cele z rozdziału 13.2, a wejście i wyjście z meczu 20 razy nie zwiększa zużycia pamięci.
- [x] **12. Zawodnicy i piłka.** Oś pozycji, 22 postacie, bieg, stroje zapasowe.
  **Gotowe, gdy:** nikt się nie teleportuje, a formację da się rozpoznać z góry.
- [x] **13. Akcje.** Animacje, tor piłki, stałe fragmenty, kartki, zmiany.
  **Gotowe, gdy:** z samego obrazu widać, skąd padł gol.
- [x] **14. Transmisja.** Prędkości, ważne akcje, powtórki, komentarz, pauza ze zmianami, wersja tekstowa bez WebGL.
  **Gotowe, gdy:** w 100 automatycznych meczach wynik na ekranie zgadza się z silnikiem.

> **Bramka 2.** Automat ogląda mecze w przeglądarce, zrzuty ekranu są sprawdzone. Test z człowiekiem trafia na listę „do sprawdzenia ręcznie”.

### D. Prowadzenie klubu

- [x] **15. Trening i ludzie.** Treningi, rozwój, morale, forma, frekwencja na treningach.
  **Gotowe, gdy:** po 6 tygodniach jednego treningu trend jest widoczny, a po 5 sezonach średnia siła ligi zmienia się o mniej niż 5 punktów.
- [x] **16. Finanse.** Transakcje, frekwencja, cena biletu, prognoza, bankructwo, pożyczka, pensje od IV ligi.
  **Gotowe, gdy:** suma transakcji równa się saldu, a skrypt 1000 sezonów mieści się blisko tabeli z rozdziału 9.
- [x] **17. Transfery.** Lista, przedziały cech, oferty, kontrakty, obietnice, okna, AI klubów.
  **Gotowe, gdy:** po 10 sezonach symulacji każdy klub ma poprawną kadrę i nieujemne saldo.
- [x] **18. Stadion.** Siedem rozbudów, wynajem, prace w toku, efekty, widok 3D.
  **Gotowe, gdy:** każdy poziom widać w meczu, a jego efekt w liczbach.

### E. Domknięcie

- [x] **19. Zdarzenia i kolejne sezony.** Co najmniej 25 zdarzeń, awanse, spadki, zarząd, mistrzostwo, koniec sezonu, juniorzy, odejścia, historia klubu.
  **Gotowe, gdy:** automat rozgrywa 20 sezonów bez błędu, 100 sezonów bez gracza spełnia rozdział 15, a każdy ekran przełomowy ma test.
- [x] **20. Szlif i wydanie.** Samouczek, dźwięk, ustawienia, dostępność, balans całości, wersja statyczna gotowa do publikacji (bez publikowania).
  **Gotowe, gdy:** test w przeglądarce kończy pierwszą kolejkę, idąc tylko za samouczkiem, i nie ma otwartych błędów blokujących grę. Test z 3 osobami: do sprawdzenia ręcznie.

> **Bramka 3.** Wydanie po teście z rozdziału 15.

**Zależności:** 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10. Po etapie 10 bloki C i D mogą zamienić się kolejnością. Etap 18 wymaga 11 i 16, a etap 19 wymaga 15-17.

## 15. Jakość

**Definicja ukończenia każdego etapu:**

- kryterium etapu spełnione i pokazane,
- testy, lint i kontrola typów przechodzą,
- liczby balansu są w `config/`, teksty w `content/`,
- stary zapis się wczytuje, od etapu 10,
- brak błędów w konsoli przeglądarki.

| Rodzaj testu | Co sprawdza |
|---|---|
| Jednostkowe | Tabela, terminarz, transakcje, kary, kwoty |
| Niezmienniki | 11 zawodników, brak duplikatów, saldo równe transakcjom |
| Powtarzalność | Ten sam seed i decyzje dają ten sam wynik |
| Statystyczne | Balans meczu i ekonomii w ustalonych widełkach |
| Migracje | Zapisy z każdej wcześniejszej wersji |
| Przeglądarkowe | Nowa gra, mecz, zapis, wczytanie |
| Długie | Automat rozgrywa 20 sezonów |
| Świat | 100 sezonów bez gracza: 10 klubów w lidze, żaden dwa razy, poprawne kadry, nieujemne salda |
| Stabilność | Średnia siła ligi po 100 sezonach różni się o mniej niż 5 punktów, kolejność poziomów bez zmian |
| Beniaminek | Utrzymuje się w 35-65% przypadków |
| Kariera | Automat rozsądny dochodzi do Ekstraklasy w 10-20 sezonów w co najmniej 25 z 50 prób, losowy w mniej niż 5% |
| Przełomy | Zwolnienie, spadek, awans, mistrzostwo, bankructwo, rozwiązanie: testy i ekrany |

**Test przed wydaniem:** pełny sezon ręcznie w Chrome, Firefox i Safari, świeża gra bez zapisu, import starego zapisu, gra bez WebGL, okno 1280 px.

## 16. Ryzyka

| Ryzyko | Sygnał | Reakcja |
|---|---|---|
| Mecz wygląda losowo | Gracz nie rozumie porażek | Najpierw raport, potem silnik |
| Jedna najlepsza taktyka | Jedno ustawienie powyżej 55% | Zwiększyć jego koszt, powtórzyć etap 6 |
| 3D pochłania projekt | Etap 13 trwa dłużej niż cały blok A | Uciąć animacje do biegu, strzału i interwencji |
| 3D nie zgadza się z wynikiem | Gol bez piłki w siatce | Naprawiać oś pozycji, nigdy wynik |
| Ekonomia się rozjeżdża | Skrypt sezonów poza widełkami | Stroić jedną liczbę naraz |
| Zakres puchnie | Pomysły spoza tabeli | Lista „po 1.0” |
| Zepsute zapisy | Zmiana typu bez migracji | Test migracji blokuje połączenie zmian |
| Claude Code gubi kontekst | Powielone moduły, sprzeczne reguły | Aktualne `PLAN.md` i `PROGRESS.md` |

**Cięcia, gdy brakuje czasu, w tej kolejności:** powtórki goli → pogoda → oświetlenie → obietnice transferowe → przedziały cech → 15 zdarzeń do 8.
**Nie wolno ciąć:** balansu, raportu po meczu, zapisu.

## 17. Decyzje

| Decyzja | Stan |
|---|---|
| Osobna gra, nie część Samowolki | przyjęte |
| Start w sezonie 1998/99 | przyjęte |
| Osiem lig symulowanych równolegle, 80 stałych klubów | przyjęte, zastępuje „awans tworzy nowych rywali” |
| Awans i spadek po 2 kluby | przyjęte, zastępuje „bez spadku” |
| Pensje od IV ligi, niżej tylko premie | przyjęte |
| Sezon ma 26 tygodni gry: 3 lata, 9 jesieni, 5 zimy, 9 wiosny. Koszty miesięczne są rozłożone na te tygodnie | przyjęte |
| Domyślnie widać tylko ważne akcje. Pełny mecz trwa niecałe 9 minut zamiast planowanych 6, bo przy szybszym tempie bieg wyglądał nienaturalnie | przyjęte w etapie 14 |
| Wynajęty stadion wygląda w 3D jak obiekt z poziomu wymaganego przez ligę, bo tam naprawdę odbywa się mecz | przyjęte w etapie 18 |
| Mecze wieczorne są co trzecią kolejkę, gdy klub ma oświetlenie | przyjęte w etapie 18 |
| Liczba kibiców w 3D jest skalowana do pojemności trybun, dokładna frekwencja jest w raporcie | przyjęte w etapie 11 |
| Klub prowadzony przez komputer nie bankrutuje na stałe: ratuje go właściciel, a rozwiązany klub B-klasy zakłada się na nowo pod tą samą nazwą. Dzięki temu zawsze jest 80 stałych klubów | przyjęte w etapie 17 |
| Dźwięki powstają w kodzie, bez plików, więc nie ma obcych licencji | przyjęte w etapie 20 |
| Kolizje i ragdoll są tylko w widoku 3D. Silnik o nich nie wie, więc nie zmieniają wyniku, zapisów ani balansu. Przewraca się tylko faulowany, żeby upadek zawsze oznaczał gwizdek | przyjęte po wersji 1.0 |
| Rozmowa w przerwie ma trzy tony. Reakcja zależy od wyniku, morale i charakteru, bez losowania. Kluby komputera nie rozmawiają | przyjęte po wersji 1.0 |
| Okrzyki: trzy na mecz, 10 minut działania, 15 minut odstępu. Każdy jest najlepszy w innej sytuacji, a używane bez zastanowienia nie dają przewagi | przyjęte po wersji 1.0 |
| Charakter wynika z numeru zawodnika, więc stare zapisy dostają go bez losowania. Rolę kapitana pełni lider w kadrze, bez osobnego wyboru opaski | przyjęte po wersji 1.0 |
| Relacje ma tylko klub gracza. Jedna rozmowa w cztery oczy na tydzień | przyjęte po wersji 1.0 |
| Rywal derbowy zostaje, dopóki gra w tej samej lidze. Potem wraca najczęstszy znajomy albo nowy klub | przyjęte po wersji 1.0 |
| Puchar gminny: 16 klubów z czterech sąsiednich lig, cztery rundy zimą, bez dogrywki. Gole i żółte kartki nie liczą się do ligi, a czerwone i kontuzje tak | przyjęte po wersji 1.0 |
| Nowi juniorzy trafiają do akademii, a nie od razu do kadry. W wieku 20 lat odchodzą, jeśli nie dostali szansy | przyjęte po wersji 1.0, zastępuje „juniorzy latem w kadrze” |
| Jeden punkt nauki trenera na sezon, osiem umiejętności, bez cofania | przyjęte po wersji 1.0 |
| Trzy poziomy trudności wybierane na starcie. Zmieniają kasę, sponsora, zaufanie zarządu i siłę rywali, ale tylko w meczach z graczem. Świat z tego samego seeda jest ten sam, a stare zapisy dostają poziom zwykły | przyjęte po wersji 1.0 |
| Pensja trenera to 2,5% przychodu przeciętnego klubu ligi i płaci ją klub. Prywatne pieniądze przechodzą z trenerem do nowego klubu, można je też wpłacić do kasy klubu | przyjęte po wersji 1.0 |
| Charakter trenera rywala wynika z numeru klubu i trzyletniej kadencji. Działa tylko w meczach z graczem. Poznaje się go z podglądu, od skauta albo po pierwszym meczu | przyjęte po wersji 1.0 |
| Żądania zarządu i sponsorów używają panelu zdarzeń. Naraz może trwać jedna obietnica | przyjęte po wersji 1.0 |
| Zaufanie zarządu decyduje, ile nieudanych sezonów wystarczy do zwolnienia. Zastępuje stałą liczbę dwóch | przyjęte po wersji 1.0 |
| Sztab: cztery role, najwyżej dwie osoby. Kluby komputera sztabu nie mają | przyjęte po wersji 1.0 |
| Stałe fragmenty: trzy warianty rożnego i dwa wolnego. Bez treningu wyćwiczenie spada | przyjęte po wersji 1.0 |
| Kibice protestują tylko wtedy, gdy klub sam pozbywa się ulubieńca | przyjęte po wersji 1.0 |
| Pytanie z gazety można pominąć. Przepada z następnym meczem | przyjęte po wersji 1.0 |
| Kronika liczy dokonania z całej kariery gracza, także w poprzednich klubach. Osiągnięcia nic nie dają w grze | przyjęte po wersji 1.0 |
| Nawiązania do kultowych scen, afer i popkultury to aluzje bez prawdziwych nazwisk, klubów i marek. Wydarzenia przypięte do lat wypadają w swoim sezonie, najwyżej raz w karierze | przyjęte po wersji 1.0 |
| Łapówka pomaga w jednym meczu, ale zostawia ślad. Śledztwo może odjąć punkty w tabeli. Ślady idą za trenerem do nowego klubu | przyjęte po wersji 1.0 |
| Puchary zagraniczne grają tylko trzy najlepsze kluby Ekstraklasy, w środku tygodnia przed ligą. Cztery mecze w grupie i trzy rundy pucharowe. Rywale powstają na jeden sezon i nie wchodzą do 80 stałych klubów, a pucharów klubów komputera się nie symuluje | przyjęte po wersji 1.0 |
| Finał za granicą jest na neutralnym boisku. Czerwone kartki i kontuzje z pucharu liczą się też w lidze | przyjęte po wersji 1.0 |
| Kluczowe chwile: zwykle dwie lub trzy na mecz. Pierwsza odpowiedź jest ostrożna i obowiązuje, gdy gracz nie ogląda meczu. Skutki i ryzyko widać przed wyborem | przyjęte po wersji 1.0 |
| Bramkarz pod bramką rywala i karny dla młodego pojawiają się tylko wtedy, gdy mecz sam do nich doprowadzi | przyjęte po wersji 1.0 |
| Renoma trenera jest osobna od reputacji klubu. Oferty pracy przychodzą latem i na początku zimy i są ważne jeden tydzień. Dawny klub gra dalej i ma żal po odejściu z własnej woli | przyjęte po wersji 1.0 |
| Odwet dotyczy tylko meczów z graczem i ma górną granicę. Klub zapomina po wygranej, z czasem i przez lato | przyjęte po wersji 1.0 |
| Wypożyczenie z klubu trwa do końca sezonu, a do klubu pół sezonu. Klub dla wypożyczonego wybiera gra, bez negocjacji. Przy zmianie pracy wszyscy wracają do siebie | przyjęte po wersji 1.0 |
| Procent od następnej sprzedaży ma trzy progi: 0, 10 i 20. Latem część takich zawodników wyjeżdża za granicę i wtedy klub dostaje udział | przyjęte po wersji 1.0 |
| Reprezentacja ma trzy szczeble, żeby powołania były też w niższych ligach. Jej meczów się nie rozgrywa | przyjęte po wersji 1.0 |
| Wyzwania trwają jeden sezon, a potem gra toczy się jak zwykła kariera | przyjęte po wersji 1.0 |
| Zadania zawodników: sześć, po dwa na formację i najwyżej jedno na zawodnika. Zysk zależy od dwóch cech na tle drużyny, a cena jest stała, więc źle dobrane zadanie szkodzi | przyjęte po wersji 1.0 |
| Zadań nie używają drużyny komputera. Zadanie należy do zawodnika, a nie do miejsca, i kończy się z jego zejściem | przyjęte po wersji 1.0 |
| Rywale pamiętają pięć ostatnich ustawień gracza. Kara zaczyna się od trzeciego powtórzenia i ma górną granicę. Gwiazdę z ciągle tym samym zadaniem kryje jeden rywal. Drużyny komputera grają zadania tylko przeciw graczowi i tylko takie, jakie lubi ich trener. Zmienia to wcześniejszą decyzję o zadaniach | przyjęte po wersji 1.0 |
| Odprawa: jeden plan na mecz. Trafiony pomaga, chybiony szkodzi podobnie mocno. Podgląd daje trop, a skaut w sztabie podaje go dokładnie. Bez planu nic się nie zmienia | przyjęte po wersji 1.0 |
| Kapitana wybiera gracz, a gdy tego nie zrobi, szatnia. Autorytet rośnie z wiekiem i meczami w klubie. Odejście jednej z trzech najważniejszych osób obniża morale grupy | przyjęte po wersji 1.0 |
| Historie zawodników korzystają z panelu zdarzeń. Naraz trwa jedna, a kolejne rozdziały zależą od wcześniejszych wyborów | przyjęte po wersji 1.0 |
| Trening indywidualny: najwyżej dwie osoby naraz. Uczy nowej pozycji albo zadania, a kosztuje kondycję i część zwykłego rozwoju | przyjęte po wersji 1.0 |
| Wyprawa skauta: jedna naraz, trzy kierunki, szanse widać przed wysłaniem | przyjęte po wersji 1.0 |
| Sponsor: trzy umowy latem. Nierozstrzygnięty wybór kończy się zwykłą stałą umową. Różowe koszulki widać na ekranach i na boisku | przyjęte po wersji 1.0 |
| Wygląd to kantorek trenera: papier, boazeria, cerata, firanka i proporczyki, wszystko w CSS i SVG. Telegazeta zostaje, ale w drewnianym telewizorze. Dochodzą dwa kroje pisma na licencji OFL (nagłówki i odręczne notatki), bo dotychczasowe wyglądały zbyt urzędowo | zastąpione ciemnym pulpitem |
| Twarz na ekranie ma te same kolory co postać na boisku, a mina zależy od morale | przyjęte po wersji 1.0 |
| Sędzia i stan murawy liczą się tylko w meczach gracza, żeby nie zmieniać równowagi całego świata. Oba wynikają z seeda, więc widać je przed meczem | przyjęte po wersji 1.0 |
| Ostrość gry to czwarty suwak. Twarda gra opłaca się przy pobłażliwym sędzim, a przy drobiazgowym szkodzi. Drużyny komputera grają zwyczajnie | przyjęte po wersji 1.0 |
| Pierwszy śnieg pada czasem w ostatniej jesiennej kolejce, a ostatni w pierwszej wiosennej, bo w środku zimy liga nie gra. Lepszy stadion ma drenaż i odśnieżanie. Na śniegu gra się pomarańczową piłką | przyjęte po wersji 1.0 |
| Powracający rywal zawsze jest w lidze gracza albo ligę wyżej przez jeden sezon. Mecze z nim kończą obie rundy: gra zamienia całe kolejki, więc terminarz pozostaje poprawny | przyjęte po wersji 1.0 |
| Obóz: jeden na przerwę, latem i zimą. Darmowy wyjazd za remizę jest zawsze dostępny. Premia działa przez sześć kolejek | przyjęte po wersji 1.0 |
| Układ na telefon włącza się poniżej 1200 px. Cztery główne ekrany są w dolnym pasku, a reszta pod „Więcej”. Szerokie tabele przewijają się w bok. Telefon zaczyna od niskiej grafiki | przyjęte po wersji 1.0 |
| Gra jest publikowana na GitHub Pages z gałęzi `main`, automatycznie i dopiero po przejściu testów | przyjęte po wersji 1.0 |
| Karne i groźne wolne są wyborem, a nie zręcznością, więc sterowanie zawodnikami nadal jest poza zakresem. Bez odpowiedzi strzał liczy się jak dawniej | przyjęte po wersji 1.0 |
| Wygląd to ciemny pulpit w stylu nowoczesnych menedżerów piłkarskich: granat i fiolet, menu z boku, skrzynka z wiadomościami, gwiazdki i wykres cech. Zastępuje kantorek i telegazetę. Układ i grafika są własne, bez cudzych znaków i nazw | przyjęte po wersji 1.0 |
| Zakupy do szatni: jeden na cztery tygodnie, należą do klubu. Zdarzenia ze sprzętem zastępują zwykłe, zamiast się do nich dokładać, żeby nie było ich więcej niż dotąd | przyjęte po wersji 1.0 |
| Wieś ma pięć miejsc w stałej kolejności. Przegląd jest dwa razy w roku i zmienia najwyżej jedno miejsce. W dół idzie w dwóch krokach: najpierw miejsce niszczeje, a znika pół roku później. Na wynajętym stadionie wsi nie widać, bo stoi gdzie indziej | przyjęte po wersji 1.0 |
| Turniej w hali jest w jedynym zimowym tygodniu bez pucharu gminnego. Mecz liczy się od razu, a scena 3D tylko go odtwarza. Style ogrywają się w kółko, a styl rywala widać dopiero po jego pierwszym meczu. Juniorzy mogą grać i nie łapią urazów | przyjęte po wersji 1.0 |
| Niedograny turniej kończy kapitan. Bez zgłoszenia nic się nie dzieje | przyjęte po wersji 1.0 |
| Każdy klub ma wygenerowany herb, a twarze zawodników wszędzie są takie same jak na boisku. Oprawa meczu (zachód słońca, mgła, race, belka strzelca) niczego nie zmienia w wynikach | przyjęte po wersji 1.0 |
| Prezes jest zapisany tylko w klubie gracza. Wybory są co trzy sezony i nie blokują tygodnia: bez poparcia odbywają się same. Pomysły prezesa zastępują zwykłe zdarzenia, zamiast się do nich dokładać | przyjęte po wersji 1.0 |
| Rozmówcę przy stole poznaje się po zachowaniu. Stół jest dobrowolny, a jego wynik zmienia cenę klubu do końca sezonu. Kolejne próby nie losują od nowa po wczytaniu zapisu | przyjęte po wersji 1.0 |
| Rezerwy są wyłączone na start. Ich liga jest uproszczona do wyników i tabeli, bez osobnych kadr rywali | przyjęte po wersji 1.0 |
| Zwykła organizacja meczu nic nie kosztuje i nic nie zmienia, poza małym ryzykiem burdy w derbach. Panel jest zwinięty | przyjęte po wersji 1.0 |
| Rozmowy z sędzią i ławką mają własne losowanie, więc nieużyte nie zmieniają meczu. Druga uwaga odsyła trenera na trybuny: bez okrzyków i rozmowy w przerwie, z grzywną | przyjęte po wersji 1.0 |
| Analiza porażki działa tylko w następnym meczu. Trafność liczy się ze statystyk widocznych w raporcie, więc da się ją wyczytać, a nie zgadnąć | przyjęte po wersji 1.0 |
| Prośby o wolne przychodzą tylko od IV ligi w dół, czyli tam, gdzie zawodnicy mają drugą pracę, i nigdy razem ze zwykłym zdarzeniem. Nie blokują tygodnia: brak odpowiedzi to zgoda na grę i trochę gorszy humor | przyjęte po wersji 1.0 |
| Dojazd wybiera się raz i zostaje na następne wyjazdy. Dwa busy nic nie zmieniają względem dawnej gry. Prywatne auta są dostępne od IV ligi w dół i tylko w nich ktoś może zabłądzić. Puchary zagraniczne zostają przy samolocie | przyjęte po wersji 1.0 |
| Co mecz mniej więcej co trzeci zawodnik jest w lepszej albo gorszej dyspozycji. Asystent ją widzi, gracz nie, więc jego rady coś wnoszą. Każdy asystent ma jedną z pięciu słabości, którą gra ujawnia po ośmiu meczach | przyjęte po wersji 1.0 |
| Nowe ruchy z piłką są tylko obrazem. Silnik nadal liczy podanie, stratę albo strzał, a oś czasu wybiera, jak to wygląda | przyjęte po wersji 1.0 |
| Szatnia ma cztery standardy, po jednym na dwie ligi. Puchary na półce to te zdobyte przez obecny klub | przyjęte po wersji 1.0 |
| Ceremonia jest tłem ekranu przełomowego, więc nie trzeba na nią czekać. Nie ma jej w trybie tekstowym ani po wyzwaniach | przyjęte po wersji 1.0 |
| Decyzje na boisku pojawiają się tylko przed strzałem z gry, bo to jedyny moment, w którym jedna decyzja zmienia wynik. Liczba strzałów zależy od taktyki, więc taktyka decyduje też o liczbie szans | przyjęte po wersji 1.0 |
| Układ zawodników w kluczowej akcji ustawia silnik, a obraz go odtwarza. Dzięki temu gracz celuje w to samo, co jest liczone. Reszta zawodników zostaje z tyłu | przyjęte po wersji 1.0 |
| Po przeciągnięciu trzeba jeszcze nacisnąć przycisk. Kopnięcie od razu po puszczeniu palca byłoby szybsze, ale na telefonie łatwo o pomyłkę | przyjęte po wersji 1.0 |
| Gra pokazuje rozrzut strzału, ale nie podaje procentów, żeby celowanie nie zmieniło się w porównywanie liczb | przyjęte po wersji 1.0 |
| Konferencja prasowa ma dwa pytania i odbywa się przed ważnym meczem: derby, puchar, stary znajomy na ławce, szczyt lub dół tabeli, początek sezonu. Prasa robi przerwy, więc wychodzi około pięciu na sezon | przyjęte po wersji 1.0 |
| Konferencję można pominąć bez kary. Nie zatrzymuje tygodnia | przyjęte po wersji 1.0 |
| Po meczu gazeta cytuje tylko najgłośniejszą odpowiedź, żeby jeden mecz nie dawał dwóch kar | przyjęte po wersji 1.0 |
| Zaczepka zmienia siłę rywala tylko w tym meczu, zależnie od charakteru trenera. Hazardzista się gubi, Kosiarz się wścieka. Dzięki temu opłaca się znać rywala | przyjęte po wersji 1.0 |
| Ekran „Klub” zaczyna się od meczu, a skrzynka jest pod nim. Gdy coś czeka na decyzję, nad meczem jest przycisk, który do tego prowadzi | przyjęte po wersji 1.0 |
| Panele i przygotowanie do meczu dają się zwijać. Na dużym ekranie są na początku rozwinięte, na małym zwinięte, a wybór gracza zapisuje przeglądarka, nie zapis gry | przyjęte po wersji 1.0 |
| Skutki decyzji to znaczki z rysunkiem i kolorem. Znak liczby zostaje, żeby kolor nigdy nie był jedyną wskazówką | przyjęte po wersji 1.0 |
| Atakujący bez piłki trzymają się linii spalonego, a podanie rusza dopiero, gdy odbiorca jest przed nią. Z autu i z rożnego spalonego nie ma. To samo dotyczy kolegów w decyzjach na boisku | przyjęte po wersji 1.0 |
| Spalony to jeden z opisów straty w ataku, losowany osobno. Nie zmienia posiadania, strzałów ani wyniku, więc balans zostaje. Od liczby spalonych zależy taktyka: linia obrony rywala oraz tempo i nastawienie atakujących | przyjęte po wersji 1.0 |
| Liczba spalonych w raporcie jest polem nieobowiązkowym. Starsze zapisy działają bez migracji, a stare raporty nie pokazują tego wiersza | przyjęte po wersji 1.0 |
| Linia obrony to piąty suwak taktyki: głęboka, zwykła, wysoka. Wysoka łapie na spalonych i zmniejsza liczbę strzałów rywala, ale daje mu lepsze sytuacje. O opłacalności decyduje szybkość obrońców i napastników, przy równych składach wybór jest neutralny | przyjęte po wersji 1.0 |
| Bramkarz ustawia się między piłką a bramką, a przy obronie jego ręce spotykają piłkę. To tylko obraz: wynik strzału dalej liczy silnik | przyjęte po wersji 1.0 |
| Tor piłki liczy oś czasu: opór, ciężar, odbicia, toczenie i siatka. Ciężar jest większy niż naprawdę, bo czas meczu jest skrócony | przyjęte po wersji 1.0 |
| Słupek i poprzeczka to opis pudła, losowany osobno. Nie zmieniają wyniku ani statystyk | przyjęte po wersji 1.0 |
| Obraz meczu pokazuje numery na plecach, nazwisko nad zawodnikiem z piłką i cienką obwódkę. Pod numerem jest gładkie pole w kolorze koszulki, bo na paskach cyfra ginęła | przyjęte po wersji 1.0 |
| Kamera telewizyjna zwęża kadr przy polu karnym i drga po golu oraz słupku. Drgania wyłącza ustawienie animacji i prośba systemu o mniej ruchu | przyjęte po wersji 1.0 |
| Brud, ślady, grudki, ruch kibiców i zwierzęta to tylko obraz. Nie wpływają na wynik ani na zapis | przyjęte po wersji 1.0 |
| Niska jakość grafiki wyłącza obwódkę, cienie chmur i zdjęcia 3D przed meczem, bo to one najmocniej obciążają kartę albo procesor | przyjęte po wersji 1.0 |
| Pod boiskiem jest jeden pasek. Okrzyki i rozmowy z ławki otwierają się nad nim, z licznikiem na przycisku | przyjęte po wersji 1.0 |
| Tabela przesuwa kluby ze starych miejsc na nowe tylko raz po każdej kolejce, a strzałka przy miejscu zostaje | przyjęte po wersji 1.0 |
| Pulpit decyzji na boisku ma stałe barwy zagrań: strzał żółty, podanie niebieskie, drybling zielony, dośrodkowanie różowe. Ta sama barwa jest na kaflu, wstędze, celu i przycisku. Szanse i zasady się nie zmieniły | przyjęte po wersji 1.0 |
| Karny i wolny wybiera się wprost na bramce albo w panelu. Panel zostaje, bo na telefonie bramka jest za mała dla palca | przyjęte po wersji 1.0 |
| Każdy sezon od 1998/99 do 2026/27 ma co najmniej jedno wydarzenie z epoki do rozstrzygnięcia i jedną wieść ze świata. Dalszych lat nie zmyślamy, zostają luźne nawiązania | przyjęte po wersji 1.0 |
| Przepisy według lat: trzy zmiany do sezonu 2019/20, potem pięć; pianka od 2014 (wolny groźniejszy o 12%); powtórki wideo od 2017 tylko w Ekstraklasie i w Europie; program do analizy od 2010 (diagnoza działa 1,5 raza mocniej w obie strony) | przyjęte po wersji 1.0 |
| Powtórka wideo cofa około 5% goli z gry, a część zablokowanych strzałów zamienia w karne. Nie rusza akcji rozegranych przez gracza, żeby nie odbierać mu gola | przyjęte po wersji 1.0 |
| Wielkie turnieje: wyniki do 2026 roku są prawdziwe, późniejsze losuje seed. Kupon z trzema pytaniami jest dobrowolny, a lista faworytów to czterech półfinalistów w kolejności alfabetu | przyjęte po wersji 1.0 |
| Kadrowicz nie opuszcza meczów ligowych, bo turniej trwa w przerwie. Wraca droższy, zmęczony i czasem z urazem | przyjęte po wersji 1.0 |
| Cztery epoki wyglądu: do 2003, 2004-2011, 2012-2018, od 2019. Zmieniają pasek wyniku, piłkę, krój strojów, buty, fryzury i reklamy zmyślonych firm. Niczego nie rozstrzygają | przyjęte po wersji 1.0 |
| Na kuponie turnieju tylko pytanie o mistrza da się znać na pamięć. Pozostałe dwa dotyczą szatni i losuje je seed, a podpowiedzi obok pytań są prawdziwe | przyjęte po wersji 1.0 |
| Scena przy monitorze to sam obraz: gra stoi, a decyzja jest już policzona. Można ją pominąć, a w relacji tekstowej jej nie ma | przyjęte po wersji 1.0 |
| Przy każdym wolnym pod bramką staje czteroosobowy mur, a od 2014 roku także linia ze sprayu | przyjęte po wersji 1.0 |
| Na gołym boisku są cztery reklamy, na większych obiektach dziesięć | przyjęte po wersji 1.0 |
| W pierwszym sezonie ekrany i trudniejsze panele odsłaniają się co tydzień lub dwa. Wyłączenie samouczka albo „Pokaż wszystko” odsłania całość. Wyzwania i stare zapisy pokazują wszystko od razu, a sprawa do decyzji zawsze pokazuje swój ekran | przyjęte po wersji 1.0 |
| Sponsor, który opuścił ostatni klub B-klasy, oddaje połowę pieniędzy pozostałym klubom. Dzięki temu finanse są dalej od obu granic testu | przyjęte po wersji 1.0 |
| Etapy 7-20 są zapisane w kilku commitach zamiast w osobnych, bo ekrany, zapis i 3D powstawały razem | odstępstwo od zasady „commit po etapie” |
| Ligi zagraniczne liczą się w tle z ziarna gry, a pełne kadry ma tylko kraj, w którym pracuje gracz (kluby 81-90) | zwykła kariera nie jest wolniejsza, zapis nie rośnie, a balans Polski się nie zmienia |
| Osiem krajów po jednej lidze, każda na poziomie i z pieniędzmi jednej polskiej ligi, bez awansów i spadków | nie trzeba osobnego balansu, a celem za granicą jest mistrzostwo |
| Letnie telefony prezesów zastąpił jeden ekran z najwyżej trzema propozycjami po sezonie. W trakcie sezonu telefon może zadzwonić tylko zimą i tylko z kraju pracy albo z Polski | wybór klubu to jedna decyzja, a nie seria przerw |
| Czołowe kluby z Polski dzwonią do trenera za granicą, nawet gdy są słabsze od jego zespołu | inaczej najlepszy zespół za granicą nie miałby jak wrócić |
| Skrót tygodnia obejmuje cały tydzień kasy razem z transferami, a cechy i formę porównuje tuż przed tygodniem i po nim | kwota zgadza się z listą transakcji |
| Puchar krajowy za granicą ma 10 klubów: runda wstępna dla czterech ostatnich, sześć ma wolny los. Terminy i nagrody jak w pucharze gminnym | w świecie gry za granicą jest tylko jedna liga |
| Osiągnięcia „puchar” i „dublet” liczą tylko puchar gminny, a zagraniczny ma własne | dawne osiągnięcia nie zmieniają znaczenia |
| Negocjacje pracy mają trzy stopnie próśb o pensję i budżet oraz przesunięcie celu o dwa miejsca. Granica prezesa zależy od renomy i klubu, a gra pokazuje ją tylko w jego odpowiedziach | trzy próby wystarczą na targowanie, a wynik nie zależy od wczytywania zapisu |
| Język osłabia tylko dobre skutki rozmowy w przerwie, najwyżej o 60%, i uczy się sam. Lekcje są z prywatnego portfela | bariera ma być odczuwalna, ale nie może przegrywać meczów |
| Sędziowie za granicą zostają ci sami, a prezesi, trenerzy i sztab mają miejscowe nazwiska | sędziowie to stałe postacie z radami dla gracza |
| Wydarzenia mówiące o gminie, naszej kadrze i polskich zwyczajach nie zdarzają się za granicą | tam nikt by ich nie zrozumiał |
| Przed meczem za granicą kamera przez trzy sekundy pokazuje okolicę, potem wchodzą składy. „Do gry” działa od razu | z kamery telewizyjnej gór i morza nie widać |
| Nauka akcji ma trzy kroki przy pierwszej akcji w ataku i w obronie, nie blokuje pulpitu i zapisuje się w ustawieniach | uczy się jej człowiek, a nie kariera |
| Sponsor, obóz, derby, organizacja meczu i okolica pojawiają się na ekranie „Klub” w pierwszych jedenastu tygodniach | nowy gracz widzi na początku tylko mecz, skrzynkę i cel |
| Gęste ekrany dzielą się na podstrony. „Klub” ma stały mecz i skrzynkę, a pod nimi: Liga, Zarząd, Rywale, Wieś | mniej okienek naraz, a każda treść jest o jedno kliknięcie |
| Przygotowanie do meczu zaczyna zwinięte do czterech linijek ze stanem, także na komputerze | gracz rozwija to, co chce zmienić, a wybór jest pamiętany |
| Skrzynka niczego nie zwija: pokazuje wszystkie sprawy do decyzji i pełne treści pięciu ostatnich wiadomości. Skrót tygodnia i starsze wiadomości są na podstronie „Wiadomości”, a braki w kadrze przy meczu | wiadomość czyta się od razu, bez klikania |
| Okienka nie mają ramek ani pasków nagłówka, a odstępy są większe | kształt wyznacza odstęp, nie kreska |
| Podstrona jest pamiętana do zamknięcia gry i nie trafia do zapisu | to stan okna, a nie kariery |
| Wszystko, co czeka na gracza, ma jeden pełny żółty znak: lista „Do zrobienia” na górze ekranu „Klub”, ramka przy sprawie, kółko w menu i przycisk u góry. „Musisz” zatrzymuje grę, „Możesz” przepada z tygodniem albo poczeka | sprawy do zrobienia mają się rzucać w oczy, a gracz ma wiedzieć, co naprawdę blokuje |
| Kto odszedł z klubu, nie zostawia po sobie śladów: prośby, rożnych, wolnych, tytułu ulubieńca ani sprawy w zdarzeniu. Zdarzenie bez bohatera nie trafia w przypadkową osobę | zdarzenie dotyczy konkretnego człowieka |
| Pozbycie się siostrzeńca od razu zrywa umowę z prezesem | wcześniej obietnica wisiała, choć nie dało się jej spełnić |
| Procent od sprzedaży dla zagranicznego klubu przepada, gdy trener wyjeżdża z tego kraju | tej ligi już nie ma w grze, a pieniądze trafiały do klubu z tym samym numerem albo zatrzymywały grę |
| Na wypożyczenie nie idzie zawodnik zawodowy, któremu umowa kończy się w tym sezonie | odszedłby za darmo bez ostrzeżenia |
| Junior wraca z wypożyczenia zdrowy i z zamkniętym sezonem | akademia nie leczy i nie liczy statystyk |
| Pauza za kartki nie liczy się do obietnicy gry w składzie | trener nie mógł jej wtedy dotrzymać |
| Klub objęty latem zachowuje przepustkę do Europy | wywalczył ją w poprzednim sezonie |
| Nowa umowa nie może być krótsza od obecnej, a morale rośnie tylko od dłuższej | jedno kliknięcie skracało umowę, a kolejne podnosiły morale za darmo do 100 |
| Decyzja, po której ktoś dołącza, jest zablokowana przy pełnej kadrze. Pozostałe wybory działają | nowy zawodnik przepadał, a pieniądze i zaufanie i tak się zmieniały |
| Gdy po powrocie wypożyczonych brakuje bramkarza albo 14 ludzi, zgłasza się ktoś z okolicy, tak jak latem | klub mógł zostać zimą z 11 zawodnikami bez bramkarza |
| „Siła w najbliższym meczu” ze zdarzenia czeka przez tygodnie bez meczu | premia albo kara przepadała, choć gra obiecywała ją na najbliższy mecz |
| Zgoda na sprzedaż w zdarzeniu jest zablokowana, gdy zawodnik nie może odejść (14 ludzi albo jedyny bramkarz) | klub dostawał pieniądze, a zawodnik zostawał |
| Sprawa zawodnika znika, gdy odejdzie z klubu przed decyzją | dało się sprzedać kogoś dwa razy |
| Nowy junior zawsze dostaje miejsce, a odpada najmniej zdolny z dotychczasowych. Skaut mówi, gdy kogoś znalazł, ale kadra jest pełna | opłacone odkrycie przepadało, a gra pisała co innego |
| Kronika klubu dopisuje mecze i gole po każdym meczu ligowym, a nie na koniec sezonu. Zapis w wersji 16 dolicza trwający sezon po staremu | liczyła gole strzelone dla innych klubów i gubiła tych, którzy odeszli w trakcie sezonu |
| Król strzelców liczy się z meczów danej ligi, a klub przy nazwisku to ten, dla którego strzelił ostatnio | po transferze wygrywał golami z innej ligi |
| „Niepokonani” należą się tylko trenerowi, który prowadził klub od początku sezonu | wystarczyło przyjść zimą do klubu bez porażki |
| Zwolnienie zawodnika podaje kwotę odprawy i stan kasy po wypłacie | okno mówiło tylko „ćwierć pensji za sezon” |
| Gdy na halę brakuje ludzi z pola, piątkę uzupełniają kolejni bramkarze | kapitan nie umiał złożyć składu i gra mogła się zawiesić |
| Turniej w hali dogrywany przez kapitana odbywa się przed leczeniem | uraz trwał tydzień dłużej, niż mówił komunikat |
| Za granicą w hali grają tylko kluby z tamtej ligi, a zawodnicy nie jeżdżą na turnieje z reprezentacją Polski | przyjeżdżały polskie kluby, a miejscowi dostawali powołanie do Polski |
| Podsumowanie sezonu mówi, ile nieudanych sezonów zostało do zwolnienia | zawsze pisało „jeszcze jeden”, także na poziomie spokojnym i tuż przed zwolnieniem |
| Prognoza finansów liczy puchary ważone szansą, nagrodę za obecne miejsce, rezerwy i organizację meczów, a frekwencję z listy rywali | dawna zaniżała wynik o 20–32% przychodu ligi na starcie sezonu i straszyła bez powodu |
| Prognoza nie zgaduje transferów, budowy stadionu ani zdarzeń i mówi o tym na ekranie | zależą od decyzji gracza, więc zgadywanie byłoby udawaniem wiedzy |
| Prognoza liczy przeciętną pogodę, a nie tę, która naprawdę będzie | losy są znane z seeda, ale gracz nie powinien ich podglądać |
| Za granicą polskie realia zamienia jeden słownik odmian, a nie osobne wersje tekstów | każdy nowy tekst działa od razu w ośmiu krajach; odpowiednik musi mieć ten sam rodzaj gramatyczny |
| „Wieś” zostaje za granicą bez zmian, a nazwy własne nie są tłumaczone | wsie są wszędzie, a „Remiza Dolna” albo „Jan Sołtys” to klub i nazwisko |
| Podgląd „co, jeśli” pokazuje tylko pieniądze, bez wpływu na wyniki drużyny | kwoty i pensje są pewne, a to, ile punktów da nowy zawodnik, byłoby zgadywaniem |
| Przy rozbudowie obok tego sezonu stoi zysk za pełny sezon w tej lidze | budowa rzadko zwraca się w kilka miesięcy i sam koszt by zniechęcał |
| Nawiązania za granicą to aluzje bez nazwisk, a wieści i część wydarzeń czekają na swój rok | te same zasady co w Polsce; w 1998 nikt nie zna jeszcze ośmiornicy ani kamery śledzącej łysinę |
| Los dawnego zawodnika wynika z ziarna gry i wieku, a zapisujemy tylko to, jak nas wspomina | mały zapis, powtarzalność i brak drugiej symulacji ludzi |
| Pamiętamy najwyżej 30 dawnych zawodników z co najmniej 12 meczami | liczą się ci, których gracz zdążył poznać |
| Mecz pożegnalny gra się na ekranie z opisem, bez symulacji i bez wpływu na tabelę | to święto, a nie dziewiętnasta kolejka |
| Weterana można namówić na jeszcze jeden sezon tylko raz | inaczej wystarczyłoby pytać do skutku |
| Każdy kraj ma dwie ligi po 10 klubów, po dwa awanse i spadki; z drugiej ligi się nie spada | wystarczy do walki o awans i utrzymanie, a świat rośnie tylko tam, gdzie pracujemy |
| Druga liga jest o jeden poziom niżej na polskiej skali siły i pieniędzy | bez osobnego balansu dla ośmiu krajów |
| W starych zapisach kluby z najwyższej ligi kraju, w którym pracujemy, zostają w niej, a tabele pozostałych krajów mogą się zmienić | tamte tabele i tak istniały tylko w tle |
| Puchar krajowy za granicą ma 16 klubów: całą najwyższą ligę i sześć z drugiej | pełna drabinka zamiast rundy wstępnej i wolnych losów |
| Ozdoby przy boisku są większe niż w rzeczywistości i stoją w tych samych bryłach co stadion | z kamery meczowej małe znikają, a osobne modele kosztowałyby rysowanie |
| Paszport wylicza pieczątki z przebiegu kariery | dawne sezony za granicą też się liczą |

## 18. Po wersji 1.0

Zrobione: puchar gminny, drużyna juniorów, rozmowy w szatni, okrzyki, charaktery, derby, rozwój trenera, poziomy trudności, prywatny portfel, trenerzy rywali, żądania zarządu i sponsorów, sztab, stałe fragmenty, kibice, gazeta, kronika i osiągnięcia, puchary zagraniczne, kluczowe chwile meczu, rynek trenerów, odwet rywali, wypożyczenia, reprezentacja, wyzwania na start, zadania zawodników, nawiązania do popkultury i afera sędziowska.

Zrobione później: uczący się rywale, odprawa, kapitan i hierarchia, historie zawodników, trening indywidualny, wyprawy skauta, umowy ze sponsorami i nowy wygląd całej gry.

Zrobione jeszcze później: sędziowie z charakterem, stan murawy i pory roku na boisku, transparenty kibiców, powracający rywal, obozy przygotowawcze i wersja na telefon.

Potem: ciemny wygląd menedżera, karne i wolne z wyborem, budżet na głupoty, wieś i turniej w hali.

Ostatnio: herby, twarze, wykresy i oprawa meczu, prezes z charakterem i wybory, negocjacje przy stole, drużyna rezerw, organizacja meczu, rozmowy z sędzią i ławką rywala oraz analiza porażki.

Potem: prośby o wolne, wybór dojazdu, asystent z własnym zdaniem, nowe ruchy z piłką, szatnia w 3D i ceremonia po sezonie.

Potem: decyzje na boisku w kluczowych sytuacjach, w ataku i w obronie.

Potem: konferencja prasowa przed ważnym meczem, do której gazeta wraca po wyniku.

Potem: spalone, liniowi z chorągiewkami i napastnicy pilnujący linii obrony.

Najnowsze: spokojniejszy układ ekranów z podstronami i zwijanym przygotowaniem do meczu.

Potem: puchary krajowe, negocjacje pracy, język i miejscowe życie za granicą, krajobrazy ośmiu krajów, nauka pierwszej akcji i lżejszy pierwszy tydzień.

Potem: skrót zmian po tygodniu, osiem lig zagranicznych i propozycje pracy po sezonie.

Potem: poprawki balansu, kupon z pytaniami o szatnię, sędzia przy monitorze i ekrany odsłaniane w pierwszym sezonie.

Potem: wygląd epoki, technika i przepisy według lat, wielkie turnieje z kuponem.

Potem: piłka i popkultura rok po roku, do sezonu 2026/27.

Potem: nowa oprawa decyzji na boisku, karnych i wolnych.

Potem: dziesięć zmian wyglądu, od numerów na koszulkach i śladów gry po ekran przed meczem i jeden pasek przycisków.

Potem: linia obrony w taktyce, gra bramkarzy oraz lot i odbicia piłki.

Potem: krótszy ekran „Klub”, kadra na telefonie jako karty, znaczki skutków i liczby w menu.

### 18.1 Partia z karnymi, wsią, halą i budżetem na głupoty: zrobiona

Wybrane przez właściciela projektu. Poniżej założenia, a wyniki pomiarów są w PROGRESS.md.

Kolejność: 1. karne i wolne, 2. budżet na głupoty, 3. wieś, 4. hala. Wieś korzysta z wydatków, a hala jest największa i najmniej zależy od reszty.

**1. Rzut karny i wolny w rękach gracza**

- Przy swoim karnym i groźnym wolnym mecz staje. Gracz wybiera miejsce (lewo, środek, prawo) i sposób (pewnie, mocno, podcinka). Przy karnym rywala wybiera, gdzie rzuca się bramkarz.
- To wybór, a nie zręczność: liczą się cechy strzelca i bramkarza, a rywal ma nawyki, które da się poznać z podglądu albo od skauta.
- Dotyczy też serii karnych w pucharach. Tam gracz wybiera przy każdym strzale.
- Bez odpowiedzi, przy przewijaniu i po wyłączeniu w ustawieniach strzał liczy się tak jak dziś. Wybór trafia do silnika jak kluczowe chwile, więc ten sam seed i te same decyzje dają ten sam wynik.
- W 3D kamera staje za strzelcem, a piłka i bramkarz lecą tam, gdzie wskazuje wynik.
- Gotowe, gdy: przypadkowe wybory dają taką samą skuteczność jak dzisiejsze karne, dobre czytanie rywala daje najwyżej kilka punktów procentowych na strzał, a całość działa myszą, klawiaturą i dotykiem.

**2. Szatniany budżet na głupoty**

- Drobne zakupy z kasy klubu: grill, głośnik, autokar z duszą, ekspres, stół do piłkarzyków. Najwyżej jeden na miesiąc.
- Każdy ma mały stały skutek, np. morale, kondycję po wyjeździe albo zgranie, i własne zabawne zdarzenia. Może się zepsuć albo skłócić szatnię.
- Rzeczy zostają w klubie po odejściu trenera.
- Gotowe, gdy: żaden zakup nie jest obowiązkowy, komplet daje mniej niż jeden punkt siły, a klub B-klasy nadal nie bankrutuje przez grilla.

**3. Wieś żyje klubem**

- Okolica ma stopnie zależne od ligi, wyników i lat gracza w klubie: sklep, mural, nowa droga, przystanek, plac zabaw. Po spadku coś się zamyka albo blaknie, ale nie od razu.
- Zmiany widać w 3D za boiskiem i na ekranie „Klub”, a gazeta o nich pisze.
- Skutki są małe: trochę więcej kibiców, lepsi juniorzy, hojniejszy lokalny sponsor.
- Dotyczy tylko klubu gracza, żeby nie zmieniać równowagi całego świata. Po zmianie pracy zaczyna się od stopnia pasującego do ligi nowego klubu.
- Gotowe, gdy: finanse poziomów mieszczą się w dotychczasowych granicach, a najbogatsza okolica trzyma 60 FPS i mniej niż 100 wywołań rysowania. Dziś jest ich 19.

**4. Turniej w hali zimą**

- Jeden weekend w zimowej przerwie, osiem drużyn z okolicy: dwie grupy, półfinały i finał. Mecze pięciu na pięciu, dwa razy po kilka minut, z bandami i zmianami w locie.
- Gracz wybiera piątkę i styl. Premiowane są technika i szybkość, więc błysnąć może rezerwowy albo junior.
- Udział jest dobrowolny. Nagrody: kiełbasa, puchar do kroniki, morale i trochę pieniędzy. Ryzyko: zmęczenie i drobne urazy. W tym samym tygodniu nie ma obozu ani pucharu gminnego.
- Potrzebny jest osobny, prosty silnik krótkich meczów i scena hali w 3D. Jeśli scena nie wyjdzie po trzech próbach, zostaje relacja tekstowa z planszą.
- Gotowe, gdy: cały turniej trwa do pięciu minut, można go rozegrać bez oglądania, a wyniki nie wchodzą do ligi ani jej statystyk.

**Wspólne dla całej partii:** nowa wersja zapisu z migracją i jednym wzorcem starego zapisu, ekrany sprawdzone przy 1280 i 375 px, automat umie używać nowości i można je w nim wyłączyć, a poziomy trudności są zmierzone na nowo. Ostatni pomiar sugeruje, że twardy trochę złagodniał (13 z 14 karier zamiast 10 z 14), więc przy tej okazji trzeba go sprawdzić na większej próbie.

### 18.2 Bez terminu

Edytor stadionu, edytor klubów.

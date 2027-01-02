# Postęp prac

**Zacznij od:** `PLAN.md`, potem ten plik.

Wszystkie 20 etapów jest gotowych. Wersja do publikacji powstaje w `dist/` po `npm run build`. Kod jest w publicznym repozytorium, a gra działa pod adresem https://penyqiu.github.io/voxel_manager/. Publikuje ją CI po każdym pushu na `main`.

## Zmierzone

| Co | Cel | Wynik |
|---|---|---|
| Mecz 3D 1080p, Intel UHD, stadiony 0, 5, 7 | 60 FPS | średnio 120 (stadion 0) i 117 (stadion 7), z pełną wsią, wejściem drużyn i racami. Stadion 5 dawniej 113 |
| Turniej w hali 3D 1080p, Intel UHD | 60 FPS | średnio 239, 9 wywołań rysowania |
| Szatnia i ceremonia 3D, Intel UHD | 60 FPS | średnio 240 i 94 |
| Mecz 3D 1080p, RTX 2080 Super Max-Q, stadiony 0, 7 | 60 FPS | średnio 240, 240 |
| Wywołania rysowania | poniżej 100 | 28 |
| Kolejka 40 meczów w workerze (Edge) | poniżej 1 s | mediana 16 ms, najdłuższa 37 ms |
| Start do menu | poniżej 3 s | do 0,24 s, serwer lokalny |
| Zapis po 10 sezonach | poniżej 10 MB | 1,62 MB |
| Pamięć po 5 i 20 wejściach w mecz | do 5 MB więcej | 11,0 i 12,3 MB |
| Rozsądny automat w Ekstraklasie w 10-20 sezonów | co najmniej 25 z 50 | 50 z 50, w tym raz w 7 i trzy razy w 9 |
| Losowy automat w Ekstraklasie | poniżej 5% | 0 z 50 |
| Utrzymanie beniaminka | 35-65% | 57,5% |
| Odchylenie siły ligi przez 100 sezonów | poniżej 5 | 3,38 |
| Wynik klubu na poziomach 7-1 | 0-15% przychodu | 10,8-13,5% |

Sprzęt: i7-10875H, 16 GB RAM, Windows 11.

## Po wersji 1.0

- Kolizje zawodników (`src/view3d/ciala.ts`) i ragdoll przy faulach (`src/view3d/ragdoll.ts`). Liczby w `src/config/widok3d.ts`.
- Przy faulu winny naprawdę dobiega do rywala. Wcześniej w połowie fauli był dalej niż 2,5 m.
- Płynność na Intel UHD bez zmian: 117 FPS na stadionie 0 i 101 na stadionie 7.

- Siedem nowości w rozgrywce: rozmowa w przerwie, okrzyki, charaktery i relacje, derby, puchar gminny z karnymi, juniorzy, rozwój trenera. Decyzje są w rozdziale 17 planu.
- Zapis ma wersję 2. Stare zapisy przechodzą migrację: puchar rusza w nich od następnego sezonu, a za każdy skończony sezon trener dostaje punkt.
- Po nowościach rozsądny automat dochodzi do Ekstraklasy w 48 z 50 prób (wcześniej 30), najszybciej w 11 sezonów. Losowy nadal w 0 z 50.
- Dziewięć kolejnych nowości: poziomy trudności, pensja i wydatki trenera, trenerzy rywali z podglądem, żądania zarządu i sponsorów, sztab, stałe fragmenty, kibice, gazeta, kronika z osiągnięciami. Liczby są w `src/config/otoczenie.ts`, teksty w `src/content/`.
- Zapis ma wersję 3. Zapisy z wersji 1 i 2 przechodzą migrację i dostają poziom zwykły.
- Przy okazji: próbki kolorów na ekranie nowej gry układały się w słupek, a wykonawca rożnego odchodził z piłką od narożnika. Oba błędy są naprawione.
- Płynności 3D, startu i czasu kolejki nie mierzono ponownie po nowościach. Reszta tabeli jest aktualna.

| Poziom, rozsądny automat, 36 karier | w Ekstraklasie w 20 sezonów | zwolnienia | spadki |
|---|---|---|---|
| spokojny, bez zadań zawodników | 36, w tym 3 szybciej niż w 10 | 0 | 7 |
| spokojny, z zadaniami | 36, w tym 7 szybciej niż w 10 | 0 | 3 |
| zwykły, bez zadań | 34 | 5 | 22 |
| zwykły, z zadaniami | 35 | 5 | 15 |
| twardy, bez zadań | 19 | 30 | 34 |
| twardy, z zadaniami | 26 | 17 | 24 |

Ziarna są te same. Automat dobiera zadania bezbłędnie co tydzień, więc to górna granica zysku. Awans do Ekstraklasy przychodzi zwykle 1-2 sezony wcześniej. Pomiar bez zadań powtórzysz ze zmienną `ZADANIA=0`.

- Nawiązania do kultowych scen, afer i popkultury: teksty w `src/content/nawiazania.ts`, liczby afery w `AFERA` w `src/config/otoczenie.ts`. Zapis ma wersję 4, starsze przechodzą migrację.
- Korupcja się nie opłaca: po 12 sezonach (28 karier) automat uczciwy jest średnio na poziomie 3,3 ligi, a biorący każdą okazję na 4,3, ze zwolnieniami 0,25 i 0,54 na karierę.

- Siedem nowości po nawiązaniach: puchary zagraniczne, kluczowe chwile meczu, rynek trenerów, odwet rywali, wypożyczenia z udziałem w następnej sprzedaży, reprezentacja i trzy wyzwania na start. Liczby są w `src/config/kariera.ts`, teksty w `src/content/kariera.ts` i `src/content/momenty.ts`. Zapis ma wersję 5, starsze przechodzą migrację.

| Wyzwanie, rozsądny automat, wygrane z 40 | spokojny | zwykły | twardy | losowy automat |
|---|---|---|---|---|
| Komornik u bram | 22 | 17 | 11 | 1 |
| Minus dziewięć | 35 | 26 | 20 | 0 |
| Tylko swoi | 31 | 22 | 11 | 0 |

- Puchary zagraniczne: najlepszy klub Ekstraklasy wychodzi z grupy w 21-27 z 40 prób i zdobywa puchar w 5-7. Klub mocniejszy o 4 punkty zdobywa go w 12-13. Nagrody to 12-28% rocznego przychodu.
- Kluczowe chwile: średnio 2,6 na mecz. Odpowiedzi na tę samą chwilę różnią się o około 2 punkty procentowe lub mniej, więc żadna nie jest zawsze najlepsza.
- Zadania zawodników: sześć ról w `src/config/zadania.ts`, teksty w `src/content/zadaniaZawodnikow.ts`. Pole w zapisie jest nieobowiązkowe, więc wersja 5 została.

| Zadanie, zysk w punktach procentowych, 12 000 par meczów, B-klasa / Ekstraklasa | najlepszy kandydat | losowy zawodnik |
|---|---|---|
| Plaster | +0,4 / +1,2 | 0,0 / +0,4 |
| Biega po skrzydle | 0,0 / +0,4 | -0,4 / -0,1 |
| Rozgrywający | +0,6 / +0,8 | 0,0 / +0,2 |
| Schodzi do środka | +0,1 / +0,4 | -0,6 / -0,2 |
| Lis pola karnego | -0,1 / 0,0 | -0,3 / -0,3 |
| Fałszywa dziewiątka | +0,7 / +0,5 | +0,2 / 0,0 |
| Wszystkie, do których ktoś pasuje | +2,2 / +2,4 | |

Zawodnik, który pasuje świetnie, daje 0,6-2,2 punktu, a niepasujący zwykle od -0,9 do 0. Najlepszy kandydat w kadrze często pasuje tylko średnio, dlatego jego średni zysk jest mały.

- Siedem nowości z „kantorka”: uczący się rywale, odprawa, historie zawodników, kapitan i hierarchia, trening indywidualny, wyprawy skauta, umowy ze sponsorami. Liczby są w `src/config/warsztat.ts`, teksty w `src/content/warsztat.ts` i `src/content/watki.ts`. Zapis ma wersję 6, starsze przechodzą migrację.
- Odprawa: trafiony plan daje 1,5-2,7 punktu procentowego, chybiony zabiera 1,1-2,7. Wskazówka z podglądu jest trafna w 57% przypadków. To samo ustawienie po trzech meczach kosztuje 0,4-1,1 punktu, a po pięciu 1,3-2,3.
- Z nowościami rozsądny automat doszedł do Ekstraklasy w 14 z 14 karier na spokojnym, 14 z 14 na zwykłym i 10 z 14 na twardym. To mniejsza próba niż w tabeli wyżej, więc porównuj ją ostrożnie. Bez nowości uruchomisz ją ze zmienną `WARSZTAT=0`.
- Nowy wygląd całej gry: papier, boazeria, cerata, firanka, ikony w menu i twarze zawodników. Kolory są na początku `src/ui/style.css`, rysunki w `src/ui/obrazki.tsx`.
- Naprawiony samouczek: gdy ktoś ze składu wypadał przed pierwszym meczem, wskazywał zablokowany przycisk. Teraz wskazuje „Wybierz skład za mnie”.

- Pięć nowości z sezonu: sędziowie z charakterem i suwak „Ostrość”, pory roku na boisku z transparentami, powracający rywal, obozy przygotowawcze, wersja na telefon. Liczby są w `src/config/sezon.ts`, teksty w `src/content/sezon.ts`, układ na telefon w `src/ui/telefon.css`. Zapis ma wersję 7, starsze przechodzą migrację.
- Ostrość: dobrana do sędziego daje od 0,1 do 1,8 punktu procentowego, a zła zabiera do 2,3. Na błocie szybka gra daje 1,3, a wysoki pressing zabiera 1,5. Na śniegu wolna gra daje 0,9, a szybka zabiera 1,5. Pomiar: `node scripts/balans-sezonu.ts`.
- Z tymi nowościami automat doszedł do Ekstraklasy w 14 z 14 karier na spokojnym, 14 z 14 na zwykłym i 13 z 14 na twardym (wcześniej 10 z 14). Twardy jest więc prawdopodobnie trochę łatwiejszy, choć próba jest mała.
- Zaśnieżone boisko na Intel UHD: 119 FPS na stadionie 0 i 99 na stadionie 7.
- Naprawiona sprzedaż za granicę: gra latem potrafiła oddać własnych zawodników gracza bez pytania i bez wpisu w kasie.

- Nowy wygląd w stylu nowoczesnego menedżera: ciemny pulpit, skrzynka z wiadomościami, gwiazdki, wykres cech. Zastąpił papier i boazerię. Kolory są na początku `src/ui/style.css`.
- Karne i groźne wolne z wyborem gracza: liczby w `src/config/rzuty.ts`, teksty w `src/content/rzuty.ts`. Karne strzelane na ślepo wpadają w 73,4%, tak jak bez wyboru. Dobre czytanie rywala daje 78,3% przy naszym strzale i 68,0% przy strzale rywala. Pomiar: `node scripts/balans-rzutow.ts`.
- Budżet na głupoty, wieś i turniej w hali: liczby w `src/config/okolica.ts`, teksty w `src/content/okolica.ts` i `src/content/hala.ts`. Zapis ma wersję 8, starsze przechodzą migrację.
- Komplet sprzętu do szatni daje mniej niż jeden punkt siły. Pełna wieś daje 4% kibiców, 2% od sponsora i 5% do rozwoju juniorów. Finanse klubów w długim teście się nie zmieniły.
- Oglądanie pięciu meczów w hali przy zwykłym tempie trwa poniżej pięciu minut.

| Turniej w hali, klub B-klasy, 500 turniejów | odpadnięcie w grupie | zwycięstwo |
|---|---|---|
| losowa piątka i styl | 86% | 1% |
| najlepsza piątka, losowy styl | 52% | 8% |
| najlepsza piątka i styl pod rywala | 36% | 22% |

- Z tą partią automat doszedł do Ekstraklasy w 14 z 14 karier na spokojnym i 14 z 14 na zwykłym. Na twardym zmierzono 40 karier: 39 z nich doszło, średnio po 15,1 sezonu, z 16 zwolnieniami i 20 spadkami. Bez sprzętu i hali (`PARTIA=0`) wychodzi też 39 z 40, po 15,9 sezonu. Twardy jest więc łatwiejszy niż w pierwszych pomiarach (10 z 14), ale nie przez tę partię. Automat gra bezbłędnie co tydzień, więc poziomu nie zmieniono przed testami z ludźmi.

- Animacje piłkarzy: przed kopnięciem zawodnik obraca się z piłką w stronę celu, a po nim chwilę zostaje w miejscu. Doszły zginane kolana i łokcie, głowa zwrócona do piłki, przyjęcie i bieg tyłem. Po odbiorze trzeba dobiec do piłki. Pomiar `node scripts/zwroty.ts`: podania bokiem lub tyłem spadły z 72% do 0,2%, strzały z 40% do 0%.
- Partia wyglądowa: herby 80 klubów, twarze jak na boisku, mapa strzałów i przebieg przewagi, karta zawodnika w 3D, karny z widoczną bramką, zachód słońca i lampy, mgła, kałuże, wejście drużyn, belka strzelca, race, flagi i falująca siatka. Nic z tego nie wpływa na wyniki.
- Prezes z charakterem i wybory, stół negocjacji, rezerwy, organizacja meczu, rozmowy z sędzią i ławką oraz analiza porażki. Liczby są w `src/config/zarzad.ts`, teksty w `src/content/zarzad.ts`. Zapis ma wersję 9, starsze przechodzą migrację. Pomiar: `node scripts/balans-zarzadu.ts`.

| Rozmowy przy ławce, równe drużyny, 4000 meczów | punkty w % | trener na trybunach |
|---|---|---|
| bez rozmów | 51,7 | 0% |
| trzy protesty | 52,2 | 57% |
| trzy razy „Uspokój swoich” | 51,3 | 0% |
| trzy zaczepki rywala | 52,2 | 29% |

Różnice mieszczą się w błędzie pomiaru, więc rozmowy są smaczkiem, a nie przewagą.

| Stół negocjacji, 310 rozmów | średnia cena | zerwane |
|---|---|---|
| ruchy bez patrzenia na rozmówcę | 95,0% | 39% |
| zawsze blef | 102,5% | 78% |
| ruchy dobrane do rozmówcy | 89,9% | 3% |

- Główne przyczyny porażek (158 meczów): pech 25%, skuteczność 17%, środek pola 17%, końcówka 16%, dyscyplina 15%, obrona 9%.
- Poziom twardy, 40 karier: 40 dochodzi do Ekstraklasy, średnio po 14,5 sezonu, z 7 zwolnieniami i 12 spadkami. Bez tych sześciu nowości (`ZARZAD=0`, sam prezes zostaje) 39 z 40, po 14,7 sezonu. Trudność się więc nie zmieniła. Na spokojnym i zwykłym 14 z 14.

### Życie poza boiskiem, wyjazdy, asystent, ruchy, szatnia i ceremonia

- Prośby o wolne (`src/sim/club/prosby.ts`), dojazd na mecz (`podroz.ts`) i asystent (`asystent.ts`). Liczby są w `src/config/zycie.ts`, teksty w `src/content/zycie.ts`. Zapis ma wersję 10.
- W próbie testowej rady asystenta były słuszne w około dwóch trzecich przypadków, zależnie od jego słabości.
- Nowe ruchy: zwód, przyjęcie na klatkę, wolej, główka po dośrodkowaniu, wybicie i wyrzut z autu. W trzech zmierzonych meczach było 19 autów. Kamera telewizyjna pochyla się teraz, gdy piłka jest przy bliższej linii, bo wcześniej ta linia wypadała pod kadrem.
- Cały mecz trwa średnio 544 s (wcześniej 527 s), a ważne akcje 112 s.
- Test ustawienia drużyn liczył średnią z jednego meczu, w którym po wczesnej zmianie zostawało 5 faz. Teraz bierze 10 meczów przy tych samych progach.
- Szatnia (`src/view3d/szatnia.ts`) i ceremonia (`ceremonia.ts`) ładują się dopiero na swoich ekranach.
- Poziom twardy, 40 karier: 40 dochodzi do Ekstraklasy, średnio po 14,2 sezonu, z 3 zwolnieniami i 17 spadkami. Spokojny i zwykły: 14 z 14, z nowościami i bez nich (`ZYCIE=0`).

Dobrana taktyka na trenera rywala daje o 1-4 punkty procentowe więcej niż ustawienie neutralne. Pełne wyćwiczenie stałych fragmentów daje około 1,5 punktu, a warianty różnią się o mniej niż 1.

Tabela okrzyków jest sprzed drugiej partii nowości:

| Okrzyk, punkty w % (8000 prób) | cały mecz | od 70. minuty przy -1 | przy 0 | przy +1 |
|---|---|---|---|---|
| bez okrzyku | 49,7 | 14,7 | 50,3 | 85,8 |
| Do przodu! | 48,4 | **16,2** | 49,8 | 83,7 |
| Faulować! | 49,9 | 14,9 | **51,9** | 87,8 |
| Na czas! | 49,4 | 12,0 | 50,3 | **88,3** |

### Decyzje na boisku

W kluczowych sytuacjach gra staje i pyta o zagranie: strzał, podanie, drybling, dośrodkowanie, a w obronie wślizg, krycie albo wyjście bramkarza. Celuje się przeciągnięciem po boisku, suwakiem albo strzałkami. Działa w 3D, na telefonie i na schemacie w relacji tekstowej.

Pomiar `balans-akcji`, 1200 meczów równych drużyn na styl, średnio 2,9 akcji w ataku i 1,9 w obronie:

| Gracz | gol z akcji | gol rywala z akcji | punkty na mecz |
|---|---|---|---|
| bez decyzji | 12,5% | 13,9% | 1,42 |
| klika na ślepo | 2,8% | 15,5% | 1,17 |
| zwykły, z ludzkim błędem | 12,2% | 12,9% | 1,42 |
| liczy wszystko idealnie | 23,0% | 7,0% | 1,69 |

„Zwykły” to program udający człowieka, a nie prawdziwy gracz.

Płynność z włączonymi decyzjami, Intel UHD, 1080p: średnio 126 FPS (stadion 0) i 95 FPS (stadion 7), 25 wywołań rysowania.

Po przeglądzie i około 1000 losowych meczów z przypadkowymi kliknięciami poprawione:

- zmiana zlecona tuż przed akcją mogła wywalić animację, bo wchodzący nie miał miejsca na boisku,
- akcja oddana zawodnikom często znikała bez pokazania skutku,
- drugi okrzyk albo zmiana wydane w trakcie akcji mogły przepaść po cichu,
- wpis o stracie z akcji wyskakiwał z relacji na dół ekranu,
- po utracie obrazu 3D w trakcie akcji nie było czym celować,
- z klawiatury dało się wycelować daleko poza boisko,
- na dużym stadionie trybuna zasłaniała widok w obronie.

### Konferencja prasowa

Przed ważnym meczem redakcja „Głosu Gminy” zadaje dwa pytania. Odpowiedź to obietnica, skromność, żart albo zaczepka. Od razu zmienia nastroje, a zaczepka także siłę rywala, zależnie od charakteru jego trenera. Po meczu gazeta cytuje najgłośniejsze zdanie i kibice, zarząd albo szatnia reagują na wynik.

Pomiar na 4 karierach po 5 sezonów: średnio 4,9 konferencji na sezon, 30 pytań, ostatnie 12 się nie powtarza. Zapisy z poprzedniej wersji wczytują się bez zmian.

### Czytelniejsze ekrany

- „Klub” zaczyna się od meczu, a reszta to zwijane panele. Na telefonie 375 px ma 2546 px wysokości zamiast 4262.
- Kadra na telefonie to karty z sortowaniem. Kondycja, morale i stan są widoczne bez przewijania w bok.
- Skutki decyzji to kolorowe znaczki: w zdarzeniach, konferencji, gazecie, prośbach i na treningu.
- Menu pokazuje liczbę spraw zamiast napisu, który zasłaniał ikonę.

### Spalone

W grze nie było tej reguły: 22% podań na boisku 3D szło do zawodnika na spalonym, a po takim podaniu padało 41% goli.

- Napastnicy czekają na linii przedostatniego obrońcy i wybiegają dopiero przy podaniu. W 60 meczach żaden z 231 goli nie padł po podaniu ze spalonego.
- Sędzia gwiżdże średnio 3,3 spalonego na mecz (obie drużyny razem). Każdy z 197 zmierzonych gwizdków pokazuje zawodnika, który naprawdę był za linią.
- Dwaj liniowi biegają za linią obrony i podnoszą chorągiewkę, a broniący wznawiają grę z miejsca spalonego. Spalone są w relacji i w statystykach.
- Koledzy w decyzjach na boisku też nie stoją na spalonym.
- Pomiar: `node scripts/spalone.ts [mecze]`.

### Linia obrony, bramkarze i fizyka piłki

- Nowy suwak „Linia obrony”. Na 5000 meczów równych drużyn rywal jest na spalonym 0,64 raza przy głębokiej linii, 1,60 przy zwykłej i 3,24 przy wysokiej, a oddaje 13,1, 12,7 i 12,4 strzału. Punkty wychodzą prawie równo (1,39, 1,37, 1,37), więc decyduje szybkość. Asystent podpowiada linię po porównaniu szybkości obrońców z napastnikami rywala.
- Bramkarz stoi na linii między piłką a bramką, wychodzi sam na sam i czasem łapie dośrodkowanie. Do bliskiej piłki klęka albo ją łapie na stojąco, do dalszej się rzuca. Przy obronie dłonie są typowo pół metra od środka piłki (przed zmianą nikt tego nie mierzył).
- Piłka leci łukiem z oporem powietrza, odbija się coraz niżej, toczy się i zostaje w siatce. Krótkie podania idą po ziemi.
- Około 12% pudeł obija słupek albo poprzeczkę, z dźwiękiem i własnym komentarzem.
- Pomiar: `node scripts/bramkarze.ts [mecze]`, zrzuty: `node scripts/zrzuty-obrony.ts [adres] [ile] [gol|obrona|pudlo]`.

### Wygląd meczu i ekranów

- Piłkarze mają numery na plecach i cienką obwódkę, a nad zawodnikiem z piłką jest numer i nazwisko.
- Kamera zbliża się przy polu karnym i lekko drga po golu i słupku. Piłka ma łaty, obraca się, zostawia smugę po mocnym strzale, a plama pod nią pokazuje, gdzie spadnie.
- Spod butów lecą grudki, z kałuż rozbryzguje się woda, na mokrej murawie, w błocie i na śniegu zostają ślady, a stroje brudzą się do końca meczu.
- Wokół wiejskiego boiska rosną trawa, krzaki i kwiaty, są ścieżki, rowery przy płocie, kury i pies. Znikają z rozbudową stadionu.
- Kałuże mają nieregularny kształt i odbijają niebo, po murawie płyną cienie chmur, a słońce jest cieplejsze.
- Kibice wstają, gdy piłka zbliża się do bramki, po naszym golu skaczą i podnoszą szaliki, po straconym siadają. Na dużych stadionach idzie fala.
- Pod boiskiem jest jeden pasek przycisków zamiast trzech rzędów. Przed meczem widać herby, oba składy na boisku i najlepszego zawodnika każdej drużyny w 3D.
- Po kolejce kluby przesuwają się w tabeli, a strzałka pokazuje awans albo spadek. Karty i paski wchodzą krótką animacją.
- Płynność na zintegrowanej karcie Intel UHD: 143 FPS w B-klasie i 110 na największym stadionie, a w śniegu co najmniej 75. Do 28 wywołań rysowania.
- Zrzuty: `node scripts/zrzuty-wygladu.ts [adres] [nazwa...]`.

### Oprawa decyzji na boisku

- Zamiast okna z formularzem jest niski pulpit pod boiskiem: kafle zagrań z ikonami, rodzaje uderzenia, wskaźnik mocy i duży przycisk. Pasek meczu na ten czas znika.
- Tytuł sytuacji z portretem i licznikiem zagrań stoi pod wynikiem.
- Tor to wstęga w perspektywie z grotem, na murawie widać cel i kręgi pod nogami, a przy strzale celownik w bramce. Czerwony celownik oznacza strzał obok.
- Podpisy mają numer i nie zasłaniają już obrońcy przed zawodnikiem z piłką.
- Przy karnym i wolnym kamera stoi bliżej, a miejsce wybiera się wprost na bramce albo w panelu.
- Mechanika i szanse są bez zmian.

### Piłka i popkultura rok po roku

- Kalendarz ma 36 wydarzeń z wyborem i 51 wieści ze świata. Każdy sezon od 1998/99 do 2026/27 ma swoje, w miesiącu, w którym zdarzyły się naprawdę. To nadal aluzje bez nazwisk, klubów i marek.
- Wydarzenie z epoki ma w skrzynce znacznik z miesiącem i rokiem.
- „Kartki z kalendarza” w Historii zbierają wieści i nasze wydarzenia sezon po sezonie.
- Zapis gry bez zmian: kartki powstają z tego, co gra już pamiętała.

### Epoki, technika i wielkie turnieje

- `src/config/epoka.ts`: progi epok, przepisy z rokiem wejścia i liczby turniejów.
- `src/sim/season/zasady.ts` podaje przepisy każdemu meczowi, także klubom AI. `nowyMecz` bez zasad działa jak dotąd.
- Powtórki wideo mają własne losy. Cofnięty gol liczy się w statystykach jak niecelny strzał, a obrona wyjmuje piłkę z siatki.
- `src/sim/season/turniej.ts`: kupon w tygodniach 22-23, wyniki na początku sezonu, mundial 2022 zimą. Historia turniejów w `src/content/turnieje.ts`.
- Wygląd: `src/view3d/reklamy.ts`, krój i buty w `postacie.ts`, piłka w `ozdoby.ts`, moda w `twarz.ts`, pasek wyniku w `style.css`.
- Zapis ma wersję 12. Testy: `tests/szybkie/epoka.test.ts`.
- Przy okazji: wydarzenie z odejściem zawodnika nie zabiera już jedynego bramkarza (wykrył to test 20 sezonów).
- Pomiar na Intel UHD: 97 FPS w B-klasie, 89 na największym stadionie, 62 w ceremonii, 27 wywołań rysowania.

### Poprawki balansu, meczu i początku gry

- Beniaminek utrzymuje się w 57,5% przypadków (było 62,6%): `SWIAT.beniaminek` z -2,6 na -4,4.
- B-klasa odbiega od wzoru z planu o 453 zł (było do 689 zł przy granicy 700 zł), a jej średni wynik o 1060 zł przy granicy 1500 zł.
- Poziom twardy: rywale mocniejsi o 4,4 zamiast 2,3 punktu siły, sponsor 0,85 zamiast 0,88. Automat dochodzi do Ekstraklasy w 23 z 28 karier i jest 14 razy zwalniany. Wcześniej dochodził w 24 z 24, z 2 zwolnieniami.
- Kupon: `zakladSzatni` w `src/sim/season/turniej.ts`. Zapis ma wersję 13, a kupon wrzucony w starszej wersji wraca pusty.
- Komentarze: `src/state/komentarz.ts` tasuje zdania na mecz i nie powtarza żadnego, dopóki ma inne. O faulach jest ich 38, a w meczu jest średnio 26 fauli.
- Powtórka wideo: `src/view3d/monitor.ts` i pole `wideo` w `src/state/transmisja.ts`. Mur i spray: pole `mur` w osi fazy.
- Odsłanianie: tygodnie w `src/config/odslony.ts`, teksty w `src/content/odslony.ts`, reguły w `src/sim/season/odslony.ts`.
- Przy okazji: wstęga akcji nie poszerza już na chwilę strony na telefonie. Testy: `tests/szybkie/odslony.test.ts` i `epoka.test.ts`.
- Pomiar na Intel UHD: 115 FPS w B-klasie, 92 na największym stadionie, 96 w ceremonii, 28 wywołań rysowania.

### Skrót tygodnia, ligi zagraniczne i propozycje pracy

- Skrót: `src/sim/season/skrot.ts`, panel „Co się zmieniło” w `src/ui/skrot.tsx`. Progi w `src/config/zagranica.ts`.
- Ligi: `src/sim/season/zagranica.ts`, nazwy i ludzie w `src/content/zagranica.ts`. `otworzLige` powołuje kluby 81-90, `zamknijLige` sprząta je po wyjeździe.
- Klub zagraniczny ma pole `zagranica`. Tabelę i rywali naszej ligi bierz przez `tabelaKlubu`, `taSamaLiga` i `nazwaLigi`, bo sam `poziom` wskazuje też polską ligę.
- Propozycje: `ofertyPoSezonie` w `src/sim/club/praca.ts`, ekran w `Przelom.tsx`.
- Zapis ma wersję 14. Testy: `tests/szybkie/zagranica.test.ts`, `tests/e2e/zagranica.spec.ts`. Pomiar: `node scripts/zagranica.ts 3`.
- Pomiar: po trzech sezonach siła każdej z ośmiu lig odbiega od wzoru najwyżej o 2,6 punktu, a klub rozsądnego automatu w żadnym kraju nie wpada w długi.

### Życie za granicą, negocjacje i łatwiejszy początek

- Puchar krajowy: `src/sim/season/puchar.ts`. Nazwę i rundę bierz z `nazwaPucharu` i `nazwaRundy`. W starszym zapisie z pracą za granicą puchar rusza od następnego sezonu.
- Negocjacje: `src/sim/club/negocjacje.ts`, liczby w `NEGOCJACJE` (`src/config/zagranica.ts`), ekran w `src/ui/negocjacje.tsx`. Działają latem i przy zimowym telefonie.
- Język, gazeta i klimat: `src/sim/club/jezyk.ts`, `KLIMAT` w konfiguracji, wydarzenia w `src/content/zdarzeniaZagraniczne.ts` (po trzy na kraj i cztery językowe).
- Krajobrazy: `src/view3d/kraje.ts`. Wszystko trafia do siatki wsi, więc nie przybywa wywołań rysowania. Zrzuty i pomiar: `node scripts/zrzuty-krajow.ts`.
- Nauka akcji: `src/content/naukaAkcji.ts`, pola `umieAtak` i `umieObrone` w ustawieniach.
- Zapis ma wersję 15. Testy: `tests/szybkie/miejscowe.test.ts` i dopisane testy w przeglądarce.
- Pomiar na Intel UHD, 1920x1080: 87-109 FPS, 25 wywołań rysowania.
- Automat nie prowadzi rozmów w przerwie, więc wpływ języka na wyniki nie jest zmierzony.

### Spokojniejszy układ ekranów

- Podstrony: `src/ui/podstrony.tsx`. Mają je Klub, Kadra, Taktyka, Trening, Finanse, Sztab, Trener, Historia i Ostatni mecz. Rysuje się tylko otwarta.
- Nową treść dokładaj do istniejącej podstrony, a nie jako kolejny panel pod spodem.
- `Zwijane` zaczyna zwinięte na każdym ekranie. `Panel` nie ma już opcji `zwijany`.
- Testy mieszczenia się na 1280 px i na telefonie przechodzą teraz także przez każdą podstronę (`poPodstronach` w `tests/e2e/pomoc.ts`).
- Liczba okienek i wysokość ekranów: `node scripts/zrzuty-ukladu.ts`. Skrzynka nie ma nic do rozwijania, a starsze wiadomości są na podstronie „Wiadomości”. „Klub” na 1440 px: 4 okienka zamiast 9 i 1554 px zamiast 2607. Na telefonie wysokość jest podobna (2786 px), bo tabela ligi jest teraz otwarta.
- Sprawy do zrobienia: `src/ui/doZrobienia.tsx`. Nową sprawę z innego ekranu dopisz w `zadaniaZEkranow`, a trafi na listę i do menu. Sekcja z decyzją dostaje klasę `czeka` i `Znak`. Zrzuty: `node scripts/zrzuty-zadan.ts`.

### Polowanie na błędy

- `node scripts/polowanie.ts [karier] [sezonów]`: kariery z losowymi, rozsądnymi i złośliwymi akcjami, a co tydzień kontrola spójności stanu (`bledyStanu`). Krótsza wersja działa w długich testach.
- `node scripts/klikacz.ts [adres] [kliknięć] [stan]`: losowe klikanie po ekranach w 15 stanach gry na 1440 i 375 px. Wymaga działającego podglądu. `[stan]` to wyrażenie regularne, więc pracę da się podzielić na kilka procesów. Z czwartym parametrem `niska` klika w meczu 3D. Pomiar: 28 meczów i 1001 kroków bez błędów.
- Stare zapisy: 181 zapisów rozegranych w 15 dawnych wersjach z gita wczytało się i przeszło po 30 tygodni bez błędów. Tego skryptu nie ma w repozytorium.
- `node scripts/polowanieMeczow.ts [karier] [sezonów]`: losowe decyzje w transmisji, a potem porównanie wyniku, karnych i goli z zapisem ligi. Każdy tydzień liczy też po zapisie i wczytaniu. Krótsza wersja działa w długich testach. Pomiar: 2394 mecze, w tym 65 z karnymi i 193 w Europie, bez różnic.
- Testy regresji: `tests/szybkie/bledy.test.ts`. Każdy z 21 nie przechodził na kodzie sprzed poprawek.
- Kariery po 40 sezonów: 6 karier bez błędów, około 45 s każda. Ceny z ekranów zgadzają się z tym, co schodzi z konta (14 rodzajów operacji, w tym transfery, sztab, obóz, budowa, wypożyczenie i pożyczka).
- Puchary i hala: w 84 sezonach drabinki miały właściwą liczbę par, nikt się nie powtarzał i każdy puchar kończył się zwycięzcą.
- Uraz z meczu europejskiego zabiera też ligę w tym samym tygodniu, więc trwa o jeden mecz dłużej niż zapowiedziana liczba tygodni. Masażysta skraca przerwy. Oba przypadki są zamierzone.
- Teksty zdarzeń, także napisy na przyciskach wyborów, przepuszczaj przez `wypelnij`, bo bywają w nich `{z}` i `{z2}`.
- Liczbę z rzeczownikiem pisz przez `ile` z `src/sim/liczby.ts`.

### Prognoza finansów i miejscowe realia

- Prognoza stoi w `src/sim/club/prognoza.ts`, a jej liczby w `src/config/prognoza.ts`. Średni błąd w częściach rocznego przychodu ligi, z sześciu karier po 14 sezonów: w 3. tygodniu 12–15% (było 20–32%), w 8. 10–13% (było 23–24%), w 22. około 3% (było 7%).
- Prognoza nadal jest lekko ostrożna: średnio zapowiada trochę mniej, niż wychodzi. Nie liczy transferów, budowy stadionu, zdarzeń, hali i premii za obietnice dane zarządowi.
- Nowy stały wpływ albo koszt klubu dopisz też do prognozy.
- Za granicą remiza, sołtys, gmina, wójt, powiat i puchar gminny mają odpowiedniki z `src/content/miejscowe.ts`. Zamiana dzieje się w `wiadomosc`, `ksieguj`, `wypelnij` i w komentarzu meczu.
- Tekst z treści gry wyświetlany wprost na ekranie przepuść przez `tutejsze(mojKlub(s).zagranica, …)`. Test w `zagranica.test.ts` pilnuje konferencji i wydarzeń.
- Za granicą rezerwy grają z rezerwami miejscowych klubów.

### „Co, jeśli” przy wydatkach i nawiązania ośmiu krajów

- Podgląd liczy `src/sim/club/coJesli.ts`, a rysuje `src/ui/coJesli.tsx`. Stoi przy ofercie, sprzedaży, nowej umowie, zwolnieniu, rozbudowie, zatrudnieniu w sztabie, obozie, wypożyczeniu, sprzęcie do szatni i sprzedaży juniora. Przy suwaku ceny biletów widać samą prognozę.
- Nowy wydatek z kasy klubu dostaje podgląd jedną linią: `<CoJesli s={s} teraz={-kwota} rocznie={-pensja} />`.
- Treści krajów są w `src/content/nawiazaniaZagraniczne.ts`: po 7 nowych wydarzeń (razem 10 na kraj), 10 sponsorów, 4 transparenty, 5 zdań komentatora, 5 nowych nagłówków (razem 10) i prośba zamiast świniobicia, do tego 65 wieści z prawdziwych lat.
- Wieść ukazuje się tylko w swoim kraju, pod nazwą miejscowej gazety. `rok` to początek sezonu, więc maj 2010 ma `rok: 2009`.
- Umowy ze sponsorami podpisane przed tą zmianą zostają w zapisie z dawną nazwą firmy, aż wygasną.

### Powroty, pożegnania, druga liga za granicą, boiska krajów i paszport

- Dawni zawodnicy: logika w `src/sim/club/dawni.ts`, liczby w `src/config/powroty.ts`, 14 zdarzeń w `src/content/powroty.ts`. `zapamietaj` trzeba wołać przed usunięciem z kadry. Listę widać w Historii, na podstronie Kronika.
- Mecz pożegnalny: `src/sim/club/pozegnanie.ts` i `src/ui/pozegnanie.tsx`. Weteran zgłasza się w 18. tygodniu, brak decyzji do 23. kończy się na kwiatach. Namówiony na pewno zostaje na następny sezon.
- Za granicą kluby mają numery 81–100. Skład lig w tle liczy się rok po roku od 1998 albo od ostatniego wpisu w `skladyLig`, który powstaje przy wyjeździe gracza. O tym, czy liga jest najwyższa lub najniższa, decydują `najwyzszaLiga` i `najnizszaLiga`, nie numer poziomu.
- Ozdoby przy boisku i stroje kibiców krajów: `src/view3d/krajeBlisko.ts`. Mecz w każdym kraju to 24–27 wywołań rysowania.
- Paszport: `src/sim/club/paszport.ts`, `src/content/paszport.ts`, `src/ui/paszport.tsx`. 48 pieczątek i pięć nowych osiągnięć.
- Zapis ma wersję 17. Wzory starej wersji: `zapis-v16` i `zapis-v16-zagranica`.
- Zrzuty: `node scripts/zrzuty-powrotow.ts` i `node scripts/zrzuty-krajow.ts`.

## Uwagi do balansu

- Gdyby decyzje na boisku dawały ludziom za dużo albo za mało, zmień `przesuniecie` i `waga` w `src/config/akcje.ts`.
- Trudność poziomów ustawia `TRUDNOSC` w `src/config/otoczenie.ts`. Najmocniej działa `rywal`: na twardym 3,2 nie zatrzymywało automatu, a 4,4 już tak.
- Finanse B-klasy mają dwie granice, które ciągną w przeciwne strony: różnicę od wzoru (453 z 700 zł) i średni wynik (1060 z 1500 zł). Po zmianie frekwencji, sponsorów lub premii sprawdź obie.
- Losowy automat zawsze kończy rozwiązaniem klubu.

## Do sprawdzenia ręcznie

- Czy podgląd „co, jeśli” pomaga przy ofercie i budowie, czy tylko zajmuje miejsce.
- Czy nawiązania w każdym z ośmiu krajów są czytelne i śmieszne dla kogoś, kto zna ten kraj słabo.
- Czy miejscowe słowa za granicą brzmią naturalnie i bawią, na przykład alkad w Hiszpanii i latarnik w Norwegii.
- Czy prognoza finansów z dodatkowymi pozycjami jest nadal czytelna na telefonie.
- Czy interwencje bramkarzy i lot piłki wyglądają naturalnie w pełnym tempie i czy wybór linii obrony czuć w meczu.
- Czy ruch napastników wzdłuż linii obrony wygląda naturalnie, a trzy spalone na mecz nie nudzą.
- Czy zwinięte części i podstrony nie ukrywają czegoś, czego szukasz co tydzień, i czy ich podział jest oczywisty.
- Czy karty w kadrze czyta się wygodniej niż dawną tabelę.
- Czy konferencje bawią, czy pięć na sezon to dobra liczba i czy widać, czym ryzykuje obietnica, a czym zaczepka.
- Czy decyzje na boisku wciągają, czy pięć na mecz to dobra liczba i czy bez procentów wiadomo, co jest dobrym wyborem.
- Czy celowanie palcem na prawdziwym telefonie jest wygodne.
- Czy prośby o wolne są prawdziwym dylematem i czy nie przychodzą za często.
- Czy ktoś w ogóle wybierze prywatne auta i czy zagubiony zawodnik bawi, a nie złości.
- Czy z dziennika asystenta da się wyczuć, kiedy go słuchać.
- Czy zwody, woleje i auty wyglądają naturalnie w ruchu.
- Czy ceremonia cieszy także za piątym razem.
- Czy pomysły prezesa bawią i czy wybory co trzy sezony to nie za rzadko.
- Czy z zachowania rozmówcy da się odgadnąć, co na niego działa.
- Czy drugi pasek przycisków w meczu nie przytłacza, zwłaszcza na telefonie.
- Czy diagnozę po porażce da się wyczytać z raportu bez zgadywania.
- Czy herby, zachód słońca, mgła i kałuże podobają się na żywo.
- Czy nowy ciemny wygląd jest czytelny na Twoim monitorze, także przy największym tekście.
- Czy wybór przy karnych jest ciekawy, a nie zgadywany, i czy nie przerywa meczu za często.
- Czy oglądanie meczu w hali bawi i czy style rywali są zrozumiałe.
- Czy zmiany we wsi widać i czy tempo (najwyżej jedno miejsce na pół roku) nie jest za wolne.
- Czy propozycje po sezonie kuszą, czy praca za granicą bawi dłużej niż sezon i czy skrót tygodnia czyta się co tydzień.
- Czy poziom twardy po podniesieniu jest dla ludzi wyzwaniem, a nie karą.
- Czy ekrany odsłaniają się w dobrym tempie i czy scena przy monitorze nie nudzi za piątym razem.
- Czy odprawa jest ciekawą decyzją, a nie obowiązkiem, i czy historie zawodników nie powtarzają się za często.
- Gra na prawdziwym telefonie: wygoda dotyku, płynność meczu 3D i zużycie baterii. Testy szły tylko w Edge udającym telefon.
- Czy powracający rywal i obozy bawią, a nie nużą po kilku sezonach.
- Czy zadania zawodników są zrozumiałe bez tłumaczenia i czy „pasuje średnio” zniechęca do złego wyboru.
- Czy kluczowe chwile nie przerywają meczu za często i czy powołania do reprezentacji nie zaśmiecają wiadomości.
- Czy poziomy trudności czuć tak samo, jak pokazuje automat, i czy żądania zarządu nie wyskakują za często.
- Test z 3 osobami: czy rozumieją grę bez pomocy i czy chcą grać dalej.
- Pięć meczów z rzędu oglądanych przez człowieka.
- Dźwięk na słuch.
- Celowanie palcem na prawdziwym telefonie.
- Czy zbliżenie i drgania kamery nie męczą po kilku meczach i czy fala oraz szaliki dobrze wyglądają w ruchu.
- Czy bariera językowa za granicą nie psuje rozmów w przerwie na zbyt długo.
- Czy nauka pierwszej akcji wystarcza komuś, kto nigdy nie grał.
- Czy powroty dawnych zawodników zdarzają się w dobrym rytmie i czy czuć, że pamiętają sposób rozstania.
- Czy mecz pożegnalny wzrusza i śmieszy, a wybór gości nie jest oczywisty.
- Czy walka o awans z drugiej ligi za granicą wciąga na kilka sezonów.
- Firefox i Safari. Testy szły tylko w Edge.

**Znane błędy:** brak znanych.
**Następny krok:** testy ręczne. Partia z rozdziału 18.1 PLAN.md, partia wyglądowa i sześć nowości klubowych są zrobione. Bez terminu zostają edytory z 18.2. Nie zaczynaj ich bez wyraźnej prośby.

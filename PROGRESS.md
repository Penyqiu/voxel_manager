# Postęp prac

**Zacznij od:** `PLAN.md`, potem ten plik.

Wszystkie 20 etapów jest gotowych. Wersja do publikacji powstaje w `dist/` po `npm run build`. Kod jest w publicznym repozytorium, a gra działa pod adresem https://penyqiu.github.io/voxel_manager/. Publikuje ją CI po każdym pushu na `main`.

## Zmierzone

| Co | Cel | Wynik |
|---|---|---|
| Mecz 3D 1080p, Intel UHD, stadiony 0, 5, 7 | 60 FPS | średnio 123 (stadion 0) i 104 (stadion 7), z pełną wsią. Stadion 5 dawniej 113 |
| Turniej w hali 3D 1080p, Intel UHD | 60 FPS | średnio 156, 9 wywołań rysowania |
| Mecz 3D 1080p, RTX 2080 Super Max-Q, stadiony 0, 7 | 60 FPS | średnio 240, 240 |
| Wywołania rysowania | poniżej 100 | 19 |
| Kolejka 40 meczów w workerze (Edge) | poniżej 1 s | mediana 16 ms, najdłuższa 37 ms |
| Start do menu | poniżej 3 s | do 0,24 s, serwer lokalny |
| Zapis po 10 sezonach | poniżej 10 MB | 1,61 MB |
| Pamięć po 5 i 20 wejściach w mecz | do 5 MB więcej | 10,5 i 11,6 MB |
| Rozsądny automat w Ekstraklasie w 10-20 sezonów | co najmniej 25 z 50 | 50 z 50, w tym dwa razy już w 9 |
| Losowy automat w Ekstraklasie | poniżej 5% | 0 z 50 |
| Utrzymanie beniaminka | 35-65% | 63,9% |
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

Dobrana taktyka na trenera rywala daje o 1-4 punkty procentowe więcej niż ustawienie neutralne. Pełne wyćwiczenie stałych fragmentów daje około 1,5 punktu, a warianty różnią się o mniej niż 1.

Tabela okrzyków jest sprzed drugiej partii nowości:

| Okrzyk, punkty w % (8000 prób) | cały mecz | od 70. minuty przy -1 | przy 0 | przy +1 |
|---|---|---|---|---|
| bez okrzyku | 49,7 | 14,7 | 50,3 | 85,8 |
| Do przodu! | 48,4 | **16,2** | 49,8 | 83,7 |
| Faulować! | 49,9 | 14,9 | **51,9** | 87,8 |
| Na czas! | 49,4 | 12,0 | 50,3 | **88,3** |

## Uwagi do balansu

- Trudność poziomów ustawia `TRUDNOSC` w `src/config/otoczenie.ts`. Najmocniej działa `rywal`: na twardym zmiana z 2 na 2,5 zauważalnie zmniejsza liczbę awansów do Ekstraklasy.
- B-klasa odbiega od wzoru finansów z planu o 689 zł na sezon przy granicy 700 zł. Po zmianie frekwencji lub premii sprawdź to najpierw.
- Losowy automat zawsze kończy rozwiązaniem klubu.
- Komentarz ma po kilka wariantów na zdarzenie, więc przy faulach się powtarza.

## Do sprawdzenia ręcznie

- Czy nowy ciemny wygląd jest czytelny na Twoim monitorze, także przy największym tekście.
- Czy wybór przy karnych jest ciekawy, a nie zgadywany, i czy nie przerywa meczu za często.
- Czy oglądanie meczu w hali bawi i czy style rywali są zrozumiałe.
- Czy zmiany we wsi widać i czy tempo (najwyżej jedno miejsce na pół roku) nie jest za wolne.
- Czy poziom twardy nie jest dla ludzi za łatwy.
- Czy odprawa jest ciekawą decyzją, a nie obowiązkiem, i czy historie zawodników nie powtarzają się za często.
- Gra na prawdziwym telefonie: wygoda dotyku, płynność meczu 3D i zużycie baterii. Testy szły tylko w Edge udającym telefon.
- Czy powracający rywal i obozy bawią, a nie nużą po kilku sezonach.
- Czy zadania zawodników są zrozumiałe bez tłumaczenia i czy „pasuje średnio” zniechęca do złego wyboru.
- Czy kluczowe chwile nie przerywają meczu za często i czy powołania do reprezentacji nie zaśmiecają wiadomości.
- Czy poziomy trudności czuć tak samo, jak pokazuje automat, i czy żądania zarządu nie wyskakują za często.
- Test z 3 osobami: czy rozumieją grę bez pomocy i czy chcą grać dalej.
- Pięć meczów z rzędu oglądanych przez człowieka.
- Dźwięk na słuch.
- Firefox i Safari. Testy szły tylko w Edge.

**Znane błędy:** brak znanych.
**Następny krok:** testy ręczne. Partia z rozdziału 18.1 PLAN.md jest zrobiona. Bez terminu zostają edytory z 18.2. Nie zaczynaj ich bez wyraźnej prośby.

# Postęp prac

**Zacznij od:** `PLAN.md`, potem ten plik.

Wszystkie 20 etapów jest gotowych. Wersja do publikacji powstaje w `dist/` po `npm run build`. Kod jest w publicznym repozytorium, sama gra nie jest nigdzie wystawiona.

## Zmierzone

| Co | Cel | Wynik |
|---|---|---|
| Mecz 3D 1080p, Intel UHD, stadiony 0, 5, 7 | 60 FPS | średnio 117, 113, 100 |
| Mecz 3D 1080p, RTX 2080 Super Max-Q, stadiony 0, 7 | 60 FPS | średnio 240, 222 |
| Wywołania rysowania | poniżej 100 | 18 |
| Kolejka 40 meczów w workerze (Edge) | poniżej 1 s | mediana 16 ms, najdłuższa 37 ms |
| Start do menu | poniżej 3 s | do 0,24 s, serwer lokalny |
| Zapis po 10 sezonach | poniżej 10 MB | 1,60 MB |
| Pamięć po 5 i 20 wejściach w mecz | bez wzrostu | 9,5 i 10,4 MB |
| Rozsądny automat w Ekstraklasie w 10-20 sezonów | co najmniej 25 z 50 | 45 z 50 |
| Losowy automat w Ekstraklasie | poniżej 5% | 0 z 50 |
| Utrzymanie beniaminka | 35-65% | 61,5% |
| Odchylenie siły ligi przez 100 sezonów | poniżej 5 | 2,91 |
| Wynik klubu na poziomach 7-1 | 0-15% przychodu | 10,8-13,4% |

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
| spokojny | 36, w tym 3 szybciej niż w 10 | 0 | 7 |
| zwykły | 34 | 5 | 22 |
| twardy | 19 | 30 | 34 |

Tabela poziomów trudności jest z wersji z pucharami i rynkiem trenerów, ale bez zadań zawodników.

- Nawiązania do kultowych scen, afer i popkultury: teksty w `src/content/nawiazania.ts`, liczby afery w `AFERA` w `src/config/otoczenie.ts`. Zapis ma wersję 4, starsze przechodzą migrację.
- Korupcja się nie opłaca: po 12 sezonach (28 karier) automat uczciwy jest średnio na poziomie 3,3 ligi, a biorący każdą okazję na 4,3, ze zwolnieniami 0,25 i 0,54 na karierę.

- Siedem nowości po nawiązaniach: puchary zagraniczne, kluczowe chwile meczu, rynek trenerów, odwet rywali, wypożyczenia z udziałem w następnej sprzedaży, reprezentacja i trzy wyzwania na start. Liczby są w `src/config/kariera.ts`, teksty w `src/content/kariera.ts` i `src/content/momenty.ts`. Zapis ma wersję 5, starsze przechodzą migrację.

| Wyzwanie, rozsądny automat, wygrane z 40 | spokojny | zwykły | twardy | losowy automat |
|---|---|---|---|---|
| Komornik u bram | 22 | 17 | 11 | 1 |
| Minus dziewięć | 35 | 26 | 20 | 0 |
| Tylko swoi | 31 | 22 | 11 | 0 |

- Puchary zagraniczne: najlepszy klub Ekstraklasy wychodzi z grupy w 21-27 z 40 prób i zdobywa puchar w 5-7. Klub mocniejszy o 4 punkty zdobywa go w 12-13. Nagrody to 12-28% rocznego przychodu.
- Kluczowe chwile: średnio 2,6 na mecz. Odpowiedzi na tę samą chwilę różnią się o najwyżej 2 punkty procentowe, w granicach błędu pomiaru, więc żadna nie jest zawsze najlepsza.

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
- B-klasa odbiega od wzoru finansów z planu o 671 zł na sezon przy granicy 700 zł. Po zmianie frekwencji lub premii sprawdź to najpierw.
- Losowy automat zawsze kończy rozwiązaniem klubu.
- Komentarz ma po kilka wariantów na zdarzenie, więc przy faulach się powtarza.

## Do sprawdzenia ręcznie

- Czy poziomy trudności czuć tak samo, jak pokazuje automat, i czy żądania zarządu nie wyskakują za często.
- Test z 3 osobami: czy rozumieją grę bez pomocy i czy chcą grać dalej.
- Pięć meczów z rzędu oglądanych przez człowieka.
- Dźwięk na słuch.
- Firefox i Safari. Testy szły tylko w Edge.

**Znane błędy:** brak znanych.
**Następny krok:** testy ręczne, potem publikacja `dist/`.

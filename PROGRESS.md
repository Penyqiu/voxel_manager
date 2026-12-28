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
| Zapis po 10 sezonach | poniżej 10 MB | 1,54 MB |
| Pamięć po 5 i 20 wejściach w mecz | bez wzrostu | 8,9 i 9,7 MB |
| Rozsądny automat w Ekstraklasie w 10-20 sezonów | co najmniej 25 z 50 | 30 z 50 |
| Losowy automat w Ekstraklasie | poniżej 5% | 0 z 50 |
| Utrzymanie beniaminka | 35-65% | 60,9% |
| Odchylenie siły ligi przez 100 sezonów | poniżej 5 | 3,17 |
| Wynik klubu na poziomach 7-1 | 0-15% przychodu | 11,6-13,5% |

Sprzęt: i7-10875H, 16 GB RAM, Windows 11.

## Po wersji 1.0

- Kolizje zawodników (`src/view3d/ciala.ts`) i ragdoll przy faulach (`src/view3d/ragdoll.ts`). Liczby w `src/config/widok3d.ts`.
- Przy faulu winny naprawdę dobiega do rywala. Wcześniej w połowie fauli był dalej niż 2,5 m.
- Płynność na Intel UHD bez zmian: 117 FPS na stadionie 0 i 101 na stadionie 7.

- Siedem nowości w rozgrywce: rozmowa w przerwie, okrzyki, charaktery i relacje, derby, puchar gminny z karnymi, juniorzy, rozwój trenera. Decyzje są w rozdziale 17 planu.
- Zapis ma wersję 2. Stare zapisy przechodzą migrację: puchar rusza w nich od następnego sezonu, a za każdy skończony sezon trener dostaje punkt.
- Po nowościach rozsądny automat dochodzi do Ekstraklasy w 48 z 50 prób (wcześniej 30), najszybciej w 11 sezonów. Losowy nadal w 0 z 50.
- Pozostałe liczby w tabeli są sprzed nowości. Długie testy pilnują ich progów i przechodzą. Płynności 3D nie mierzono ponownie.

| Okrzyk, punkty w % (8000 prób) | cały mecz | od 70. minuty przy -1 | przy 0 | przy +1 |
|---|---|---|---|---|
| bez okrzyku | 49,7 | 14,7 | 50,3 | 85,8 |
| Do przodu! | 48,4 | **16,2** | 49,8 | 83,7 |
| Faulować! | 49,9 | 14,9 | **51,9** | 87,8 |
| Na czas! | 49,4 | 12,0 | 50,3 | **88,3** |

## Uwagi do balansu

- Gra jest dla rozsądnego gracza łatwiejsza niż w wersji 1.0. Jeśli okaże się za łatwa, zacznij od `TRENER` i `PUCHAR` w `src/config/klub.ts` oraz `JUNIORZY` w `src/config/zawodnicy.ts`.
- B-klasa odbiega od wzoru finansów z planu o 683 zł na sezon przy granicy 700 zł. Po zmianie frekwencji lub premii sprawdź to najpierw.
- Losowy automat zawsze kończy rozwiązaniem klubu.
- Komentarz ma po kilka wariantów na zdarzenie, więc przy faulach się powtarza.

## Do sprawdzenia ręcznie

- Test z 3 osobami: czy rozumieją grę bez pomocy i czy chcą grać dalej.
- Pięć meczów z rzędu oglądanych przez człowieka.
- Dźwięk na słuch.
- Firefox i Safari. Testy szły tylko w Edge.

**Znane błędy:** brak znanych.
**Następny krok:** testy ręczne, potem publikacja `dist/`.

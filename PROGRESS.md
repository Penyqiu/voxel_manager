# Postęp prac

**Zacznij od:** `PLAN.md`, potem ten plik.

Wszystkie 20 etapów jest gotowych. Wersja do publikacji powstaje w `dist/` po `npm run build`. Nic nie zostało opublikowane.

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

## Uwagi do balansu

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

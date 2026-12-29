# B-klasa

Voxelowa gra menedżerska o polskiej piłce z końca lat 90. Prowadzisz klub od B-klasy do mistrzostwa Polski.
Osiem lig, osiemdziesiąt zmyślonych klubów, mecze w 3D albo jako relacja tekstowa. Gra działa w przeglądarce i nie wysyła niczego do sieci.

**Zagraj:** https://penyqiu.github.io/voxel_manager/

## Uruchomienie

Potrzebny jest [Node.js](https://nodejs.org) w wersji 22.18 lub nowszej.

```
npm ci
npm run build
npm run preview
```

Otwórz adres, który wypisze ostatnie polecenie (zwykle `http://localhost:4173`).
Do pracy nad kodem zamiast dwóch ostatnich poleceń użyj `npm run dev`.

## Sterowanie meczem

| Klawisz | Działanie |
|---|---|
| Spacja lub P | pauza |
| 1, 2, 4 | prędkość |
| S | pominięcie powtórki lub spokojnego fragmentu |
| K | kamera |

Okrzyki z ławki oraz rozmowy z sędzią i ławką rywala są nad paskiem sterowania. W przerwie, w kluczowych chwilach i przy karnych gra staje i czeka na decyzję.
W kluczowych akcjach wybierasz zagranie i celujesz, przeciągając po boisku od piłki. Z klawiatury: strzałki w bok zmieniają kierunek, w górę i w dół moc. Decyzje na boisku można wyłączyć w ustawieniach.
Resztę gry obsługuje się myszą albo klawiszami Tab i Enter.

Na telefonie i tablecie menu jest na dole ekranu, a paski z okrzykami i sterowaniem meczem przewija się palcem w bok. Skład zmieniasz, dotykając dwóch miejsc po kolei.

## Zapisy

Zapisy są w pamięci przeglądarki (IndexedDB): trzy miejsca, autozapis i poprzedni autozapis.
Wyczyszczenie danych przeglądarki je usuwa, dlatego ważną karierę wyeksportuj do pliku na ekranie „Zapisy”.

## Testy

| Polecenie | Co robi | Czas |
|---|---|---|
| `npm run sprawdz` | typy, lint i szybkie testy | około 1 min |
| `npm run test:dlugie` | 100 sezonów świata, 50 karier, finanse | około 3 min |
| `npm run test:e2e` | testy w Edge na zbudowanej grze | około 1,5 min |

Testy w przeglądarce używają zainstalowanego Edge. Dla Chrome ustaw `PRZEGLADARKA=chrome`. Przed nimi zamknij `npm run preview`, bo Vite nie uruchamia dwóch podglądów naraz.

## Skrypty

Uruchamiane przez `node scripts/<nazwa>.ts`:

- `balans-meczu`, `balans-lawki`, `balans-otoczenia`, `kariery`, `stabilnosc`, `proby`: liczby balansu,
- `balans-zadan`: zysk z zadań zawodników zależnie od dopasowania,
- `balans-kariery` z dopiskiem `momenty`, `wyzwania` albo `europa`: pomiary chwil meczowych, wyzwań i pucharów zagranicznych,
- `balans-warsztatu`: zysk i strata z odprawy oraz kara za ciągle to samo ustawienie,
- `balans-sezonu`: ostrość gry przy każdym sędzim i styl gry na każdej murawie,
- `balans-akcji`: decyzje na boisku u gracza grającego na ślepo, zwykłego i idealnego,
- `balans-rzutow`: karne i wolne na ślepo i z czytaniem rywala,
- `balans-hali`: ile daje dobór piątki i stylu w turnieju w hali,
- `balans-zarzadu`: rozmowy przy ławce, stół negocjacji i diagnozy po porażce,
- `zwroty`: czy zawodnicy kopią w stronę, w którą patrzą,
- `ligi`: podgląd wygenerowanego świata,
- `wydajnosc`, `pomiar-gry`: płynność 3D, start i czas kolejki,
- `zrzuty`, `zrzuty-mecz`, `zrzuty-przelomy`, `zrzuty-upadek`, `zrzuty-nowosci`, `zrzuty-otoczenia`, `zrzuty-wygladu`, `zrzuty-nawiazania`, `zrzuty-kariera`, `zrzuty-warsztat`, `zrzuty-sezonu`, `zrzuty-telefon`, `zrzuty-biurko`, `zrzuty-karne`, `zrzuty-okolicy`, `zrzuty-oprawy`, `zrzuty-zarzadu`, `zrzuty-szatni`, `zrzuty-akcji`: zrzuty ekranu do folderu `zrzuty/`.

## Publikacja

`npm run build` tworzy w `dist/` zwykłą stronę statyczną. Wystarczy wgrać ten folder na dowolny hosting, także do podkatalogu.

Po każdym pushu na `main` GitHub Actions uruchamia testy i, jeśli przejdą, publikuje grę na GitHub Pages.

## Układ kodu

`src/config` to liczby balansu, `src/content` teksty, `src/sim` symulacja bez Reacta i 3D, `src/state` stan gry, `src/ui` ekrany, `src/view3d` mecz w 3D.
Plan i decyzje są w [PLAN.md](PLAN.md), stan prac w [PROGRESS.md](PROGRESS.md), źródła w [CREDITS.md](CREDITS.md).

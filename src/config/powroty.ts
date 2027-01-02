/** Dawni zawodnicy: kogo pamiętamy i co o nas myślą, od -100 do 100. */
export const POWROTY = {
  /** Tyle meczów ligowych u nas wystarczy, żeby się zapisać w pamięci. Wychowankowie nie potrzebują żadnego. */
  odMeczow: 12,
  najwyzej: 30,
  /** Od tylu punktów wspomina nas dobrze albo źle. */
  cieplo: 15, zimno: -15,
  /** Uczucie na do widzenia: nastrój, staż i sposób rozstania. */
  morale: 0.5, naMecze: 8, stazNajwyzej: 15, wychowanek: 8, kapitan: 6, ulubieniec: 6, zawiedziony: -12,
  rozstanie: { zwolniony: -28, sprzedany: -4, umowa: -6, koniec: 12, odszedl: 0, pozegnany: 45 },
  /** Sprzedaż tego, kto sam chciał odejść, to przysługa. */
  puszczony: 18,
  /** Od tego wieku dawny zawodnik może być trenerem. */
  trenerOd: 30,
  /** Szansa na zdarzenie z dawnym zawodnikiem: w tygodniu meczu z jego klubem i w każdym innym. */
  szansaRywal: 0.55, szansa: 0.05,
  /** Ten sam człowiek nie wraca częściej niż co tyle tygodni. */
  odstep: 20,
  /** Mecz przeciwko nam: rozżalony gra z zadrą, a gol dawnego ulubieńca boli mniej. */
  zadra: 14, golCieply: 1, golZimny: -3,
} as const;

/** Mecz pożegnalny weterana. */
export const POZEGNANIE = {
  /** Tydzień, w którym weteran przychodzi porozmawiać, i ostatni tydzień na decyzję. */
  tydzien: 18, doTygodnia: 23,
  odWieku: 31, odMeczow: 20,
  /** Szansa, że to już koniec, rosnąca z każdym rokiem, i szansa, że da się go namówić na jeszcze jeden sezon. */
  szansa: 0.55, naRok: 0.15, namowa: 0.35,
  /** Liczba życzliwych dawnych zawodników potrzebna do zaproszenia starej paczki. */
  dawnych: 3,
  /** Mnożnik frekwencji, koszt dla B-klasy oraz skutki. `burda` to szansa na awanturę. */
  goscie: {
    dawni: { frekwencja: 1.3, koszt: 250, morale: 8, kibice: 5, burda: 0 },
    rywal: { frekwencja: 1.7, koszt: 300, morale: 4, kibice: 4, burda: 0.25 },
    gwiazdy: { frekwencja: 2.2, koszt: 600, morale: 5, kibice: 6, burda: 0 },
  },
  prezenty: {
    zegarek: { koszt: 120, morale: 2, kibice: 1, uczucie: 10 },
    numer: { koszt: 0, morale: 1, kibice: 5, uczucie: 15 },
    posada: { koszt: 0, morale: 4, kibice: 2, uczucie: 25 },
  },
  burda: { kibice: -4, koszt: 200 },
  /** Bez meczu: uścisk dłoni i kwiaty. */
  skromnie: { morale: -2, uczucie: -5 },
  /** Średnia liczba goli każdej strony i szansa, że ostatniego strzeli bohater. */
  gole: 4, ostatni: 0.8,
  /** Bilety na taki mecz są tańsze niż na ligę. */
  bilet: 0.25,
} as const;

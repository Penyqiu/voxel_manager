/** Liczby zmierzone w symulowanych karierach. Służą tylko prognozie finansów i niczego w grze nie zmieniają. */
export const PROGNOZA = {
  /** Szansa wygranej zależy od różnicy siły: krzywa logistyczna, osobno u siebie i na wyjeździe. */
  wygrana: { dom: -0.1, wyjazd: -0.75, naPunkt: 0.135 },
  /** Jaka część meczów bez wygranej kończy się remisem. */
  remis: 0.4,
  /** Tyle umownych wygranych waży przewidywanie z siły, zanim zastąpią je prawdziwe wyniki. */
  ostroznosc: 4,
  /** Granice poprawki za to, że drużyna gra lepiej albo gorzej, niż wynika z siły. */
  poprawka: [0.6, 1.5] as const,
  /** Od tylu rozegranych kolejek miejsce w tabeli coś znaczy. */
  kolejekDoMiejsca: 5,
  /** Tyle prób pogody daje przeciętną frekwencję w danym tygodniu. */
  probPogody: 12,
};

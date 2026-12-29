/**
 * Karne i wolne z wyborem gracza. Trafienie w stronę bramkarza zabiera dwa razy tyle, ile daje każda z pozostałych,
 * więc strzały na ślepo mają dokładnie taką skuteczność jak bez wyboru.
 */
export const RZUTY = {
  /** Zysk na szansie gola, gdy bramkarz rzuci się gdzie indziej. Kolejno: pewnie, mocno, podcinka. */
  stawka: [0.07, 0.04, 0.11] as const,
  /** Tyle samo, gdy to nasz bramkarz wybiera stronę. */
  obrona: 0.11,
  /** Sposób pasujący do strzelca: premia za punkt różnicy między strzałem a techniką. */
  cecha: 0.001,
  cechaMax: 0.015,
  /** Jak często bramkarz i strzelec wybierają ulubioną, drugą i najrzadszą stronę. */
  nawyk: [0.5, 0.3, 0.2] as const,
  /** Wolny jest dużo trudniejszy, więc wybór działa na niego względem szansy, a nie w punktach. */
  wolny: 3,
  /** O tyle wolnych w meczu gra pyta trenera. */
  wolnychWMeczu: 2,
};

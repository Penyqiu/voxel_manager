/** Gra bramkarza na obrazie, w metrach. Wynik strzału zna już silnik. */
export const BRAMKARZ = {
  ustawienie: {
    /** Odległość od środka bramki przy bliskiej piłce i jej przyrost z kwadratem odległości piłki. */
    przyLinii: 1.2, zDystansem: 0.0013, najwyzej: 13, wBok: 2.4,
    /** Sam na sam wychodzi, żeby zmniejszyć kąt: jaka część drogi do piłki i najwyżej tyle metrów. */
    samNaSam: 0.25, najdalejSam: 4.5, pilkaOd: 24, korytarz: 3,
  },
  rzut: {
    /** Od stóp do wyciągniętych dłoni, wyskok w rzucie i odległość, od której trzeba się rzucić, krok w tył i piłka przed tułowiem. */
    zasieg: 3.1, wyskok: 0.45, odKiedy: 1.1, cofa: 0.9, przedSoba: 0.65,
  },
  /** O tyle nie sięga przy golu i jak często rzuca się w złą stronę albo za późno. */
  mija: 0.9, zlaStrona: 0.15,
  /** Strzał, którego nie dało się złapać w rzucie, odbija przed siebie. */
  odbija: 0.35,
  /** Jak często wychodzi do dośrodkowania, które nie kończy się strzałem. */
  dosrodkowanie: 0.35,
  /** Wysokość piłki w rękach. */
  wRekach: 1.9,
};

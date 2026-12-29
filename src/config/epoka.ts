import type { Poziom } from '../sim/model/typy.ts';

/** Wygląd: lata 90., początek wieku, lata 10. i dziś. */
export type Epoka = 0 | 1 | 2 | 3;
const PROGI = [2004, 2012, 2019] as const;
export const epoka = (rok: number): Epoka => PROGI.filter((p) => rok >= p).length as Epoka;

/** Przepisy i technika wchodzą w tym sezonie, w którym weszły naprawdę. */
export const PRZEPISY = {
  zmian: { dawniej: 3, od: 2020, teraz: 5 },
  /** Pianka: mur stoi tam, gdzie powinien, więc wolny jest groźniejszy. */
  pianka: { od: 2014, gol: 1.12 },
  /** Powtórki tylko w Ekstraklasie i w Europie. Część goli znika, a część zablokowanych strzałów okazuje się ręką. */
  wideo: { od: 2017, poziom: 1 as Poziom, cofa: 0.05, reka: 0.03 },
  /** Program do analizy: trafna diagnoza daje więcej, a chybiona bardziej myli. */
  analiza: { od: 2010, mnoznik: 1.5 },
} as const;

export const TURNIEJ = {
  /** Kupon przyjmujemy pod koniec sezonu, a wyniki są po przerwie letniej. Mundial 2022 był zimą. */
  lato: { od: 22, do: 23 }, zima: { rok: 2022, od: 9, do: 10, wyniki: 13 },
  /** Nagrody za zero, jeden, dwa i trzy trafienia. Portfel w procentach rocznej pensji. */
  morale: [0, 1, 2, 5] as const, portfel: [0, 0, 1, 3] as const,
  kadrowicz: { szansa: 0.85, kondycja: -15, uraz: 0.06, morale: 6, zaRunde: 3 },
  polskaWFinalach: 0.6,
  /** Zakład szatni: od jakiego wieku liczy się doświadczenie i jak często kadrowicz siedzi na ławce, gra albo strzela gola. */
  zaklad: { wiek: 14, wystep: { BR: [5, 5, 0], OB: [3, 6, 1.5], PO: [3, 5, 3], NA: [3, 4, 4] } as const },
};

import type { Gadzet, MiejsceWsi, Poziom, StylHali } from '../sim/model/typy.ts';

/** Liczby szatnianych zakupów, wsi i turnieju w hali. Kwoty podane są dla B-klasy i skalują się z ligą. */

export const GADZETY_KOSZT: Record<Gadzet, number> = { grill: 110, glosnik: 150, ekspres: 190, stol: 240, autokar: 420 };
export const GADZETY = {
  /** Najwyżej jeden zakup na tyle tygodni. */
  coTygodni: 4,
  /** Część ceny za naprawę. */
  naprawa: 0.35,
  /** Tygodniowa szansa, że coś zepsuje się samo, i część zdarzeń, które dotyczą sprzętu. */
  awaria: 0.012, zdarzenie: 0.2,
  /** Grill co tydzień, głośnik po wygranej, ekspres co tydzień, autokar po wyjeździe, stół w każdym meczu. */
  morale: 0.3, poWygranej: 1, kondycja: 1.5, poWyjezdzie: 4, sila: 0.15,
};

export const WIES = {
  /** Od ilu miejsc zaczyna się w lidze danego poziomu. */
  start: { 8: 0, 7: 1, 6: 2, 5: 3, 4: 3, 3: 4, 2: 4, 1: 5 } as Record<Poziom, number>,
  /** Po tylu sezonach z tym samym trenerem przybywa miejsce. */
  lata: [3, 7],
  /** Miejsce w tabeli, które cieszy wieś, i takie, które ją martwi. */
  gora: 3, dol: 9,
  /** Tygodnie, w których wieś się zmienia: po sezonie i zimą. */
  przeglad: [1, 12] as readonly number[],
};
export const MIEJSCE_WSI: Record<MiejsceWsi, { kibice?: number; sponsor?: number; juniorzy?: number }> = {
  przystanek: { kibice: 0.015 }, sklep: { sponsor: 0.02 }, plac: { juniorzy: 0.04 }, droga: { kibice: 0.015 }, mural: { kibice: 0.01, juniorzy: 0.01 },
};

export const HALA = {
  /** Jedyny zimowy tydzień bez pucharu gminnego. */
  tydzien: 14,
  /** Ilu rywali bierzemy z własnej ligi; reszta jest z sąsiedniej. */
  zLigi: 6,
  lawka: 3,
  /** Sekundy meczu: połowa i jedno zagranie. */
  polowa: 300, zagranie: [5, 12] as const,
  /** Szansa celnego podania, strzału i gola oraz wpływ jednego punktu różnicy. */
  podanie: 0.76, podanieZaPunkt: 0.008, strzal: 0.4, gol: 0.32, golZaPunkt: 0.0055, bramkarz: 0.004,
  /** Co dzieje się z niecelnym strzałem: łapie bramkarz, odbija banda, reszta to strata. */
  lapie: 0.55, zBandy: 0.6,
  /** Styl, który pokonuje styl rywala, daje tyle punktów. */
  przewaga: 5,
  pokonuje: { klepka: 'kontra', kontra: 'pressing', pressing: 'klepka' } as Record<StylHali, StylHali>,
  /** Zmęczenie w trakcie meczu i zmiany w locie. */
  ubytek: 1.6, odpoczynek: 2.4, zmiana: 72, swiezy: 90, najslabiej: 0.82,
  /** Kondycja po meczu: grający i ławka. Szansa drobnego urazu na osobę i mecz. */
  kondycja: [9, 5] as const, uraz: 0.007, tygodnie: [1, 2] as const,
  karne: 0.62,
  /** Nagrody: grupa, półfinał, finał, zwycięstwo. */
  nagrody: [0, 100, 250, 600] as const, morale: [-1, 1, 3, 6] as const, kibice: [0, 1, 3, 6] as const,
  strzelec: 5,
  /** Rozwój juniora za jeden mecz, w tygodniach treningu. */
  junior: 0.5,
};

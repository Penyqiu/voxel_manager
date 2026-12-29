import type { Atrakcja, Diagnoza, KtoWRezerwach, RozmowaLawki, RuchPrzyStole, TypPrezesa, TypRozmowcy } from '../sim/model/typy.ts';

/** Liczby prezesów, stołu negocjacji, rezerw, organizacji meczu, ławki i analizy. Kwoty są dla B-klasy i skalują się z ligą. */

export const PREZES = {
  /** Wybory co tyle sezonów, a głosowanie w tym tygodniu lata. */
  kadencja: 3, glosowanie: 2,
  /** Waga urzędującego i poparcia trenera przy wagach zwykłego kandydata równych 1. */
  urzedujacy: 1.3, poparcie: 0.9,
  /** Zaufanie nowego zarządu, gdy trener poparł zwycięzcę albo jego rywala. */
  trafione: 10, chybione: -10,
  /** Część zwykłych zdarzeń, którą zastępują pomysły prezesa. */
  zdarzenie: 0.22,
};
/** Co prezes daje i zabiera w każdym tygodniu. `utrzymanie` i `sponsor` to część rocznej kwoty. */
export const WPLYW_PREZESA: Record<TypPrezesa, { zaufanie?: number; doZaufania?: number; morale?: number; kibice?: number; reputacja?: number; utrzymanie?: number; sponsor?: number; poMeczu?: number; stol?: number }> = {
  wujek: { zaufanie: 0.4, doZaufania: 55 },
  skapy: { utrzymanie: 0.08, morale: -0.2 },
  wizjoner: { reputacja: 0.12, zaufanie: -0.15 },
  kibic: { kibice: 0.25, poMeczu: 1.5 },
  handlowiec: { sponsor: 0.03, stol: 0.08, kibice: -0.1 },
};

export const STOL = {
  rund: 4, cierpliwosc: 3,
  /** Zmiana ceny po udanym i nieudanym ruchu. */
  ruch: { konkret: [-0.05, 0], blef: [-0.09, 0.05], dodatek: [-0.06, 0] } as Record<RuchPrzyStole, readonly [number, number]>,
  /** Szansa ruchu u danego rozmówcy. Powtórka tego samego działa słabiej. */
  szansa: {
    twardy: { konkret: 0.75, blef: 0.2, dodatek: 0.3 }, sentymentalny: { konkret: 0.45, blef: 0.3, dodatek: 0.8 },
    niecierpliwy: { konkret: 0.6, blef: 0.8, dodatek: 0.35 }, chytry: { konkret: 0.3, blef: 0.45, dodatek: 0.65 },
  } as Record<TypRozmowcy, Record<RuchPrzyStole, number>>,
  powtorka: 0.55, negocjator: 0.08,
  /** Koszt dodatku: worek ziemniaków też kosztuje. */
  dodatek: 30,
  /** Wstanie od stołu: szansa, że zawołają z powrotem, i zniżka. */
  wstan: { twardy: 0.15, sentymentalny: 0.3, niecierpliwy: 0.65, chytry: 0.5 } as Record<TypRozmowcy, number>, zawolaja: -0.05,
  /** Zerwane rozmowy podnoszą cenę do końca sezonu. */
  zerwane: 1.06, najnizej: 0.78,
  /** Jaka część zniżki przechodzi na żądania zawodnika, gdy przy stole siedzi agent. */
  agent: 0.5,
};

export const REZERWY = {
  druzyn: 8, koszt: 22,
  /** Ilu ludzi z pierwszej kadry wolno wystawić i ile minut dostają. */
  zKadry: 6, malo: 30, minuty: 80,
  /** Siła miejscowych i rywali względem średniej naszej ligi. */
  miejscowi: -10, rywale: -8, rozrzut: 2.5,
  /** Minuty juniorów od tego wieku, zamiast samych treningów. */
  juniorOd: 17, junior: 40,
  /** Skutki dla grających: kondycja i morale. */
  kondycja: -5, morale: { mlodzi: 1, rezerwowi: 2.5, wracajacy: 1 } as Record<KtoWRezerwach, number>,
  /** Tygodniowa szansa, że ktoś miejscowy dobija się do kadry, i jego siła względem ligi. */
  objawienie: 0.05, sila: [-4, 1.5] as const, zapas: [6, 3] as const,
  gole: 1.6, golNaPunkt: 0.09,
  nagroda: 350, kibice: 4,
};

export const ORGANIZACJA = {
  /** Oszczędnie, zwykle, na bogato. Zwykłe ustawienie nic nie zmienia. */
  catering: [{ kasa: 25, obrot: 0, kibice: -1.5 }, { kasa: 0, obrot: 0, kibice: 0 }, { kasa: -40, obrot: 0.5, kibice: 0.6 }] as const,
  ochrona: [{ kasa: 60, burda: 0.05, derby: 0.3 }, { kasa: 0, burda: 0, derby: 0.06 }, { kasa: -50, burda: 0, derby: 0 }] as const,
  atrakcja: {
    brak: { koszt: 0 }, loteria: { koszt: 40, wplyw: [0, 130], kibice: 1 }, gosc: { koszt: 120, frekwencja: 0.15, kibice: 2 }, orkiestra: { koszt: 60, sila: 0.4, kibice: 1 },
  } as Record<Atrakcja, { koszt: number; wplyw?: readonly [number, number]; kibice?: number; frekwencja?: number; sila?: number }>,
  /** Ta sama atrakcja na dwóch meczach z rzędu działa słabiej. */
  opatrzone: 0.4,
  burda: { grzywna: 260, kibice: -5, reputacja: -2 },
};

export const LAWKA = {
  naMecz: 3, trwa: 900, przerwa: 240,
  /** Mnożnik fauli, kartek i karnych oraz siła do końca działania. */
  protest: { udany: { x: 0.65, sila: 0.4 }, nieudany: { x: 1.15, sila: 0 } },
  spokoj: { x: 0.6, sila: -0.35 },
  prowokacja: { udany: { x: 1.7, sila: -0.7 }, nieudany: { x: 1.2, sila: -0.4 }, szansa: 0.45, widzi: 0.35 },
  /** Po drugiej uwadze sędzia odsyła trenera na trybuny. */
  uwag: 2, grzywna: 150, zaufanie: -2, kibice: 3,
};
export const ROZMOWY_LAWKI: readonly RozmowaLawki[] = ['protest', 'spokoj', 'prowokacja'];

export const ANALIZA = {
  /** Siła w następnym meczu: diagnoza chybiona, prawie trafna i trafna. */
  sila: [-0.3, 0.3, 0.9] as const,
  /** Diagnoza tak bliska najlepszej też uchodzi za prawie trafną. */
  blisko: 0.25,
  wagi: { koncowka: 0.9, srodek: 2.4, skutecznosc: 0.7, obrona: 0.8, dyscyplina: 1.2, pech: 0.85 } as Record<Diagnoza, number>,
};

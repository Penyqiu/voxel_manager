import type { Kraj } from '../sim/model/typy.ts';

/** Odmiana rzeczownika żeńskiego: kto, kogo, komu (i o kim), widzę kogo, z kim. */
type Zenski = readonly [m: string, d: string, c: string, b: string, n: string];
/** Odmiana osoby: kto, kogo, komu, z kim. */
type Osoba = readonly [m: string, d: string, c: string, n: string];

/**
 * Odpowiedniki polskich realiów. Rodzaj musi się zgadzać z oryginałem (remiza i gmina są żeńskie, sołtys i proboszcz
 * męskie), bo podmieniamy same słowa w gotowych zdaniach.
 */
export interface Realia {
  /** Miejsce spotkań zamiast remizy. */
  remiza: Zenski;
  /** Najważniejsza osoba w okolicy zamiast sołtysa. */
  soltys: Osoba;
  soltyska: string;
  gmina: Zenski;
  /** Liczba mnoga w miejscowniku: „w trzech gminach”. */
  gminach: string;
  proboszcz?: readonly [m: string, d: string];
}

export const REALIA: Record<Kraj, Realia> = {
  slowacja: {
    remiza: ['bacówka', 'bacówki', 'bacówce', 'bacówkę', 'bacówką'], soltys: ['baca', 'bacy', 'bacy', 'bacą'], soltyska: 'gaździna',
    gmina: ['dolina', 'doliny', 'dolinie', 'dolinę', 'doliną'], gminach: 'dolinach',
  },
  czechy: {
    remiza: ['gospoda', 'gospody', 'gospodzie', 'gospodę', 'gospodą'], soltys: ['starosta', 'starosty', 'staroście', 'starostą'], soltyska: 'starościna',
    gmina: ['kotlina', 'kotliny', 'kotlinie', 'kotlinę', 'kotliną'], gminach: 'kotlinach',
  },
  norwegia: {
    remiza: ['przystań', 'przystani', 'przystani', 'przystań', 'przystanią'], soltys: ['latarnik', 'latarnika', 'latarnikowi', 'latarnikiem'], soltyska: 'latarniczka',
    gmina: ['wyspa', 'wyspy', 'wyspie', 'wyspę', 'wyspą'], gminach: 'wyspach',
  },
  szkocja: {
    remiza: ['owczarnia', 'owczarni', 'owczarni', 'owczarnię', 'owczarnią'], soltys: ['dudziarz', 'dudziarza', 'dudziarzowi', 'dudziarzem'], soltyska: 'dudziarka',
    gmina: ['dolina', 'doliny', 'dolinie', 'dolinę', 'doliną'], gminach: 'dolinach',
  },
  niemcy: {
    remiza: ['piwiarnia', 'piwiarni', 'piwiarni', 'piwiarnię', 'piwiarnią'], soltys: ['burmistrz', 'burmistrza', 'burmistrzowi', 'burmistrzem'], soltyska: 'burmistrzyni',
    gmina: ['okolica', 'okolicy', 'okolicy', 'okolicę', 'okolicą'], gminach: 'okolicach',
  },
  turcja: {
    remiza: ['herbaciarnia', 'herbaciarni', 'herbaciarni', 'herbaciarnię', 'herbaciarnią'], soltys: ['muchtar', 'muchtara', 'muchtarowi', 'muchtarem'], soltyska: 'żona muchtara',
    gmina: ['dzielnica', 'dzielnicy', 'dzielnicy', 'dzielnicę', 'dzielnicą'], gminach: 'dzielnicach', proboszcz: ['aptekarz', 'aptekarza'],
  },
  wlochy: {
    remiza: ['pizzeria', 'pizzerii', 'pizzerii', 'pizzerię', 'pizzerią'], soltys: ['podesta', 'podesty', 'podeście', 'podestą'], soltyska: 'żona podesty',
    gmina: ['prowincja', 'prowincji', 'prowincji', 'prowincję', 'prowincją'], gminach: 'prowincjach',
  },
  hiszpania: {
    remiza: ['tawerna', 'tawerny', 'tawernie', 'tawernę', 'tawerną'], soltys: ['alkad', 'alkada', 'alkadowi', 'alkadem'], soltyska: 'żona alkada',
    gmina: ['prowincja', 'prowincji', 'prowincji', 'prowincję', 'prowincją'], gminach: 'prowincjach',
  },
};

/** Słowa wspólne dla całej zagranicy. */
export const WSPOLNE: Readonly<Record<string, string>> = {
  wójt: 'burmistrz', wójta: 'burmistrza', powiat: 'okręg', powiatu: 'okręgu', powiecie: 'okręgu',
  gminny: 'krajowy', gminna: 'krajowa', gminne: 'krajowe', gminnego: 'krajowego', gminnym: 'krajowym', gminnych: 'krajowych', gminną: 'krajową', gminnej: 'krajowej',
};

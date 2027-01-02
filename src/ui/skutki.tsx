import type { ReactNode } from 'react';
import type { Skutek } from '../content/zdarzenia.ts';
import { opisSkutku } from '../sim/events/zdarzenia.ts';
import type { StanGry } from '../sim/model/typy.ts';

type Rodzaj = 'morale' | 'kibice' | 'zarzad' | 'kasa' | 'sila' | 'kondycja' | 'osoba' | 'inne';
export interface Znaczek { tekst: string; rodzaj: Rodzaj; ton: 'plus' | 'minus' | '' }

const RYSUNKI: Record<Rodzaj, ReactNode> = {
  morale: <><circle cx="8" cy="8" r="6" /><path d="M5.500 9.500q2.500 2.500 5 0M6 6v.6M10 6v.6" /></>,
  kibice: <path d="M2.500 6.500v3h2.500l6 3.500V3L5 6.500zM13.500 6.500v3" />,
  zarzad: <path d="M2.500 5.500h11v7.500h-11zM6 5.500V3h4v2.500M2.500 9h11" />,
  kasa: <><circle cx="8" cy="8" r="6" /><path d="M6 5.500h4L6 10.500h4" /></>,
  sila: <path d="M9 2 4 9h3.500L7 14l5-7H8.500z" />,
  kondycja: <path d="M8 13.500Q1.500 9 2.500 5.500 5 1.500 8 5q3-3.500 5.500.5Q14.500 9 8 13.500Z" />,
  osoba: <><circle cx="8" cy="5" r="2.700" /><path d="M2.800 13.500q.5-4.500 5.200-4.500t5.200 4.500" /></>,
  inne: <><circle cx="8" cy="8" r="6" /><path d="M8 7.300v3.700M8 4.800v.1" /></>,
};

const RODZAJ: Partial<Record<Skutek['typ'], Rodzaj>> = {
  morale: 'morale', moraleZ: 'morale', moraleZ2: 'morale', pogodz: 'morale', klotnia: 'morale', kibice: 'kibice', frekwencja: 'kibice', reputacja: 'kibice', zaufanie: 'zarzad', umowa: 'zarzad',
  saldo: 'kasa', portfel: 'kasa', stawkaSponsora: 'kasa', sila: 'sila', silaZ: 'sila', potencjalZ: 'sila', mlodzi: 'sila', bezDomu: 'sila',
  kondycja: 'kondycja', kontuzja: 'kondycja', leczenie: 'kondycja', nieobecny: 'osoba', nowyGracz: 'osoba', dolacza: 'osoba', odchodzi: 'osoba', opaska: 'osoba', siostrzeniec: 'osoba', jezyk: 'osoba', uczucie: 'osoba', doSztabu: 'osoba',
};
const ZLE: readonly Skutek['typ'][] = ['nieobecny', 'kontuzja', 'slady', 'wyrok', 'psuje', 'klotnia', 'bezDomu', 'odchodzi', 'siostrzeniec', 'odwet'];
const DOBRE: readonly Skutek['typ'][] = ['umorzenie', 'leczenie', 'pogodz', 'dolacza', 'doSztabu'];

/** Czy skutek pomaga. Kolor powtarza tylko to, co widać w słowach albo w znaku liczby. */
function wartosc(x: Skutek): number {
  if (ZLE.includes(x.typ)) return -1;
  if (DOBRE.includes(x.typ)) return 1;
  if (x.typ === 'nemezis') return 0;
  return 'ile' in x ? x.ile : 'mnoznik' in x ? x.mnoznik - 1 : 'sila' in x ? x.sila : 0;
}

export const znaczek = (rodzaj: Rodzaj, tekst: string, ile = 0): Znaczek => ({ rodzaj, tekst, ton: ile > 0 ? 'plus' : ile < 0 ? 'minus' : '' });
export const znaczkiSkutkow = (s: StanGry, skutki: readonly Skutek[]): Znaczek[] =>
  skutki.map((x) => znaczek(RODZAJ[x.typ] ?? 'inne', opisSkutku(s, x), wartosc(x))).filter((z) => z.tekst);

/** Skutki decyzji jako małe znaczki: rysunek mówi, czego dotyczą, a kolor, czy to dobrze. */
export function Skutki({ lista }: { lista: readonly Znaczek[] }) {
  return (
    <span className="skutki">
      {lista.length ? lista.map((z) => (
        <em key={z.tekst} className={z.ton}><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">{RYSUNKI[z.rodzaj]}</svg>{z.tekst}<span className="ukryte">. </span></em>
      )) : <em>Bez skutków</em>}
    </span>
  );
}

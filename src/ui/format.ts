import { JESIEN, KOLEJEK, LATO, ZIMA } from '../config/ligi.ts';
import type { Cecha, Pozycja, RodzajTreningu, Suwak, Zawodnik } from '../sim/model/typy.ts';
import { kolejkaTygodnia } from '../sim/stan.ts';

const TWARDA = '\u00a0';
export const liczba = (x: number): string => Math.round(x).toLocaleString('pl-PL').replace(/\s/g, TWARDA);
export const zl = (x: number): string => `${x < 0 ? '−' : ''}${liczba(Math.abs(x))}${TWARDA}zł`;
export const zlZnak = (x: number): string => (x > 0 ? `+${zl(x)}` : zl(x));
export const x1 = (x: number): string => x.toFixed(1).replace('.', ',');
export const ile = (n: number, jeden: string, dwa: string, piec: string): string =>
  `${n}${TWARDA}${n === 1 ? jeden : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? dwa : piec}`;
export const tygodni = (n: number): string => ile(n, 'tydzień', 'tygodnie', 'tygodni');

export function opisTygodnia(t: number): string {
  const k = kolejkaTygodnia(t);
  if (k) return `Kolejka ${k} z ${KOLEJEK}, ${t <= JESIEN.do ? 'jesień' : 'wiosna'}`;
  return t <= LATO.do ? `Lato, tydzień ${t + 1} z ${LATO.do + 1}` : `Zima, tydzień ${t - ZIMA.od + 1} z ${ZIMA.do - ZIMA.od + 1}`;
}

export const POZYCJA: Record<Pozycja, string> = { BR: 'bramkarz', OB: 'obrońca', PO: 'pomocnik', NA: 'napastnik' };
export const CECHA: Record<Cecha, string> = {
  szybkosc: 'Szybkość', technika: 'Technika', podania: 'Podania', strzal: 'Strzał', obrona: 'Obrona', bramkarstwo: 'Bramkarstwo', wytrzymalosc: 'Wytrzymałość',
};
export const TRENING_NAZWA: Record<RodzajTreningu, string> = {
  kondycja: 'Kondycja', technika: 'Technika', atak: 'Atak', obrona: 'Obrona', taktyka: 'Taktyka', stale: 'Stałe fragmenty', luz: 'Lekki tydzień',
};
export const SUWAK: Record<'pressing' | 'tempo' | 'nastawienie' | 'linia' | 'ostrosc', { nazwa: string; poziomy: Record<Suwak, string> }> = {
  pressing: { nazwa: 'Pressing', poziomy: { '-1': 'niski', 0: 'średni', 1: 'wysoki' } },
  tempo: { nazwa: 'Tempo', poziomy: { '-1': 'wolne', 0: 'średnie', 1: 'szybkie' } },
  nastawienie: { nazwa: 'Nastawienie', poziomy: { '-1': 'ostrożne', 0: 'zwykłe', 1: 'odważne' } },
  linia: { nazwa: 'Linia obrony', poziomy: { '-1': 'głęboka', 0: 'zwykła', 1: 'wysoka' } },
  ostrosc: { nazwa: 'Ostrość', poziomy: { '-1': 'miękka', 0: 'zwykła', 1: 'twarda' } },
};

/** Dlaczego zawodnik nie może grać. Pusty tekst oznacza, że może. */
export function przeszkoda(z: Zawodnik): string {
  if (z.kontuzja > 0) return `kontuzja, ${tygodni(z.kontuzja)}`;
  if (z.zawieszenie > 0) return `pauza za kartki, ${ile(z.zawieszenie, 'mecz', 'mecze', 'meczów')}`;
  if (z.nieobecny > 0) return `nieobecny, ${tygodni(z.nieobecny)}`;
  return '';
}
export const morale = (m: number): string => (m >= 75 ? 'świetne' : m >= 55 ? 'dobre' : m >= 40 ? 'zwykłe' : m >= 25 ? 'słabe' : 'fatalne');

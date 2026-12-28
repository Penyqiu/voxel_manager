import type { Barwy } from '../model/typy.ts';

const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

/** Odległość barw z wagami oka: 0 to ten sam kolor, około 765 to czarny i biały. */
export function odleglosc(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const sr = (r1 + r2) / 2;
  return Math.sqrt((2 + sr / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - sr) / 256) * (b1 - b2) ** 2);
}

/** Kolor, który widać z daleka: przy pasach i połówkach to mieszanka obu. */
function zDaleka(b: Barwy): string {
  if (b.wzor !== 'pasy' && b.wzor !== 'polowki') return b.koszulka;
  const [x, y] = [rgb(b.koszulka), rgb(b.dodatek)];
  return `#${x.map((v, i) => Math.round((v + y[i]!) / 2).toString(16).padStart(2, '0')).join('')}`;
}

const ZAPASOWE: readonly Barwy[] = [
  { koszulka: '#ffffff', dodatek: '#222222', spodenki: '#222222', wzor: 'gladkie' },
  { koszulka: '#f2c230', dodatek: '#1b1b1b', spodenki: '#1b1b1b', wzor: 'gladkie' },
  { koszulka: '#1e3a5f', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'gladkie' },
  { koszulka: '#d9541e', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'gladkie' },
];
const PROG = 260;

export const podobne = (a: Barwy, b: Barwy): boolean => odleglosc(zDaleka(a), zDaleka(b)) < PROG;

/** Stroje na mecz. Gospodarz gra w swoich barwach, gość przy podobnych zakłada zapasowe. */
export function strojeMeczowe(dom: Barwy, gosc: Barwy): { barwy: [Barwy, Barwy]; zapasowe: boolean } {
  if (!podobne(dom, gosc)) return { barwy: [dom, gosc], zapasowe: false };
  // Zapasowy strój ma się różnić od gospodarza i nie zlewać się z murawą.
  const naj = [...ZAPASOWE].sort((a, b) => ocena(b, dom) - ocena(a, dom))[0]!;
  return { barwy: [dom, naj], zapasowe: true };
}
const ocena = (z: Barwy, dom: Barwy): number => Math.min(odleglosc(z.koszulka, zDaleka(dom)), odleglosc(z.koszulka, '#4b7a3a') * 1.2);

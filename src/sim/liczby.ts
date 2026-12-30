export const ogranicz = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));
export const logit = (p: number): number => Math.log(p / (1 - p));
export const srednia = (t: readonly number[]): number => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0);

/** Część rocznej kwoty przypadająca na tydzień `i` z `n`. Suma wszystkich rat równa się dokładnie `kwota`. */
export const rata = (kwota: number, i: number, n: number): number =>
  Math.floor((kwota * (i + 1)) / n) - Math.floor((kwota * i) / n);

/** Zaokrągla do dwóch cyfr znaczących, żeby kwoty wyglądały jak ceny, a nie wyniki dzielenia. */
export function okraglaKwota(x: number): number {
  if (x < 100) return Math.max(0, Math.round(x / 10) * 10);
  const rzad = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Math.round(x / rzad) * rzad;
}

/** Liczba z rzeczownikiem w dobrej formie: 1 mecz, 2 mecze, 5 meczów. */
export const ile = (n: number, jeden: string, dwa: string, piec: string): string =>
  `${n}\u00a0${n === 1 ? jeden : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? dwa : piec}`;

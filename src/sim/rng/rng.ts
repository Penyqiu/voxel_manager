/** Losowość z seedem. Stan strumienia to jedna liczba 32-bitowa, więc łatwo go zapisać. */
export interface Rng {
  stan: number;
}

export const nowyRng = (seed: number): Rng => ({ stan: seed >>> 0 });

/** Mulberry32: liczba z przedziału [0, 1). */
export function los(r: Rng): number {
  r.stan = (r.stan + 0x6d2b79f5) >>> 0;
  let t = r.stan;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Liczba całkowita z przedziału [a, b]. */
export const losInt = (r: Rng, a: number, b: number): number => a + Math.floor(los(r) * (b - a + 1));
export const losZakres = (r: Rng, a: number, b: number): number => a + los(r) * (b - a);
export const szansa = (r: Rng, p: number): boolean => los(r) < p;
export const wybierz = <T>(r: Rng, t: readonly T[]): T => t[Math.floor(los(r) * t.length)]!;

/** Rozkład zbliżony do normalnego, obcięty do ±3 odchyleń. */
export function losNormalny(r: Rng, srednia: number, odchylenie: number): number {
  const u = Math.max(1e-9, los(r));
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * los(r));
  return srednia + odchylenie * Math.max(-3, Math.min(3, z));
}

export function wybierzWazony<T>(r: Rng, t: readonly T[], waga: (x: T) => number): T | undefined {
  let suma = 0;
  for (const x of t) suma += Math.max(0, waga(x));
  if (suma <= 0) return undefined;
  let p = los(r) * suma;
  for (const x of t) {
    p -= Math.max(0, waga(x));
    if (p < 0) return x;
  }
  return t[t.length - 1];
}

export function potasuj<T>(r: Rng, t: readonly T[]): T[] {
  const w = [...t];
  for (let i = w.length - 1; i > 0; i--) {
    const j = Math.floor(los(r) * (i + 1));
    [w[i], w[j]] = [w[j]!, w[i]!];
  }
  return w;
}

/** Skrót FNV-1a z końcowym mieszaniem. Łączy dowolne części w seed. */
export function skrot(...czesci: (string | number)[]): number {
  let h = 0x811c9dc5;
  const s = czesci.join('|');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Osobne strumienie: losowanie w jednym nie przesuwa pozostałych. Mecze mają własne seedy. */
export const STRUMIENIE = ['generator', 'zdarzenia', 'transfery', 'rozwoj', 'finanse'] as const;
export type Strumien = (typeof STRUMIENIE)[number];
export type Strumienie = Record<Strumien, Rng>;

export const noweStrumienie = (seed: string): Strumienie =>
  Object.fromEntries(STRUMIENIE.map((s) => [s, nowyRng(skrot(seed, s))])) as Strumienie;

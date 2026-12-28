import { RAGDOLL, WIDOK } from '../config/widok3d.ts';

/** Punkty szkieletu. Lewa strona to 0, prawa 1, tak jak kończyny w `postacie.ts`. */
export const PUNKT = { bark: 0, biodro: 2, lokiec: 4, dlon: 6, kolano: 8, stopa: 10, glowa: 12 } as const;
export const PUNKTOW = 13;
/** Długości w układzie postaci, przed powiększeniem. */
export const KOSCI = { ramie: 0.26, przedramie: 0.3, udo: 0.36, lydka: 0.44 } as const;
const S = WIDOK.skalaLudzi;
const G = [0.16, 0.16, 0.15, 0.15, 0.08, 0.08, 0.08, 0.08, 0.12, 0.12, 0.08, 0.08, 0.17].map((r) => r * S);

const SPOCZYNEK: readonly (readonly [number, number, number])[] = [
  [-0.34, 1.38, 0], [0.34, 1.38, 0], [-0.14, 0.84, 0], [0.14, 0.84, 0], [-0.34, 1.12, 0], [0.34, 1.12, 0],
  [-0.34, 0.82, 0], [0.34, 0.82, 0], [-0.14, 0.48, 0], [0.14, 0.48, 0], [-0.14, 0.04, 0], [0.14, 0.04, 0], [0, 1.64, 0],
];
const odl = (a: number, b: number): number => Math.hypot(...SPOCZYNEK[a]!.map((v, i) => v - SPOCZYNEK[b]![i]!)) * S;
/** Pręty o stałej długości: sztywny tułów, kończyny z łokciem i kolanem. */
export const PRETY: readonly (readonly [number, number, number])[] = ([
  [0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [0, 4], [1, 5], [4, 6], [5, 7], [2, 8], [3, 9], [8, 10], [9, 11], [12, 0], [12, 1],
] as const).map(([a, b]) => [a, b, odl(a, b)]);
/** Najmniejsze odległości: kończyny nie składają się w scyzoryk ani nie wchodzą w tułów. */
const MIN: readonly (readonly [number, number, number])[] = ([
  [0, 6, 0.32], [1, 7, 0.32], [2, 10, 0.5], [3, 11, 0.5], [8, 9, 0.22], [10, 11, 0.2], [6, 7, 0.16], [8, 0, 0.5], [9, 1, 0.5], [12, 2, 0.68], [12, 3, 0.68],
  [6, 2, 0.24], [7, 3, 0.24], [6, 3, 0.24], [7, 2, 0.24], [12, 6, 0.26], [12, 7, 0.26],
] as const).map(([a, b, d]) => [a, b, d * S]);

export interface Przeszkoda { x: number; z: number; r: number }

/** Szkielet z punktów i prętów liczony metodą Verleta. Nie zna three.js, więc da się go sprawdzić w zwykłym teście. */
export class Ragdoll {
  readonly p: Float64Array;
  private readonly q: Float64Array;
  private zapas = 0;
  czas = 0;

  /** `punkty` i `predkosci` to po trzy liczby na punkt, w układzie boiska. */
  constructor(punkty: ArrayLike<number>, predkosci: ArrayLike<number>) {
    this.p = Float64Array.from(punkty);
    this.q = this.p.map((v, i) => v - predkosci[i]! * RAGDOLL.krok);
  }

  ruch(dt: number, przeszkody: readonly Przeszkoda[] = []): void {
    this.czas += dt;
    this.zapas += dt;
    while (this.zapas >= RAGDOLL.krok) { this.zapas -= RAGDOLL.krok; this.krok(przeszkody); }
  }

  private krok(przeszkody: readonly Przeszkoda[]): void {
    const { p, q } = this;
    const h = RAGDOLL.krok;
    for (let i = 0; i < p.length; i++) {
      const v = (p[i]! - q[i]!) * RAGDOLL.tlumienie;
      q[i] = p[i]!;
      p[i] = p[i]! + v - (i % 3 === 1 ? RAGDOLL.grawitacja * h * h : 0);
    }
    for (let k = 0; k < RAGDOLL.iteracje; k++) {
      this.stawy();
      for (const [a, b, d] of MIN) this.pret(a, b, d, true);
      for (const [a, b, d] of PRETY) this.pret(a, b, d, false);
      for (let i = 0; i < PUNKTOW; i++) if (p[i * 3 + 1]! < G[i]!) p[i * 3 + 1] = G[i]!;
    }
    for (let i = 0; i < PUNKTOW; i++) {
      const j = i * 3;
      for (const o of przeszkody) {
        const [dx, dz] = [p[j]! - o.x, p[j + 2]! - o.z];
        const d = Math.hypot(dx, dz);
        if (d >= o.r || d < 1e-6) continue;
        // Cudze nogi zatrzymują leżącego łagodnie, bez wystrzału.
        p[j] = p[j]! + (dx / d) * (o.r - d) * 0.1;
        p[j + 2] = p[j + 2]! + (dz / d) * (o.r - d) * 0.1;
      }
      if (p[j + 1]! > G[i]! + 0.01) continue;
      q[j] = p[j]! - (p[j]! - q[j]!) * RAGDOLL.tarcie;
      q[j + 2] = p[j + 2]! - (p[j + 2]! - q[j + 2]!) * RAGDOLL.tarcie;
      // Murawa nie odbija.
      if (q[j + 1]! > p[j + 1]!) q[j + 1] = p[j + 1]!;
    }
  }

  private pret(a: number, b: number, dl: number, tylkoMin: boolean): void {
    const { p } = this;
    const [i, j] = [a * 3, b * 3];
    const [dx, dy, dz] = [p[j]! - p[i]!, p[j + 1]! - p[i + 1]!, p[j + 2]! - p[i + 2]!];
    const d = Math.hypot(dx, dy, dz) || 1e-6;
    if (tylkoMin && d >= dl) return;
    const m = ((d - dl) / d) * (tylkoMin ? 0.25 : 0.5);
    p[i] = p[i]! + dx * m; p[i + 1] = p[i + 1]! + dy * m; p[i + 2] = p[i + 2]! + dz * m;
    p[j] = p[j]! - dx * m; p[j + 1] = p[j + 1]! - dy * m; p[j + 2] = p[j + 2]! - dz * m;
  }

  /** Kolano zgina się do przodu, a łokieć do tyłu. */
  private stawy(): void {
    const z = this.osie()[2];
    for (const r of [0, 1]) {
      this.zegnij(PUNKT.biodro + r, PUNKT.kolano + r, PUNKT.stopa + r, z, 1);
      this.zegnij(PUNKT.bark + r, PUNKT.lokiec + r, PUNKT.dlon + r, z, -1);
    }
  }
  private zegnij(a: number, b: number, c: number, os: readonly number[], znak: number): void {
    const { p } = this;
    let w = 0;
    for (let k = 0; k < 3; k++) w += (p[b * 3 + k]! - (p[a * 3 + k]! + p[c * 3 + k]!) / 2) * os[k]! * znak;
    if (w >= 0) return;
    for (let k = 0; k < 3; k++) {
      const e = os[k]! * znak * w * 0.3;
      p[b * 3 + k] = p[b * 3 + k]! - e;
      p[a * 3 + k] = p[a * 3 + k]! + e / 2;
      p[c * 3 + k] = p[c * 3 + k]! + e / 2;
    }
  }

  srodek(a: number): [number, number, number] {
    const { p } = this;
    return [0, 1, 2].map((k) => (p[a * 3 + k]! + p[a * 3 + 3 + k]!) / 2) as [number, number, number];
  }
  /** Osie tułowia: w prawo, w stronę głowy i przed siebie. */
  osie(): [number[], number[], number[]] {
    const { p } = this;
    const [bio, bar] = [this.srodek(PUNKT.biodro), this.srodek(PUNKT.bark)];
    const y = norma([bar[0] - bio[0], bar[1] - bio[1], bar[2] - bio[2]]);
    const s = [0, 1, 2].map((k) => p[3 + k]! - p[k]!);
    const z = norma(iloczyn(s, y));
    return [iloczyn(y, z), y, z];
  }
}

export const iloczyn = (a: readonly number[], b: readonly number[]): number[] => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
export const norma = (a: readonly number[]): number[] => { const d = Math.hypot(...a) || 1; return a.map((v) => v / d); };

/** Prędkości startowe po podcięciu: nogi lecą w stronę uderzenia, tułów zostaje i ciało się obraca. */
export function podciecie(vx: number, vz: number, dx: number, dz: number, los: number): Float64Array {
  const v = new Float64Array(PUNKTOW * 3);
  const sila = 0.85 + 0.3 * los;
  for (let i = 0; i < PUNKTOW; i++) {
    const nogi = i >= PUNKT.kolano && i < PUNKT.glowa;
    const tulow = i < PUNKT.biodro || i >= PUNKT.lokiec && !nogi;
    const k = (nogi ? RAGDOLL.nogi : tulow ? -RAGDOLL.tulow : RAGDOLL.nogi * 0.35) * sila;
    v[i * 3] = vx * RAGDOLL.rozped + dx * k;
    v[i * 3 + 1] = nogi ? RAGDOLL.wGore * sila : RAGDOLL.wGore * 0.5;
    v[i * 3 + 2] = vz * RAGDOLL.rozped + dz * k;
  }
  return v;
}

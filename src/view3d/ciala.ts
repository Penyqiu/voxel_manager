import { CIALA } from '../config/widok3d.ts';

/**
 * Ciała ludzi jako koła, które gonią pozycje z osi czasu i nie przenikają się.
 * Oś czasu zostaje nietknięta, więc zderzenia nie mogą zmienić wyniku.
 */
export class Ciala {
  readonly x: Float64Array;
  readonly z: Float64Array;
  /** Siła chwiania 0-1 i kierunek pchnięcia w układzie boiska. */
  readonly chwianie: Float64Array;
  readonly pchX: Float64Array;
  readonly pchZ: Float64Array;
  /** Podatność na pchnięcie w tej klatce. */
  readonly podatnosc: Float64Array;
  /** Leżący stoi w miejscu wskazanym przez ragdoll i nie goni osi czasu. */
  readonly lezy: Uint8Array;
  private readonly cx: Float64Array;
  private readonly cz: Float64Array;
  /** Prędkość z osi czasu, metry na sekundę. */
  readonly vx: Float64Array;
  readonly vz: Float64Array;
  private readonly stykal: Uint8Array;

  readonly ilu: number;
  private readonly druzyna: (i: number) => number;

  constructor(ilu: number, druzyna: (i: number) => number) {
    this.ilu = ilu;
    this.druzyna = druzyna;
    const t = (): Float64Array => new Float64Array(ilu);
    [this.x, this.z, this.cx, this.cz] = [t().fill(NaN), t().fill(NaN), t().fill(NaN), t().fill(NaN)];
    [this.chwianie, this.pchX, this.pchZ, this.vx, this.vz] = [t(), t(), t(), t(), t()];
    this.podatnosc = t().fill(CIALA.podatnosc.zwykly);
    this.lezy = new Uint8Array(ilu);
    this.stykal = new Uint8Array(ilu * ilu);
  }

  /** Po cięciu montażowym wszyscy stają dokładnie na swoich miejscach. */
  zapomnij(): void {
    this.x.fill(NaN);
    this.cx.fill(NaN);
    this.chwianie.fill(0);
    this.lezy.fill(0);
    this.stykal.fill(0);
  }

  przenies(i: number, x: number, z: number): void { this.x[i] = x; this.z[i] = z; }

  /** `cele` to pary x, z; NaN oznacza, że osoby nie ma na boisku. */
  ruch(cele: ArrayLike<number>, dt: number): void {
    const n = Math.max(1, Math.ceil(dt / CIALA.krok - 1e-6));
    const h = dt / n;
    for (let i = 0; i < this.ilu; i++) {
      const [x, z] = [cele[i * 2]!, cele[i * 2 + 1]!];
      if (Number.isNaN(x)) { this.x[i] = NaN; this.cx[i] = NaN; this.lezy[i] = 0; } else if (Number.isNaN(this.x[i]!)) {
        [this.x[i], this.z[i], this.cx[i], this.cz[i]] = [x, z, x, z];
      }
    }
    for (let k = 1; k <= n; k++) {
      for (let i = 0; i < this.ilu; i++) if (!Number.isNaN(this.x[i]!)) this.gon(i, cele[i * 2]!, cele[i * 2 + 1]!, 1 / (n - k + 1), h);
      for (let q = 0; q < 3; q++) this.rozdziel(q === 0);
    }
  }

  private gon(i: number, x: number, z: number, u: number, h: number): void {
    const dx = (x - this.cx[i]!) * u;
    const dz = (z - this.cz[i]!) * u;
    this.cx[i] = this.cx[i]! + dx;
    this.cz[i] = this.cz[i]! + dz;
    if (h > 0) { this.vx[i] = dx / h; this.vz[i] = dz / h; }
    this.chwianie[i] = Math.max(0, this.chwianie[i]! - h / CIALA.chwianie);
    if (this.lezy[i]) return;
    // Idzie razem z osią czasu i po trochu oddaje przesunięcie po zderzeniu.
    const ox = this.cx[i]! - (this.x[i]! + dx);
    const oz = this.cz[i]! - (this.z[i]! + dz);
    const o = Math.hypot(ox, oz);
    const wroc = o > 1e-9 ? Math.min(o * (this.podatnosc[i]! <= CIALA.podatnosc.przyPilce ? CIALA.powrotPrzyPilce : CIALA.powrot), CIALA.najPowrot) * h / o : 0;
    let [kx, kz] = [dx + ox * wroc, dz + oz * wroc];
    const m = Math.hypot(kx, kz) / (CIALA.najPredkosc * h || 1);
    if (m > 1) { kx /= m; kz /= m; }
    this.x[i] = this.x[i]! + kx;
    this.z[i] = this.z[i]! + kz;
  }

  private rozdziel(pierwszy: boolean): void {
    const R = CIALA.odstep;
    for (let i = 0; i < this.ilu; i++) {
      if (Number.isNaN(this.x[i]!)) continue;
      for (let j = i + 1; j < this.ilu; j++) {
        let nx = this.x[j]! - this.x[i]!;
        let nz = this.z[j]! - this.z[i]!;
        // NaN nie spełnia żadnego z porównań, więc nieobecni odpadają tutaj.
        if (!(Math.abs(nx) < R && Math.abs(nz) < R)) { if (pierwszy) this.stykal[i * this.ilu + j] = 0; continue; }
        let d = Math.hypot(nx, nz);
        if (d >= R) { if (pierwszy) this.stykal[i * this.ilu + j] = 0; continue; }
        if (d < 1e-6) { nx = i % 2 ? 1 : -1; nz = 0.3; d = 1; } else { nx /= d; nz /= d; }
        if (pierwszy) this.zderz(i, j, nx, nz);
        const [a, b] = [this.lezy[i] ? 0 : this.podatnosc[i]!, this.lezy[j] ? 0 : this.podatnosc[j]!];
        if (a + b === 0) continue;
        const brak = (R - d) / (a + b);
        // Trochę w bok, żeby biegnący na siebie obeszli się barkami, zamiast się zaklinować.
        const bok = 0.5;
        this.x[i] = this.x[i]! - (nx - nz * bok) * brak * a;
        this.z[i] = this.z[i]! - (nz + nx * bok) * brak * a;
        this.x[j] = this.x[j]! + (nx - nz * bok) * brak * b;
        this.z[j] = this.z[j]! + (nz + nx * bok) * brak * b;
      }
    }
  }

  /** Pierwszy kontakt rywali przy dużej prędkości: obaj się chwieją. */
  private zderz(i: number, j: number, nx: number, nz: number): void {
    const para = i * this.ilu + j;
    if (this.stykal[para]) return;
    this.stykal[para] = 1;
    const v = (this.vx[i]! - this.vx[j]!) * nx + (this.vz[i]! - this.vz[j]!) * nz;
    if (v < CIALA.zderzenie || this.druzyna(i) === this.druzyna(j)) return;
    const sila = Math.min(1, v / 14);
    [this.chwianie[i], this.pchX[i], this.pchZ[i]] = [sila, -nx, -nz];
    [this.chwianie[j], this.pchX[j], this.pchZ[j]] = [sila, nx, nz];
  }
}

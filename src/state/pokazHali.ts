import { HALA_3D as H } from '../config/widok3d.ts';
import type { AkcjaOsi } from '../sim/match/os.ts';
import type { Zagranie } from '../sim/model/typy.ts';
import { skrot } from '../sim/rng/rng.ts';

/** Zamienia zapis zagrań na ruch dziesięciu ludzi i piłki. Wynik jest już policzony, tutaj tylko go pokazujemy. */
export interface KlatkaHali {
  /** Dziesięć par x, z: najpierw drużyna 0, potem 1, każda od bramkarza. */
  ludzie: Float32Array;
  pilka: [number, number, number];
  akcje: (AkcjaOsi | undefined)[];
  t: number;
  nr: number;
}

const [L, B] = [H.dl / 2, H.szer / 2];
/** Ustawienie 1-2-1 w ataku na prawo: ostatni, dwóch na bokach i wysunięty. */
const USTAWIENIE = [[-L + 0.9, 0], [-7.5, 0], [-0.5, -5.8], [-0.5, 5.8], [7, 0.6]] as const;
const plynnie = (u: number): number => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
const szum = (ziarno: number, i: number, k: number): number => (skrot(ziarno, i, k) / 4294967296 - 0.5) * 2;

export class PokazHali {
  t = 0;
  predkosc: 1 | 2 | 4 = 1;
  pauza = false;
  readonly start: number[] = [];
  readonly razem: number;
  readonly zagrania: readonly Zagranie[];
  private readonly ziarno: number;
  private readonly pozycje: Float32Array[] = [];
  private readonly ludzie = new Float32Array(20);
  /** Ile podań minęło od przejęcia: im dalej, tym bliżej bramki rywala. */
  private readonly postep: number[] = [];

  constructor(zagrania: readonly Zagranie[], ziarno: number) {
    this.zagrania = zagrania;
    this.ziarno = ziarno;
    let [t, p] = [0, 0];
    zagrania.forEach((z, i) => {
      const poprzednie = zagrania[i - 1];
      p = !poprzednie || poprzednie.d !== z.d || ['gol', 'obrona', 'przerwa'].includes(poprzednie.typ) ? 0 : poprzednie.typ === 'zmiana' ? p : p + 1;
      this.postep.push(p);
      this.start.push(t);
      t += H.czas[z.typ];
    });
    this.razem = t;
    // Każde następne ustawienie zaczyna się tam, dokąd ludzie naprawdę zdążyli dobiec.
    zagrania.forEach((z, i) => {
      const cel = this.ustawienie(i);
      const stad = this.pozycje[i - 1];
      const przed = zagrania[i - 1];
      if (stad && przed && !['gol', 'przerwa', 'karny'].includes(przed.typ) && z.typ !== 'karny') {
        const zasieg = H.bieg * H.czas[przed.typ];
        for (let k = 0; k < 20; k += 2) {
          const [dx, dz] = [cel[k]! - stad[k]!, cel[k + 1]! - stad[k + 1]!];
          const u = Math.min(1, zasieg / Math.max(0.01, Math.hypot(dx, dz)));
          cel[k] = stad[k]! + dx * u;
          cel[k + 1] = stad[k + 1]! + dz * u;
        }
      }
      this.pozycje.push(cel);
    });
  }

  get koniec(): boolean { return this.t >= this.razem; }
  get nr(): number {
    let [a, b] = [0, this.start.length - 1];
    while (a < b) { const m = (a + b + 1) >> 1; if (this.start[m]! <= this.t) a = m; else b = m - 1; }
    return a;
  }
  tik(dt: number): void { if (!this.pauza) this.t = Math.min(this.razem, this.t + dt * this.predkosc); }
  pomin(): void { this.t = this.razem; }

  /** Gole pokazane do tej chwili. Bramka liczy się dopiero, gdy piłka wpadnie. */
  wynik(): { gole: [number, number]; karne: [number, number] | null } {
    const w: [number, number] = [0, 0];
    let k: [number, number] | null = null;
    for (let i = 0; i <= this.nr; i++) {
      const z = this.zagrania[i]!;
      if (this.t < this.start[i]! + H.czas[z.typ] * 0.25) break;
      if (z.typ === 'gol') w[z.d]++;
      if (z.typ === 'karny') { k ??= [0, 0]; if (z.udany) k[z.d]++; }
    }
    return { gole: w, karne: k };
  }

  private miejsca(i: number): Float32Array { return this.pozycje[Math.min(i, this.pozycje.length - 1)]!; }

  /** Gdzie wszyscy chcieliby stać na początku zagrania. */
  private ustawienie(i: number): Float32Array {
    const p = new Float32Array(20);
    const z = this.zagrania[Math.min(i, this.zagrania.length - 1)]!;
    const srodek = z.typ === 'poczatek' || z.typ === 'przerwa' || ['gol', 'przerwa', 'poczatek'].includes(this.zagrania[i - 1]?.typ ?? '');
    const wGore = Math.min(1, (this.postep[Math.min(i, this.postep.length - 1)] ?? 0) / 4);
    for (const d of [0, 1] as const) {
      const ku = d === 0 ? 1 : -1;
      const atak = z.d === d;
      USTAWIENIE.forEach(([ux, uz], j) => {
        const nr = (d * 5 + j) * 2;
        // Co dwa zagrania nowe miejsce, żeby ludzie biegali, a nie drgali.
        const k = Math.floor((i + j) / 2);
        const x = j === 0 ? ux : srodek ? Math.min(-1.2, ux - 3) : ux + (atak ? 1 + wGore * 6 : -4.5 + (1 - wGore) * 3) + szum(this.ziarno, k * 31 + nr, 1) * 2.2;
        const zz = j === 0 ? szum(this.ziarno, k * 31 + nr, 2) * 0.8 : srodek ? uz * 0.8 : uz * (atak ? 1 : 0.7) + szum(this.ziarno, k * 31 + nr, 2) * 2;
        p[nr] = ku * Math.max(-L + 0.8, Math.min(L - 1.6, x));
        p[nr + 1] = Math.max(-B + 0.8, Math.min(B - 0.8, zz));
      });
    }
    if (z.typ === 'karny' || z.typ === 'koniec') {
      // Strzelec na siódmym metrze, reszta czeka na środku.
      for (let n = 0; n < 10; n++) if (n % 5) { p[n * 2] = (n < 5 ? -1 : 1) * 1.5; p[n * 2 + 1] = ((n % 5) - 2.5) * 1.6; }
      if (z.typ === 'karny') { const ku = z.d === 0 ? 1 : -1; p[(z.d * 5 + z.kto) * 2] = ku * (L - 8); p[(z.d * 5 + z.kto) * 2 + 1] = 0; }
    } else if (srodek) { p[(z.d * 5 + z.kto) * 2] = z.d === 0 ? -0.4 : 0.4; p[(z.d * 5 + z.kto) * 2 + 1] = 0; }
    return p;
  }

  /** Kopnięcie z zagrania `i`: kiedy pada i dokąd leci piłka. */
  private kopniecie(i: number): AkcjaOsi | undefined {
    const z = this.zagrania[i];
    if (!z || !['podanie', 'strata', 'gol', 'obrona', 'banda', 'karny'].includes(z.typ)) return undefined;
    const kto = z.d * 5 + z.kto;
    const t0 = this.start[i]!;
    if (z.typ !== 'podanie' && z.typ !== 'strata') return { t: t0 + (z.typ === 'karny' ? H.czas.karny * 0.12 : 0) + 0.02, typ: 'strzal', kto, ku: [z.d === 0 ? L : -L, 0] };
    const nast = this.zagrania[i + 1] ?? z;
    const p = this.miejsca(i + 1);
    const nr = (nast.d * 5 + nast.kto) * 2;
    return { t: t0 + 0.05, typ: 'podanie', kto, ku: [p[nr]!, p[nr + 1]!] };
  }

  klatka(): KlatkaHali {
    const i = this.nr;
    const z = this.zagrania[i]!;
    const czas = H.czas[z.typ];
    const u = Math.min(1, (this.t - this.start[i]!) / czas);
    const [a, b] = [this.miejsca(i), this.miejsca(i + 1)];
    // Po golu najpierw radość, a dopiero potem powrót na środek.
    const ruch = z.typ === 'gol' ? plynnie((u - 0.45) / 0.55) : z.typ === 'karny' ? plynnie((u - 0.7) / 0.3) : u;
    for (let k = 0; k < 20; k++) this.ludzie[k] = a[k]! + (b[k]! - a[k]!) * ruch;
    const ku = z.d === 0 ? 1 : -1;
    const stopa = (p: Float32Array, d: number, j: number): [number, number] => [p[(d * 5 + j) * 2]! + (d === 0 ? 0.5 : -0.5), p[(d * 5 + j) * 2 + 1]!];
    const od = stopa(a, z.d, z.kto);
    const nast = this.zagrania[i + 1] ?? z;
    const cel = stopa(b, nast.d, nast.kto);
    const bok = szum(this.ziarno, i, 7);
    const akcje: KlatkaHali['akcje'] = Array.from({ length: 10 }, () => undefined);
    const strzelec = z.d * 5 + z.kto;
    const bramkarz = (1 - z.d) * 5;
    const t0 = this.start[i]!;
    let pilka: [number, number, number];
    if (z.typ === 'gol' || z.typ === 'obrona' || z.typ === 'banda' || z.typ === 'karny') {
      const wpada = z.typ === 'gol' || (z.typ === 'karny' && z.udany);
      const lot = z.typ === 'gol' ? 0.16 : z.typ === 'karny' ? 0.3 : 0.42;
      const mz = z.typ === 'banda' ? Math.sign(bok || 1) * (H.bramka / 2 + 0.8 + Math.abs(bok) * 3) : bok * (H.bramka / 2 - 0.4);
      const mx = ku * (wpada ? L + 0.9 : z.typ === 'banda' ? L - 0.2 : L - 1.1);
      const my = z.typ === 'banda' ? 0.7 : 0.5 + Math.abs(bok) * 1.2;
      const start = z.typ === 'karny' ? 0.12 : 0;
      if (u < start) pilka = [od[0], 0.2, od[1]];
      else if (u < lot) { const v = (u - start) / (lot - start); pilka = [od[0] + (mx - od[0]) * v, 0.2 + my * v, od[1] + (mz - od[1]) * v]; }
      else if (z.typ === 'gol') pilka = u < 0.85 ? [mx, Math.max(0.2, 0.2 + my * (1 - (u - lot) * 5)), mz] : [cel[0], 0.2, cel[1]];
      else if (z.typ === 'karny') pilka = [mx - (wpada ? 0 : ku * plynnie((u - lot) * 2) * 3), 0.2, mz];
      else { const v = plynnie((u - lot) / (1 - lot)); pilka = [mx + (cel[0] - mx) * v, 0.2 + my * (1 - v), mz + (cel[1] - mz) * v]; }
      akcje[strzelec] = z.typ === 'gol' && u > 0.25 ? { t: t0 + czas * 0.25, typ: 'radosc', kto: strzelec } : this.kopniecie(i);
      akcje[bramkarz] = { t: t0 + czas * lot * 0.6, typ: 'interwencja', kto: bramkarz, strona: (Math.sign(mz * ku) || 1) as 1 | -1, ku: od };
      // Bramkarz idzie za piłką, a przy obronie dosięga jej naprawdę.
      this.ludzie[bramkarz * 2 + 1]! += (mz * (wpada ? 0.35 : 0.85) - this.ludzie[bramkarz * 2 + 1]!) * plynnie(u / lot) * (1 - plynnie((u - 0.55) / 0.45));
    } else if (z.typ === 'podanie' || z.typ === 'strata') {
      const v = plynnie(u);
      pilka = [od[0] + (cel[0] - od[0]) * v, 0.2, od[1] + (cel[1] - od[1]) * v];
      akcje[strzelec] = this.kopniecie(i);
      if (z.typ === 'strata') { const kto = nast.d * 5 + nast.kto; akcje[kto] = { t: t0 + 0.2, typ: 'podanie', kto, ku: od }; }
    } else pilka = [od[0] + (cel[0] - od[0]) * plynnie(u), 0.2, od[1] + (cel[1] - od[1]) * plynnie(u)];
    // Następny kopiący obraca się, zanim dostanie piłkę.
    const potem = this.kopniecie(i + 1);
    if (potem && potem.kto !== strzelec && u > 0.4 && potem.t - this.t < 0.4) akcje[potem.kto] = potem;
    return { ludzie: this.ludzie, pilka, akcje, t: this.t, nr: i };
  }
}

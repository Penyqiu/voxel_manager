import { BOISKO, OS } from '../../config/transmisja.ts';

/** Fizyka piłki na obrazie. Miejsce i chwilę lądowania zna oś czasu, tu powstaje tylko wiarygodna droga między nimi. */
export type Punkt3 = [x: number, y: number, z: number];

const F = OS.pilka;
const POL = BOISKO.dlugosc / 2;
const BOK = BOISKO.szerokosc / 2;
const SLUPEK = BOISKO.bramka / 2;
const DT = 1 / OS.klatekNaSekunde;

/** Część drogi po części czasu: opór powietrza sprawia, że piłka jest najszybsza tuż po kopnięciu. */
export const droga = (u: number): number => (1 - Math.exp(-F.opor * u)) / (1 - Math.exp(-F.opor));
/** Odwrotność: po jakiej części czasu piłka pokona tę część drogi. */
export const poDrodze = (s: number): number => -Math.log(1 - s * (1 - Math.exp(-F.opor))) / F.opor;
/** Wysokość w locie z `y0` do `y1`, który trwa `T` sekund: zwykły rzut w polu ciężkości. */
export const wysokoscLotu = (y0: number, y1: number, T: number, t: number): number =>
  Math.max(F.promien, y0 + ((y1 - y0) * t) / T + (F.ciezar / 2) * t * (T - t));
/** Wysokość końca lotu, przy której piłka minie linię bramkową co najmniej na wysokości `min`. */
export function nadLinia(x0: number, y0: number, x1: number, y1: number, T: number, min: number): number {
  const u = poDrodze((POL * Math.sign(x1) - x0) / (x1 - x0));
  return y1 + Math.max(0, min - wysokoscLotu(y0, y1, T, u * T)) / u;
}
/** Podanie po ziemi podskakuje na nierównej murawie coraz niżej. */
export const poZiemi = (u: number): number => F.promien + F.podskok * Math.abs(Math.sin(3 * Math.PI * u)) * (1 - u);

/** Próbki drogi wewnątrz jednej klatki osi. Ostatnia to położenie na jej końcu. */
export function probki(f: (q: number) => Punkt3): { tor: number[]; koniec: Punkt3 } {
  const tor: number[] = [];
  let koniec: Punkt3 = [0, 0, 0];
  for (let i = 1; i <= F.probek; i++) { koniec = f(i / F.probek); tor.push(...koniec); }
  return { tor, koniec };
}

/** Swobodna piłka: spada, odbija się od murawy, bandy i siatki, a na końcu się toczy. */
export class Swobodna {
  readonly p: Punkt3;
  readonly v: Punkt3;
  /** Kto wpadł do bramki, już z niej nie wyleci: siatka trzyma z tyłu, z boków i od góry. */
  private wBramce: boolean;
  /** Zza linii końcowej piłka sama nie wraca na boisko. */
  private zaLinia = false;
  constructor(p: Punkt3, v: Punkt3) {
    this.p = [...p];
    this.v = [...v];
    this.wBramce = Math.abs(p[0]) > POL && Math.abs(p[0]) < POL + F.siatka.glebokosc && this.wSwietle();
  }
  private wSwietle(): boolean { return Math.abs(this.p[2]) < SLUPEK && this.p[1] < BOISKO.wysokoscBramki; }

  krok(h: number): void {
    const { p, v } = this;
    const przedLinia = Math.abs(p[0]) <= POL;
    const toczy = p[1] <= F.promien + 0.01 && Math.abs(v[1]) < 0.8;
    if (toczy) { p[1] = F.promien; v[1] = 0; } else v[1] -= F.ciezar * h;
    const tlum = Math.exp(-(toczy ? F.toczenie : F.powietrze) * h);
    v[0] *= tlum; v[2] *= tlum;
    for (const i of [0, 1, 2] as const) p[i] += v[i] * h;
    if (p[1] < F.promien) { p[1] = F.promien; v[1] = -v[1] * F.odbicie; v[0] *= F.tarcie; v[2] *= F.tarcie; }
    const odbij = (i: 0 | 1 | 2, granica: number, ile: number): void => { if (Math.abs(p[i]) > granica) { p[i] = Math.sign(p[i]) * granica; v[i] = -v[i] * ile; } };
    if (przedLinia && Math.abs(p[0]) > POL && this.wSwietle()) this.wBramce = true;
    if (this.wBramce) {
      odbij(0, POL + F.siatka.glebokosc, F.siatka.odbicie);
      odbij(2, SLUPEK - F.promien, F.siatka.odbicie);
      if (p[1] > BOISKO.wysokoscBramki - F.promien) { p[1] = BOISKO.wysokoscBramki - F.promien; v[1] = -Math.abs(v[1]) * F.siatka.odbicie; }
      if (Math.abs(p[0]) < POL + F.promien) { p[0] = Math.sign(p[0]) * (POL + F.promien); v[0] = 0; }
    } else {
      if (Math.abs(p[0]) > POL + F.promien) this.zaLinia = true;
      else if (this.zaLinia) { p[0] = Math.sign(p[0]) * (POL + F.promien); v[0] = 0; }
      odbij(0, POL + F.banda, 0.12);
      odbij(2, BOK + F.banda, 0.35);
    }
  }

  /** Ruch przez jedną klatkę osi. */
  klatka(): { tor: number[]; koniec: Punkt3 } {
    return probki(() => { for (let i = 0; i < 4; i++) this.krok(DT / F.probek / 4); return [...this.p]; });
  }
}

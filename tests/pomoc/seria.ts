import { krokMeczu, nowyMecz } from '../../src/sim/match/silnik.ts';
import type { DecyzjaMeczu, Okrzyk, Poziom, StanMeczu, StatyDruzyny, Taktyka, Ton } from '../../src/sim/model/typy.ts';
import { FORMACJE, type Suwak } from '../../src/sim/model/typy.ts';
import { obslugujZadania } from '../../scripts/rownolegle.ts';
import { klubTestowy, meczTestowy, strona } from './druzyny.ts';

export interface ZadanieSerii {
  n: number;
  od?: number;
  poziom?: Poziom;
  a: number;
  b: number;
  tA?: Partial<Taktyka>;
  /** Taktyki rywala, używane po kolei. */
  tB?: Partial<Taktyka>[];
  bonus?: number;
  /** Krzyczy, gdy tylko wolno. */
  okrzyk?: Okrzyk;
  rozmowa?: Ton;
  /** Zamiast całego meczu ostatnie 20 minut od podanej różnicy goli dla A. */
  koncowka?: number;
}
export type Staty = Record<keyof StatyDruzyny, number>;
export interface WynikSerii {
  n: number; wygrane: number; remisy: number; porazki: number; gole: number;
  a: Staty; b: Staty; kontuzje: number; kondycja: number; ocena: number;
}

const SUWAKI: Suwak[] = [-1, 0, 1];
export const WSZYSTKIE_TAKTYKI = FORMACJE.flatMap((formacja) => SUWAKI.flatMap((pressing) =>
  SUWAKI.flatMap((tempo) => SUWAKI.map((nastawienie) => ({ formacja, pressing, tempo, nastawienie })))));

export function seria({ n, od = 0, poziom = 8, a, b, tA = {}, tB = [{}], bonus = 0, okrzyk, rozmowa, koncowka }: ZadanieSerii): WynikSerii {
  const w: WynikSerii = { n, wygrane: 0, remisy: 0, porazki: 0, gole: 0, a: {} as Staty, b: {} as Staty, kontuzje: 0, kondycja: 0, ocena: 0 };
  let ocen = 0;
  // Silnik sam odrzuca okrzyki za wczesne i rozmowy poza przerwą.
  const decyzje: DecyzjaMeczu[] = okrzyk || rozmowa ? Array.from({ length: 200 }, (_, faza) => ({ faza, ...(okrzyk && { okrzyk }), ...(rozmowa && { rozmowa }) })) : [];
  for (let i = od; i < od + n; i++) {
    const A = klubTestowy(i, a, poziom, tA, 1);
    const B = klubTestowy(i + 50_000, b, poziom, tB[i % tB.length], 2);
    // Obie drużyny jako „gracz”: taktyka nie zmienia się w trakcie, więc mierzymy samo ustawienie.
    const dom = strona(A, true, bonus);
    const gosc = strona(B, true);
    const m = koncowka === undefined ? meczTestowy(i * 7 + 1, dom, gosc, decyzje) : ostatnie20(nowyMecz(i * 7 + 1, poziom, dom, gosc), koncowka, decyzje);
    const [x, y] = [m.druzyny[0].staty, m.druzyny[1].staty];
    if (x.gole > y.gole) w.wygrane++; else if (x.gole < y.gole) w.porazki++; else w.remisy++;
    w.gole += (x.gole + y.gole) / n;
    for (const k of Object.keys(x) as (keyof StatyDruzyny)[]) {
      w.a[k] = (w.a[k] ?? 0) + (x[k] ?? 0) / n;
      w.b[k] = (w.b[k] ?? 0) + (y[k] ?? 0) / n;
    }
    for (const z of m.druzyny.flatMap((d) => d.zawodnicy)) {
      if (z.kontuzja) w.kontuzje += 1 / n / 2;
      if (z.wszedl === 0 && z.zszedl < 0) w.kondycja += z.kondycja / 22 / n;
      if (z.wszedl >= 0) { w.ocena += z.ocena; ocen++; }
    }
  }
  w.ocena /= ocen;
  return w;
}

function ostatnie20(m: StanMeczu, roznica: number, decyzje: DecyzjaMeczu[]): StanMeczu {
  while (m.sekunda < 4200) krokMeczu(m);
  m.druzyny.forEach((d, i) => { d.staty.gole = Math.max(0, i ? -roznica : roznica); });
  while (krokMeczu(m, decyzje));
  return m;
}

obslugujZadania(import.meta.url, seria);

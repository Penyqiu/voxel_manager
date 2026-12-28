import { BoxGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshLambertMaterial } from 'three';
import { WIDOK } from '../config/widok3d.ts';
import type { AkcjaOsi, OsFazy, TypAkcji } from '../sim/match/os.ts';
import type { Barwy } from '../sim/model/typy.ts';

export interface Wyglad {
  barwy: Barwy;
  skora: number;
  wlosy: number;
  fryzura: number;
  bramkarz: boolean;
}
export const SKORA = ['#f0c8a0', '#e3b48a', '#d9a577', '#b98258'];
export const WLOSY = ['#2b1d14', '#5a3a1e', '#8a5a2b', '#c99a4b', '#1b1b1b', '#9c9c98'];

/** Części jednej postaci. Tors z ośmiu kostek pozwala pokazać pasy, połówki i szarfę bez tekstur. */
const CZESCI = 23;
const TORS = 8;
const I = new Matrix4();
const A = new Matrix4();
const BA = new Matrix4();
const CZ = new Matrix4();
const K = new Color();

interface Poza { bieg: number; nachylenie: number; przechyl: number; y: number; rece: [number, number]; receBok: number; nogi: [number, number]; obrot: number }

/** Jedna siatka na wszystkich ludzi na boisku: jedno wywołanie rysowania. */
export class Postacie {
  readonly siatka: InstancedMesh;
  private readonly faza: Float32Array;
  private readonly kat: Float32Array;
  private readonly px: Float32Array;
  private readonly pz: Float32Array;
  private readonly v: Float32Array;
  readonly ilu: number;

  constructor(wyglady: readonly Wyglad[], cien: boolean) {
    this.ilu = wyglady.length;
    this.siatka = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial(), this.ilu * CZESCI);
    this.siatka.instanceMatrix.setUsage(DynamicDrawUsage);
    this.siatka.castShadow = cien;
    // Ludzie są zawsze na boisku w kadrze, a liczenie granic co klatkę kosztuje więcej niż rysowanie.
    this.siatka.frustumCulled = false;
    this.faza = new Float32Array(this.ilu);
    this.kat = new Float32Array(this.ilu);
    this.px = new Float32Array(this.ilu).fill(NaN);
    this.pz = new Float32Array(this.ilu).fill(NaN);
    this.v = new Float32Array(this.ilu);
    wyglady.forEach((w, i) => { this.koloruj(i, w); this.faza[i] = i * 1.7; });
    for (let i = 0; i < this.ilu * CZESCI; i++) this.siatka.setMatrixAt(i, I.makeScale(0, 0, 0));
  }

  private koloruj(i: number, w: Wyglad): void {
    const b = w.barwy;
    const [k, d] = [b.koszulka, b.dodatek];
    const tors = b.wzor === 'pasy' ? [k, d, k, d, k, d, k, d] : b.wzor === 'polowki' ? [k, k, d, d, k, k, d, d] : b.wzor === 'szarfa' ? [k, k, d, d, d, d, k, k] : Array<string>(TORS).fill(k);
    const skora = SKORA[w.skora % 4]!;
    const wlosy = w.fryzura === 0 ? skora : WLOSY[w.wlosy % 6]!;
    const rekaw = b.wzor === 'gladkie' ? d : k;
    const dlon = w.bramkarz ? '#f4f4ee' : skora;
    const kolory = [...tors, skora, wlosy, wlosy, rekaw, rekaw, skora, skora, dlon, dlon, b.spodenki, b.spodenki, k, k, '#1b1b1b', '#1b1b1b'];
    kolory.forEach((c, j) => this.siatka.setColorAt(i * CZESCI + j, K.set(c)));
  }

  /** Po cięciu montażowym nie liczymy prędkości ze skoku pozycji. */
  zapomnij(): void { this.px.fill(NaN); }

  ustaw(i: number, x: number, z: number, dt: number, akcja: AkcjaOsi | undefined, t: number, patrzX: number, patrzZ: number): void {
    const baza = i * CZESCI;
    if (Number.isNaN(x)) {
      for (let j = 0; j < CZESCI; j++) this.siatka.setMatrixAt(baza + j, I.makeScale(0, 0, 0));
      this.px[i] = NaN;
      return;
    }
    let [dx, dz] = [x - this.px[i]!, z - this.pz[i]!];
    if (Number.isNaN(dx)) { dx = 0; dz = 0; this.v[i] = 0; this.kat[i] = Math.atan2(patrzX - x, patrzZ - z); }
    this.px[i] = x;
    this.pz[i] = z;
    const d = Math.hypot(dx, dz);
    if (dt > 0) this.v[i] = this.v[i]! + (Math.min(12, d / dt) - this.v[i]!) * Math.min(1, dt * 9);
    const v = this.v[i]!;
    this.faza[i] = this.faza[i]! + d * 1.35;
    // W biegu patrzy przed siebie, stojąc obraca się do piłki.
    const cel = v > 1.6 && d > 1e-4 ? Math.atan2(dx, dz) : Math.atan2(patrzX - x, patrzZ - z);
    let dk = cel - this.kat[i]!;
    dk = Math.atan2(Math.sin(dk), Math.cos(dk));
    this.kat[i] = this.kat[i]! + dk * Math.min(1, dt * 10);
    this.rysuj(baza, x, z, this.kat[i]!, poza(v, this.faza[i]!, akcja, t));
  }

  private rysuj(baza: number, x: number, z: number, kat: number, p: Poza): void {
    const s = WIDOK.skalaLudzi;
    A.makeTranslation(x, p.y * s, z);
    A.multiply(BA.makeRotationY(kat + p.obrot)).multiply(BA.makeScale(s, s, s));
    // Upadek i wślizg obracają całą postać wokół stóp.
    A.multiply(BA.makeRotationX(p.nachylenie)).multiply(BA.makeRotationZ(p.przechyl));
    const kloc = (j: number, m: Matrix4, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number): void => {
      CZ.makeScale(sx, sy, sz);
      CZ.setPosition(cx, cy, cz);
      this.siatka.setMatrixAt(baza + j, I.multiplyMatrices(m, CZ));
    };
    for (let j = 0; j < TORS; j++) kloc(j, A, -0.195 + (j % 4) * 0.13, j < 4 ? 1.27 : 0.98, 0, 0.131, 0.3, 0.28);
    kloc(8, A, 0, 1.6, 0, 0.32, 0.34, 0.32);
    kloc(9, A, 0, 1.78, -0.02, 0.36, 0.1, 0.36);
    kloc(10, A, 0, 1.68, -0.16, 0.35, 0.2, 0.06);
    for (const r of [0, 1] as const) {
      const bok = r ? 1 : -1;
      const ramie = LOKALNA.copy(A).multiply(BA.makeTranslation(bok * 0.34, 1.38, 0)).multiply(BA.makeRotationZ(bok * p.receBok)).multiply(BA.makeRotationX(p.rece[r]));
      kloc(11 + r, ramie, 0, -0.12, 0, 0.16, 0.28, 0.18);
      kloc(13 + r, ramie, 0, -0.36, 0, 0.13, 0.24, 0.14);
      kloc(15 + r, ramie, 0, -0.52, 0, 0.14, 0.12, 0.15);
      const noga = LOKALNA.copy(A).multiply(BA.makeTranslation(bok * 0.14, 0.84, 0)).multiply(BA.makeRotationX(p.nogi[r]));
      kloc(17 + r, noga, 0, -0.17, 0, 0.23, 0.36, 0.26);
      kloc(19 + r, noga, 0, -0.52, 0, 0.17, 0.4, 0.18);
      kloc(21 + r, noga, 0, -0.77, 0.06, 0.18, 0.12, 0.32);
    }
  }
  koniecKlatki(): void { this.siatka.instanceMatrix.needsUpdate = true; }
  zwolnij(): void { this.siatka.geometry.dispose(); (this.siatka.material as MeshLambertMaterial).dispose(); this.siatka.dispose(); }
}
const LOKALNA = new Matrix4();

const CZAS: Record<TypAkcji, number> = { podanie: 0.35, strzal: 0.55, wslizg: 0.9, interwencja: 1.1, radosc: 4, upadek: 1.6, glowka: 0.6, kartka: 1.4 };
/** Zamach zaczyna się tuż przed kopnięciem, żeby stopa trafiła w piłkę w chwili akcji. */
const PRZED: Partial<Record<TypAkcji, number>> = { podanie: 0.12, strzal: 0.2, glowka: 0.25, wslizg: 0.25, interwencja: 0.15 };

export function trwajacaAkcja(f: OsFazy, t: number, kto: number): AkcjaOsi | undefined {
  let w: AkcjaOsi | undefined;
  for (const a of f.akcje) if (a.kto === kto && t >= a.t - (PRZED[a.typ] ?? 0) && t <= a.t + CZAS[a.typ]) w = a;
  return w;
}

const luk = (u: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, u)));

function poza(v: number, faza: number, a: AkcjaOsi | undefined, t: number): Poza {
  const w = Math.min(1, v / 6);
  const m = Math.sin(faza) * w;
  const p: Poza = {
    bieg: w, nachylenie: w * 0.16, przechyl: 0, y: Math.abs(Math.cos(faza)) * 0.05 * w, obrot: 0,
    rece: [m * 0.95 - 0.15 * w, -m * 0.95 - 0.15 * w], receBok: 0.1, nogi: [-m * 0.95, m * 0.95],
  };
  if (!a) return p;
  const przed = PRZED[a.typ] ?? 0;
  const u = (t - a.t + przed) / (CZAS[a.typ] + przed);
  switch (a.typ) {
    case 'podanie': case 'strzal': {
      // Najpierw noga w tył, w chwili akcji mocno w przód.
      const sila = a.typ === 'strzal' ? 1.5 : 0.95;
      const k = t < a.t ? 0.9 * luk((t - a.t + przed) / (przed * 2)) : -sila * luk(0.5 + (0.5 * (t - a.t)) / CZAS[a.typ]);
      p.nogi = [0.15, k];
      p.rece = [k * 0.7, -k * 0.7];
      p.receBok = 0.45;
      p.nachylenie = a.typ === 'strzal' ? -0.12 : 0;
      break;
    }
    case 'glowka': p.y = 0.75 * luk(u); p.nachylenie = 0.35 * Math.sin(u * Math.PI * 2); p.receBok = 0.7; break;
    case 'wslizg': { const x = luk(u); p.nachylenie = -1.15 * x; p.nogi = [-0.35 * x, 0.25 * x]; p.receBok = 0.9 * x; p.y = 0.12 * x; break; }
    case 'interwencja': {
      const x = Math.min(1, u * 2.2) * (u > 0.8 ? (1 - u) / 0.2 : 1);
      p.przechyl = -(a.strona ?? 1) * 1.35 * x;
      p.y = 0.5 * luk(u * 1.4);
      p.rece = [-2.9 * x, -2.9 * x];
      break;
    }
    case 'radosc': { const x = luk(u * 1.02); p.rece = [-2.8 * x, -2.8 * x]; p.receBok = 0.35; p.y += Math.abs(Math.sin(t * 7)) * 0.35 * x; break; }
    case 'upadek': { const x = Math.min(1, u * 4) * (u > 0.8 ? (1 - u) / 0.2 : 1); p.nachylenie = 1.45 * x; p.y = 0.12 * x; p.rece = [-2.4 * x, -2.2 * x]; break; }
    case 'kartka': p.rece = [0.2, 0.2]; p.receBok = 0.8 * luk(u); break;
  }
  return p;
}

import { BoxGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { RAGDOLL, WIDOK } from '../config/widok3d.ts';
import { SKORA, WLOSY } from '../config/ludzie.ts';
import type { AkcjaOsi, OsFazy, TypAkcji } from '../sim/match/os.ts';
import type { Barwy } from '../sim/model/typy.ts';
import type { Fryzura, Twarz, Zarost } from '../sim/model/twarz.ts';
import { iloczyn, KOSCI, norma, podciecie, PUNKT, PUNKTOW, Ragdoll, type Przeszkoda } from './ragdoll.ts';

export interface Wyglad {
  barwy: Barwy;
  twarz: Twarz;
  bramkarz: boolean;
}

type Kloc = readonly [cx: number, cy: number, cz: number, sx: number, sy: number, sz: number];
const BRAK: Kloc = [0, 0, 0, 0, 0, 0];
/** Fryzury z trzech klocków: góra, tył i dodatek. Środek głowy leży na wysokości 1,6, twarz patrzy w stronę +z. */
const FRYZURY: Record<Fryzura, readonly [Kloc, Kloc, Kloc]> = {
  lysy: [BRAK, BRAK, BRAK], zakola: [BRAK, [0, 1.66, -0.15, 0.36, 0.16, 0.08], [0, 1.68, -0.06, 0.37, 0.08, 0.14]],
  jez: [[0, 1.775, -0.01, 0.34, 0.05, 0.34], [0, 1.7, -0.16, 0.34, 0.16, 0.04], BRAK],
  grzywka: [[0, 1.78, 0, 0.37, 0.1, 0.37], [0, 1.66, -0.16, 0.36, 0.24, 0.07], [0, 1.73, 0.17, 0.35, 0.08, 0.04]],
  przedzialek: [[0, 1.79, -0.02, 0.36, 0.09, 0.36], [0, 1.67, -0.16, 0.35, 0.22, 0.06], [-0.1, 1.84, 0.03, 0.17, 0.05, 0.28]],
  loki: [[0, 1.82, -0.02, 0.44, 0.17, 0.42], [0, 1.66, -0.16, 0.44, 0.24, 0.13], [0, 1.94, -0.02, 0.3, 0.09, 0.3]],
  plereza: [[0, 1.78, -0.01, 0.36, 0.09, 0.36], [0, 1.56, -0.18, 0.37, 0.44, 0.08], BRAK],
  dlugie: [[0, 1.79, -0.01, 0.39, 0.1, 0.38], [0, 1.54, -0.17, 0.42, 0.5, 0.12], [0, 1.62, -0.05, 0.41, 0.28, 0.12]],
  irokez: [[0, 1.85, -0.02, 0.09, 0.18, 0.34], [0, 1.68, -0.17, 0.09, 0.24, 0.05], BRAK],
};
const ZAROSTY: Record<Zarost, Kloc> = {
  brak: BRAK, szczecina: [0, 1.48, 0.158, 0.27, 0.09, 0.012], wasy: [0, 1.545, 0.17, 0.19, 0.045, 0.035], broda: [0, 1.46, 0.13, 0.3, 0.14, 0.1], kozia: [0, 1.45, 0.165, 0.1, 0.11, 0.05], bokobrody: [0, 1.58, 0.05, 0.345, 0.17, 0.07],
};
/** Części jednej postaci. Tors z ośmiu kostek pozwala pokazać pasy, połówki i szarfę bez tekstur. */
const CZESCI = 28;
const TORS = 8;
const I = new Matrix4();
const A = new Matrix4();
const BA = new Matrix4();
const CZ = new Matrix4();
const K = new Color();

interface Poza { bieg: number; nachylenie: number; przechyl: number; y: number; rece: [number, number]; receBok: number; nogi: [number, number]; obrot: number }

/** Upadek: najpierw fizyka, potem przejście z ostatniej pozy ragdolla do animacji. */
interface Upadek { r: Ragdoll; poza: { p: Vector3; q: Quaternion }[] | null; wstaje: number }

/** Jedna siatka na wszystkich ludzi na boisku: jedno wywołanie rysowania. */
export class Postacie {
  readonly siatka: InstancedMesh;
  private readonly faza: Float32Array;
  private readonly kat: Float32Array;
  private readonly px: Float32Array;
  private readonly pz: Float32Array;
  private readonly v: Float32Array;
  readonly ilu: number;
  private readonly upadki = new Map<number, Upadek>();
  /** Włosy, zarost, okulary i oczy: klocki głowy różne u każdego. */
  private readonly glowy: Kloc[][] = [];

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
    const tors = b.wzor === 'pasy' ? [k, d, k, d, k, d, k, d] : b.wzor === 'polowki' ? [k, k, d, d, k, k, d, d] : b.wzor === 'szarfa' ? [k, k, d, k, k, d, k, k] : Array<string>(TORS).fill(k);
    const t = w.twarz;
    const skora = SKORA[t.skora]!;
    const wlosy = WLOSY[t.wlosy]!;
    const [gora, tyl, reszta] = FRYZURY[t.fryzura];
    this.glowy[i] = [gora, tyl, reszta, ZAROSTY[t.zarost], t.okulary ? [0, 1.63, 0.165, 0.33, 0.07, 0.03] : BRAK, [-0.075, 1.63, 0.158, 0.05, 0.065, 0.012], [0.075, 1.63, 0.158, 0.05, 0.065, 0.012]];
    const rekaw = b.wzor === 'gladkie' ? d : k;
    const dlon = w.bramkarz ? '#f4f4ee' : skora;
    const kolory = [...tors, skora, wlosy, wlosy, rekaw, rekaw, skora, skora, dlon, dlon, b.spodenki, b.spodenki, k, k, '#1b1b1b', '#1b1b1b', wlosy, t.zarost === 'szczecina' ? '#8a6a55' : wlosy, '#20242c', '#2a1d16', '#2a1d16'];
    kolory.forEach((c, j) => this.siatka.setColorAt(i * CZESCI + j, K.set(c)));
  }

  /** Ten sam numer, inny człowiek. */
  przebierz(i: number, w: Wyglad): void { this.koloruj(i, w); this.siatka.instanceColor!.needsUpdate = true; }

  /** Po cięciu montażowym nie liczymy prędkości ze skoku pozycji. */
  zapomnij(): void { this.px.fill(NaN); this.upadki.clear(); }

  /** Miejsce i kierunek twarzy, z której w mrozie leci para. */
  usta(i: number): [x: number, z: number, kat: number] { return [this.px[i]!, this.pz[i]!, this.kat[i]!]; }
  upada(i: number): boolean { return this.upadki.has(i); }
  /** Czy ciało leży i nie powinno jeszcze gonić osi czasu. */
  lezy(i: number): boolean { const u = this.upadki.get(i); return !!u && u.wstaje < 0.5; }

  /** Podcina zawodnika: poza z ostatniej klatki staje się szkieletem z prędkością biegu i pchnięciem w stronę dx, dz. */
  przewroc(i: number, vx: number, vz: number, dx: number, dz: number, los: number): void {
    if (this.upadki.has(i) || Number.isNaN(this.px[i]!)) return;
    const p = new Float64Array(PUNKTOW * 3);
    const wpisz = (nr: number, j: number, y: number): void => {
      // Koniec kości to przesunięcie wzdłuż klocka z ostatniej klatki.
      this.siatka.getMatrixAt(i * CZESCI + j, I);
      I.decompose(POZ, OBR, SKALA);
      const v = WEK.set(0, y * WIDOK.skalaLudzi, 0).applyQuaternion(OBR).add(POZ);
      p.set([v.x, Math.max(0.05, v.y), v.z], nr * 3);
    };
    for (const r of [0, 1]) {
      wpisz(PUNKT.bark + r, 11 + r, 0.12);
      wpisz(PUNKT.lokiec + r, 11 + r, -0.14);
      wpisz(PUNKT.dlon + r, 13 + r, -0.2);
      wpisz(PUNKT.biodro + r, 17 + r, 0.17);
      wpisz(PUNKT.kolano + r, 17 + r, -0.19);
      wpisz(PUNKT.stopa + r, 19 + r, -0.28);
    }
    wpisz(PUNKT.glowa, 8, 0.04);
    this.upadki.set(i, { r: new Ragdoll(p, podciecie(vx, vz, dx, dz, los)), poza: null, wstaje: 0 });
  }

  /** Fizyka upadku w czasie meczu. Zwraca miejsce bioder, dopóki zawodnik nie stanie na nogach. */
  fizyka(i: number, dt: number, przeszkody: readonly Przeszkoda[]): [number, number] | null {
    const u = this.upadki.get(i);
    if (!u) return null;
    if (u.r.czas < RAGDOLL.lezy) u.r.ruch(dt, przeszkody);
    else u.wstaje = Math.min(1, u.wstaje + dt / RAGDOLL.wstaje);
    if (u.wstaje >= 1) { this.upadki.delete(i); return null; }
    const [x, , z] = u.r.srodek(PUNKT.biodro);
    return u.wstaje < 0.5 ? [x, z] : null;
  }

  ustaw(i: number, x: number, z: number, dt: number, akcja: AkcjaOsi | undefined, t: number, patrzX: number, patrzZ: number, chwianie = 0, pchX = 0, pchZ = 0): void {
    const baza = i * CZESCI;
    if (Number.isNaN(x)) {
      for (let j = 0; j < CZESCI; j++) this.siatka.setMatrixAt(baza + j, I.makeScale(0, 0, 0));
      this.px[i] = NaN;
      this.upadki.delete(i);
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
    const upadek = this.upadki.get(i);
    if (upadek && !upadek.wstaje) { this.rysujRagdoll(baza, upadek.r); return; }
    const p = poza(v, this.faza[i]!, akcja, t);
    if (chwianie > 0) {
      // Pchnięcie z układu boiska przeliczone na przód i bok postaci.
      const [s, c] = [Math.sin(this.kat[i]!), Math.cos(this.kat[i]!)];
      const w = Math.sin(Math.PI * Math.min(1, chwianie)) * 0.5;
      p.nachylenie += (pchX * s + pchZ * c) * w;
      p.przechyl -= (pchX * c - pchZ * s) * w;
      p.receBok += w * 1.6;
    }
    if (upadek) {
      upadek.poza ??= Array.from({ length: CZESCI }, (_, j) => {
        this.siatka.getMatrixAt(baza + j, I);
        const [q, o] = [new Vector3(), new Quaternion()];
        I.decompose(q, o, SKALA);
        return { p: q, q: o };
      });
      this.rysuj(baza, x, z, this.kat[i]!, p);
      const e = upadek.wstaje * upadek.wstaje * (3 - 2 * upadek.wstaje);
      upadek.poza.forEach((stara, j) => {
        this.siatka.getMatrixAt(baza + j, I);
        I.decompose(POZ, OBR, SKALA);
        POZ.lerpVectors(stara.p, POZ, e);
        OBR.slerpQuaternions(stara.q, WYNIK.copy(OBR), e);
        this.siatka.setMatrixAt(baza + j, I.compose(POZ, OBR, SKALA));
      });
      return;
    }
    this.rysuj(baza, x, z, this.kat[i]!, p);
  }

  /** Włosy, zarost, okulary i oczy na głowie, której układ zaczyna się na wysokości `od`. */
  private glowa(baza: number, m: Matrix4, od: number): void {
    this.glowy[baza / CZESCI]!.forEach(([cx, cy, cz, sx, sy, sz], n) => {
      CZ.makeScale(sx, sy, sz);
      CZ.setPosition(cx, cy - od, cz);
      this.siatka.setMatrixAt(baza + (n < 2 ? 9 + n : 21 + n), I.multiplyMatrices(m, CZ));
    });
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
    this.glowa(baza, A, 0);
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

  /** Te same klocki co w animacji, ale osadzone na kościach ragdolla. */
  private rysujRagdoll(baza: number, r: Ragdoll): void {
    const s = WIDOK.skalaLudzi;
    const [ox, oy, oz] = r.osie();
    const wezel = (m: Matrix4, x: readonly number[], y: readonly number[], z: readonly number[], p: readonly number[]): Matrix4 =>
      m.set(x[0]! * s, y[0]! * s, z[0]! * s, p[0]!, x[1]! * s, y[1]! * s, z[1]! * s, p[1]!, x[2]! * s, y[2]! * s, z[2]! * s, p[2]!, 0, 0, 0, 1);
    const punkt = (n: number): number[] => [r.p[n * 3]!, r.p[n * 3 + 1]!, r.p[n * 3 + 2]!];
    const kloc = (j: number, m: Matrix4, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number): void => {
      CZ.makeScale(sx, sy, sz);
      CZ.setPosition(cx, cy, cz);
      this.siatka.setMatrixAt(baza + j, I.multiplyMatrices(m, CZ));
    };
    /** Układ kości: oś y od końca do początku, przód jak najbliżej przodu tułowia. */
    const kosc = (od: number[], doo: number[]): Matrix4 => {
      const y = norma([od[0]! - doo[0]!, od[1]! - doo[1]!, od[2]! - doo[2]!]);
      let x = iloczyn(y, oz);
      if (Math.hypot(...x) < 0.05) x = ox;
      x = norma(x);
      return wezel(LOKALNA, x, y, iloczyn(x, y), od);
    };
    wezel(A, ox, oy, oz, r.srodek(PUNKT.biodro));
    for (let j = 0; j < TORS; j++) kloc(j, A, -0.195 + (j % 4) * 0.13, (j < 4 ? 1.27 : 0.98) - 0.84, 0, 0.131, 0.3, 0.28);
    const kark = r.srodek(PUNKT.bark);
    const g = kosc(punkt(PUNKT.glowa), kark);
    kloc(8, g, 0, -0.04, 0, 0.32, 0.34, 0.32);
    this.glowa(baza, g, 1.64);
    for (const k of [0, 1]) {
      const [bark, lokiec, biodro, kolano] = [punkt(PUNKT.bark + k), punkt(PUNKT.lokiec + k), punkt(PUNKT.biodro + k), punkt(PUNKT.kolano + k)];
      kloc(11 + k, kosc(bark, lokiec), 0, -0.12, 0, 0.16, 0.28, 0.18);
      const przedramie = kosc(lokiec, punkt(PUNKT.dlon + k));
      kloc(13 + k, przedramie, 0, -0.36 + KOSCI.ramie, 0, 0.13, 0.24, 0.14);
      kloc(15 + k, przedramie, 0, -0.52 + KOSCI.ramie, 0, 0.14, 0.12, 0.15);
      kloc(17 + k, kosc(biodro, kolano), 0, -0.17, 0, 0.23, 0.36, 0.26);
      const lydka = kosc(kolano, punkt(PUNKT.stopa + k));
      kloc(19 + k, lydka, 0, -0.52 + KOSCI.udo, 0, 0.17, 0.4, 0.18);
      kloc(21 + k, lydka, 0, -0.77 + KOSCI.udo, 0.06, 0.18, 0.12, 0.32);
    }
  }
  koniecKlatki(): void { this.siatka.instanceMatrix.needsUpdate = true; }
  zwolnij(): void { this.siatka.geometry.dispose(); (this.siatka.material as MeshLambertMaterial).dispose(); this.siatka.dispose(); }
}
const LOKALNA = new Matrix4();
const [POZ, SKALA, WEK] = [new Vector3(), new Vector3(), new Vector3()];
const [OBR, WYNIK] = [new Quaternion(), new Quaternion()];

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
    case 'radosc': {
      const x = luk(u * 1.02);
      const wejscie = Math.min(1, u * 5) * Math.min(1, (1 - u) * 6);
      // Samolot, ślizg na kolanach, kołyska dla nowo narodzonego i zaciśnięta pięść.
      if (a.strona === 1) { p.receBok = 1.45 * wejscie; p.rece = [0, 0]; p.nachylenie = 0.28 * wejscie; p.przechyl = Math.sin(t * 3.2) * 0.28 * wejscie; break; }
      if (a.strona === 2) { p.y = -0.6 * wejscie; p.nogi = [1.45 * wejscie, 1.45 * wejscie]; p.nachylenie = -0.18 * wejscie; p.rece = [-2.2 * wejscie, -2.2 * wejscie]; p.receBok = 0.7 * wejscie; break; }
      if (a.strona === 3) { p.rece = [-1.25 * wejscie, -1.25 * wejscie]; p.receBok = -0.22 * wejscie; p.przechyl = Math.sin(t * 5) * 0.16 * wejscie; break; }
      if (a.strona === 4) { p.rece = [-2.6 * wejscie + Math.sin(t * 13) * 0.45 * wejscie, 0.3]; p.receBok = 0.2; p.y += Math.abs(Math.sin(t * 6)) * 0.18 * wejscie; break; }
      p.rece = [-2.8 * x, -2.8 * x]; p.receBok = 0.35; p.y += Math.abs(Math.sin(t * 7)) * 0.35 * x;
      break;
    }
    // Upadek liczy fizyka, a wstawanie przejście do zwykłej pozy.
    case 'upadek': break;
    case 'kartka': p.rece = [0.2, 0.2]; p.receBok = 0.8 * luk(u); break;
  }
  return p;
}

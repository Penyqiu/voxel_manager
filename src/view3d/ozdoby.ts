import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3, type IUniform,
} from 'three';
import type { Epoka } from '../config/epoka.ts';
import { BOISKO } from '../config/transmisja.ts';
import { EFEKTY, WIDOK, ZWIERZETA } from '../config/widok3d.ts';
import { Bryly, kostka } from './bryly.ts';
import type { Postacie } from './postacie.ts';

const [M, Q, K] = [new Matrix4(), new Quaternion(), new Color()];
const [P, S, X, Y, Z] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const PION = new Vector3(0, 1, 0);
const ZERO = new Matrix4().makeScale(0, 0, 0);
const plotno = (szer: number, wys: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  [c.width, c.height] = [szer, wys];
  return [c, c.getContext('2d')!];
};
/** Jasność barwy od 0 do 1, tak jak widzi ją oko. */
export const jasnosc = (kolor: string): number => { K.set(kolor).convertLinearToSRGB(); return K.r * 0.3 + K.g * 0.59 + K.b * 0.11; };

/** Numery na plecach wszystkich zawodników w jednym wywołaniu rysowania. */
export class Numery {
  readonly siatka: Mesh;
  private readonly poz: Float32Array;
  private readonly norm: Float32Array;
  private readonly ile: number;
  /** `barwy` to kolor koszulki każdej osoby, `null` zostawia plecy bez numeru. */
  constructor(barwy: readonly (string | null)[], naDruzyne: number) {
    this.ile = barwy.length;
    const [KOM, KOL] = [64, 8];
    const wierszy = Math.ceil(naDruzyne / KOL);
    // Każda barwa koszulki ma własny zestaw cyfr na gładkim polu, więc numer widać także na paskach.
    const kolory = [...new Set(barwy.filter((b) => b !== null))];
    const rzedow = Math.max(1, wierszy * kolory.length);
    const [c, g] = plotno(KOL * KOM, rzedow * KOM);
    g.font = '700 50px "Barlow Condensed", "Arial Narrow", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 6;
    kolory.forEach((kolor, k) => { for (let n = 0; n < naDruzyne; n++) {
      const [x, y] = [((n % KOL) + 0.5) * KOM, (Math.floor(n / KOL) + k * wierszy + 0.54) * KOM];
      const jasny = jasnosc(kolor) < 0.55;
      g.fillStyle = kolor;
      g.fillRect(x - 29, y - 28, 58, 54);
      g.strokeStyle = jasny ? '#1a1722' : '#ffffff';
      g.fillStyle = jasny ? '#ffffff' : '#1a1722';
      g.strokeText(String(n + 1), x, y);
      g.fillText(String(n + 1), x, y);
    } });
    const uv = new Float32Array(this.ile * 8);
    const idx: number[] = [];
    barwy.forEach((b, i) => {
      const n = i % naDruzyne;
      const [u, v] = [(n % KOL) / KOL, Math.floor(n / KOL) + (b === null ? 0 : kolory.indexOf(b) * wierszy)];
      const [u1, v0, v1] = [u + 1 / KOL, 1 - v / rzedow, 1 - (v + 1) / rzedow];
      uv.set([u, v0, u1, v0, u1, v1, u, v1], i * 8);
      if (b !== null) idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
    });
    this.poz = new Float32Array(this.ile * 12);
    this.norm = new Float32Array(this.ile * 12);
    const geo = new BufferGeometry().setAttribute('position', new BufferAttribute(this.poz, 3).setUsage(DynamicDrawUsage)).setAttribute('normal', new BufferAttribute(this.norm, 3).setUsage(DynamicDrawUsage)).setAttribute('uv', new BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    this.siatka = new Mesh(geo, new MeshLambertMaterial({ map: t, transparent: true, side: DoubleSide, depthWrite: false }));
    this.siatka.frustumCulled = false;
    this.siatka.renderOrder = 2;
  }
  ruch(ludzie: Postacie): void {
    for (let i = 0; i < this.ile; i++) {
      if (!ludzie.plecy(i, P, X, Y, Z)) { this.poz.fill(0, i * 12, i * 12 + 12); continue; }
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], j) => {
        const n = i * 12 + j * 3;
        // Widziany od tyłu, więc lewa krawędź cyfry leży po stronie +x postaci.
        this.poz[n] = P.x + X.x * a! + Y.x * b!;
        this.poz[n + 1] = P.y + X.y * a! + Y.y * b!;
        this.poz[n + 2] = P.z + X.z * a! + Y.z * b!;
        this.norm.set([Z.x, Z.y, Z.z], n);
      });
    }
    for (const a of ['position', 'normal']) this.siatka.geometry.getAttribute(a).needsUpdate = true;
  }
}

/** Cienka ciemna obwódka: te same klocki, trochę większe i rysowane tylko od tyłu. */
export function obwodka(ludzie: InstancedMesh, grubosc: number, ile: number): InstancedMesh {
  const mat = new MeshBasicMaterial({ color: '#10180e', side: BackSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 bok = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vec3 transformed = position + sign(position) * ${grubosc.toFixed(3)} / max(bok, vec3(.001)) * step(.001, bok.x);`);
  };
  const m = new InstancedMesh(ludzie.geometry, mat, ile);
  m.instanceMatrix = ludzie.instanceMatrix;
  m.frustumCulled = false;
  return m;
}

/** Łaty klasyczne, potem srebrne i granatowe, a na końcu jaskrawe. */
const PILKI = [
  { tlo: '#ffffff', lata: '#1d1d24', obwodka: '#ffffff' }, { tlo: '#f4f4f0', lata: '#1f3f8f', obwodka: '#b9c2cc' },
  { tlo: '#ffffff', lata: '#ffd21f', obwodka: '#e0452f' }, { tlo: '#ffffff', lata: '#7a2bd6', obwodka: '#3fe0c5' },
] as const;

/** Piłka z ciemnymi łatami, która toczy się i obraca w locie. */
export class Pilka {
  readonly siatka: Mesh;
  private readonly poprzednia = new Vector3(NaN, 0, 0);
  constructor(promien: number, snieg: boolean, cien: boolean, epoka: Epoka = 0) {
    const g = new IcosahedronGeometry(promien, 3);
    const srodki: Vector3[] = [];
    const naroza = new IcosahedronGeometry(1, 0).getAttribute('position');
    for (let i = 0; i < naroza.count; i++) srodki.push(new Vector3().fromBufferAttribute(naroza, i));
    const p = g.getAttribute('position');
    const barwy = new Float32Array(p.count * 3);
    const w = snieg ? { tlo: '#ff6a13', lata: '#3a1400', obwodka: '#ff6a13' } : PILKI[epoka]!;
    const [jasna, ciemna, obwodka] = [new Color(w.tlo), new Color(w.lata), new Color(w.obwodka)];
    for (let i = 0; i < p.count; i += 3) {
      P.set(0, 0, 0);
      for (let j = 0; j < 3; j++) P.add(S.fromBufferAttribute(p, i + j));
      P.normalize();
      const blisko = Math.max(...srodki.map((q) => q.dot(P)));
      const k = blisko > (epoka === 0 || snieg ? 0.955 : 0.97) ? ciemna : blisko > 0.9 ? obwodka : jasna;
      for (let j = 0; j < 3; j++) k.toArray(barwy, (i + j) * 3);
    }
    g.setAttribute('color', new BufferAttribute(barwy, 3));
    this.siatka = new Mesh(g, new MeshLambertMaterial({ vertexColors: true, emissive: snieg ? '#5a1c00' : '#3c3c3c' }));
    this.siatka.castShadow = cien;
  }
  ustaw(x: number, y: number, z: number): void {
    const m = this.siatka;
    const [dx, dz] = [x - this.poprzednia.x, z - this.poprzednia.z];
    const d = Math.hypot(dx, dz);
    // Powyżej pół obrotu na klatkę oko widziałoby ruch do tyłu.
    if (d > 1e-4 && d < 4) m.quaternion.premultiply(Q.setFromAxisAngle(P.set(dz / d, 0, -dx / d), Math.min(1.1, d / WIDOK.pilka)));
    m.position.set(x, y, z);
    this.poprzednia.set(x, y, z);
  }
}

/** Miękkie plamy cienia tuż pod stopami i pod piłką. Dzięki nim widać, gdzie spadnie wysoka piłka, także bez cieni od słońca. */
export class Plamy {
  readonly siatka: InstancedMesh;
  constructor(ile: number) {
    const [c, g] = plotno(64, 64);
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(0,0,0,.62)');
    r.addColorStop(0.55, 'rgba(0,0,0,.36)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    this.siatka = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), ile);
    this.siatka.instanceMatrix.setUsage(DynamicDrawUsage);
    this.siatka.frustumCulled = false;
    this.siatka.renderOrder = 1;
    for (let i = 0; i < ile; i++) this.siatka.setMatrixAt(i, ZERO);
  }
  ustaw(i: number, x: number, z: number, r: number): void { this.siatka.setMatrixAt(i, Number.isNaN(x) ? ZERO : M.makeScale(r * 2, 1, r * 2).setPosition(x, 0.045, z)); }
  gotowe(): void { this.siatka.instanceMatrix.needsUpdate = true; }
}

/** Grudki ziemi, śniegu albo krople wody wyrzucane spod butów i piłki. */
export class Grudki {
  readonly siatka: InstancedMesh;
  private readonly d: { p: Vector3; v: Vector3; r: number; t: number }[] = [];
  private nr = 0;
  constructor() {
    this.siatka = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial(), EFEKTY.grudek);
    this.siatka.instanceMatrix.setUsage(DynamicDrawUsage);
    this.siatka.frustumCulled = false;
    for (let i = 0; i < EFEKTY.grudek; i++) { this.d.push({ p: new Vector3(), v: new Vector3(), r: 0, t: 0 }); this.siatka.setMatrixAt(i, ZERO); this.siatka.setColorAt(i, K.set('#5d4527')); }
  }
  /** `vx`, `vz`: w którą stronę lecą. */
  rzuc(x: number, z: number, vx: number, vz: number, ile: number, kolory: readonly string[], sila = 1): void {
    for (let i = 0; i < ile; i++) {
      const n = this.nr++ % EFEKTY.grudek;
      const g = this.d[n]!;
      g.p.set(x + (Math.random() - 0.5) * 0.5, 0.12, z + (Math.random() - 0.5) * 0.5);
      g.v.set(vx + (Math.random() - 0.5) * 4 * sila, (2.5 + Math.random() * 3.5) * sila, vz + (Math.random() - 0.5) * 4 * sila);
      g.r = 0.09 + Math.random() * 0.13;
      g.t = 0.9;
      this.siatka.setColorAt(n, K.set(kolory[Math.floor(Math.random() * kolory.length)]!));
    }
    this.siatka.instanceColor!.needsUpdate = true;
  }
  ruch(dt: number): void {
    let zmiana = false;
    this.d.forEach((g, i) => {
      if (g.t <= 0) return;
      zmiana = true;
      g.t -= dt;
      g.v.y -= 16 * dt;
      g.p.addScaledVector(g.v, dt);
      if (g.p.y < 0.05) { g.p.y = 0.05; g.v.set(0, 0, 0); }
      const r = g.t <= 0 ? 0 : g.r * Math.min(1, g.t * 4);
      this.siatka.setMatrixAt(i, M.makeScale(r, r, r).setPosition(g.p));
    });
    if (zmiana) this.siatka.instanceMatrix.needsUpdate = true;
  }
}

/** Cienie chmur płynące po ziemi. */
export class CienieChmur {
  readonly siatka: Mesh;
  private readonly t: CanvasTexture;
  constructor(sila: number) {
    const [c, g] = plotno(256, 256);
    const r = kostka(31);
    for (let i = 0; i < 13; i++) {
      const [x, y, s] = [r() * 256, r() * 256, 26 + r() * 34];
      // Każda plama rysuje się dziewięć razy, żeby wzór łączył się na brzegach.
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
        const q = g.createRadialGradient(x + ox, y + oy, s * 0.2, x + ox, y + oy, s);
        q.addColorStop(0, 'rgba(6,16,22,.6)');
        q.addColorStop(1, 'rgba(6,16,22,0)');
        g.fillStyle = q;
        g.fillRect(x + ox - s, y + oy - s, s * 2, s * 2);
      }
    }
    this.t = new CanvasTexture(c);
    this.t.wrapS = this.t.wrapT = RepeatWrapping;
    this.t.repeat.set(2.6, 1.8);
    this.siatka = new Mesh(new PlaneGeometry(420, 290).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: this.t, transparent: true, opacity: sila, depthWrite: false }));
    this.siatka.position.set(0, 0.055, -40);
    this.siatka.renderOrder = 0;
  }
  ruch(t: number): void { this.t.offset.set(t * 0.006, t * 0.0022); }
}

/** Klockowe chmury nad horyzontem. */
export function chmury(barwa: string, ile: number): InstancedMesh {
  const b = new Bryly();
  const r = kostka(77);
  for (let i = 0; i < ile; i++) {
    const [x, y, z] = [(r() - 0.5) * 760, 74 + r() * 60, -250 - r() * 130];
    for (let j = 0; j < 4; j++) b.dodaj(x + (r() - 0.5) * 34, y + r() * 5, z + (r() - 0.5) * 14, 18 + r() * 24, 5 + r() * 7, 12 + r() * 12, barwa);
  }
  const m = b.siatka(false, false);
  Object.assign(m.material, { fog: false });
  m.frustumCulled = false;
  return m;
}

/** Podłoże poza boiskiem: ten sam klockowy szum co na płycie, żeby nie było gładką plamą. */
export function podloze(trawa: string, snieg: boolean): CanvasTexture {
  const [c, g] = plotno(512, 512);
  const r = kostka(19);
  g.fillStyle = trawa;
  g.fillRect(0, 0, 512, 512);
  const plamy = snieg ? ['rgba(255,255,255,.35)', 'rgba(150,170,185,.16)'] : ['rgba(255,255,190,.07)', 'rgba(0,30,0,.1)', 'rgba(150,130,60,.09)'];
  // Najpierw duże łąki, potem kępki.
  for (const [ile, bok, najm] of [[26, 11, 5], [1500, 3, 1]] as const) for (let i = 0; i < ile; i++) {
    g.fillStyle = plamy[Math.floor(r() * plamy.length)]!;
    const [w, h] = [(najm + Math.floor(r() * bok)) * 8, (najm + Math.floor(r() * bok)) * 8];
    const [x, y] = [Math.floor(r() * 64) * 8, Math.floor(r() * 64) * 8];
    for (const ox of [0, -512]) for (const oy of [0, -512]) g.fillRect(x + ox, y + oy, w, h);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(22, 22);
  t.anisotropy = 4;
  return t;
}

export interface StanTrybun { t: IUniform<number>; emocje: IUniform<number>; napiecie: IUniform<number>; smutek: IUniform<number>; fala: IUniform<number> }
export const stanTrybun = (): StanTrybun => ({ t: { value: 0 }, emocje: { value: 0 }, napiecie: { value: 0 }, smutek: { value: 0 }, fala: { value: -999 } });

/**
 * Cała widownia w jednym wywołaniu. Ruch liczy karta graficzna: `osoba` niesie fazę kibica i to, czy klocek jest szalikiem.
 * Szalik wisi na szyi, a w emocjach idzie nad głowę.
 */
export function widownia(b: Bryly, osoby: readonly number[], stan: StanTrybun, cien: boolean): InstancedMesh {
  const m = b.siatka(cien, false);
  m.geometry.setAttribute('osoba', new InstancedBufferAttribute(new Float32Array(osoby), 2));
  (m.material as MeshLambertMaterial).onBeforeCompile = (s) => {
    Object.assign(s.uniforms, stan);
    s.vertexShader = `attribute vec2 osoba; uniform float t, emocje, napiecie, smutek, fala;\n${s.vertexShader}`.replace('#include <begin_vertex>', `vec3 transformed = position;
      float skala = max(.01, length(instanceMatrix[1].xyz));
      float e = min(1., emocje);
      float zryw = max(smoothstep(osoba.x * .8, osoba.x * .8 + .2, napiecie) * .34, exp(-pow((instanceMatrix[3].x - fala) / 5., 2.)) * .95);
      float skok = abs(sin(t * (7. + osoba.x * 2.) + osoba.x * 6.3)) * .6 * e;
      float dy = max(zryw, skok) - smutek * (.1 + osoba.x * .16);
      if (osoba.y > .5) { float gora = max(e, step(.6, zryw)); dy += mix(-.68, .08, gora); transformed.x += sin(t * 6. + osoba.x * 6.3) * .22 * gora / max(.01, length(instanceMatrix[0].xyz)); }
      transformed.y += dy / skala;`);
  };
  return m;
}

/** Kury za bramkami i pies, który biega za piłką wzdłuż linii. Tylko na wiejskich boiskach. */
export class Zwierzeta {
  readonly grupa = new Group();
  private readonly siatka: InstancedMesh;
  private readonly kury: { x: number; z: number; kat: number; cel: number; dx: number; dz: number }[] = [];
  private readonly pies = { x: -20, v: 0, faza: 0 };
  private static readonly KURA = 6;
  private static readonly PIES = 9;
  constructor(cien: boolean) {
    const Z3 = ZWIERZETA;
    const ile = Z3.kur * Zwierzeta.KURA + Zwierzeta.PIES;
    this.siatka = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial(), ile);
    this.siatka.instanceMatrix.setUsage(DynamicDrawUsage);
    this.siatka.castShadow = cien;
    this.siatka.frustumCulled = false;
    for (let i = 0; i < Z3.kur; i++) {
      const strona = i % 2 ? 1 : -1;
      const [x, z] = [strona * (BOISKO.dlugosc / 2 + 7 + (i % 3) * 1.7), -16 - (i * 5.3) % 14];
      this.kury.push({ x, z, kat: i, cel: 0, dx: x, dz: z });
      const p = ['#f4efe2', '#a8542a', '#e6d8b8'][i % 3]!;
      [p, p, '#d32f2f', '#f0a52a', '#f0a52a', p].forEach((k, j) => this.siatka.setColorAt(i * Zwierzeta.KURA + j, K.set(k)));
    }
    ['#8a5a30', '#8a5a30', '#5d3a1c', '#5d3a1c', '#f0e6d2', '#f0e6d2', '#f0e6d2', '#f0e6d2', '#5d3a1c'].forEach((k, j) => this.siatka.setColorAt(Z3.kur * Zwierzeta.KURA + j, K.set(k)));
    this.grupa.add(this.siatka);
  }
  private kloc(nr: number, x: number, z: number, kat: number, w: readonly [number, number, number, number, number, number]): void {
    const [c, s] = [Math.cos(kat), Math.sin(kat)];
    this.siatka.setMatrixAt(nr, M.compose(P.set(x + w[0] * c + w[2] * s, w[1], z - w[0] * s + w[2] * c), Q.setFromAxisAngle(PION, kat), S.set(w[3], w[4], w[5])));
  }
  ruch(t: number, dt: number, pilkaX: number): void {
    this.kury.forEach((k, i) => {
      if (t > k.cel) { k.cel = t + 2 + Math.random() * 4; k.dx = k.x + (Math.random() - 0.5) * 5; k.dz = Math.min(-9, Math.max(-31, k.z + (Math.random() - 0.5) * 6)); const b = Math.sign(k.x) * (BOISKO.dlugosc / 2); k.dx = b + Math.sign(b) * Math.min(12, Math.max(5, Math.abs(k.dx - b))); }
      const [dx, dz] = [k.dx - k.x, k.dz - k.z];
      const d = Math.hypot(dx, dz);
      const idzie = d > 0.15;
      if (idzie) { const v = Math.min(d, 1.3 * dt); k.x += (dx / d) * v; k.z += (dz / d) * v; k.kat = Math.atan2(dx, dz); }
      // Stojąc, dziobie.
      const dziob = idzie ? 0 : Math.max(0, Math.sin(t * 5 + i * 2)) * 0.42;
      const krok = idzie ? Math.sin(t * 16 + i) * 0.1 : 0;
      const n = i * Zwierzeta.KURA;
      this.kloc(n, k.x, k.z, k.kat, [0, 0.52, 0, 0.4, 0.38, 0.62]);
      this.kloc(n + 1, k.x, k.z, k.kat, [0, 0.86 - dziob, 0.3 + dziob * 0.4, 0.2, 0.34, 0.2]);
      this.kloc(n + 2, k.x, k.z, k.kat, [0, 1.07 - dziob * 1.2, 0.3 + dziob * 0.5, 0.07, 0.12, 0.17]);
      this.kloc(n + 3, k.x, k.z, k.kat, [0.1, 0.16, krok, 0.07, 0.32, 0.07]);
      this.kloc(n + 4, k.x, k.z, k.kat, [-0.1, 0.16, -krok, 0.07, 0.32, 0.07]);
      this.kloc(n + 5, k.x, k.z, k.kat, [0, 0.78, -0.36, 0.12, 0.34, 0.16]);
    });
    const p = this.pies;
    const cel = Math.max(-46, Math.min(46, pilkaX));
    p.v += (Math.max(-ZWIERZETA.pies, Math.min(ZWIERZETA.pies, (cel - p.x) * 0.9)) - p.v) * Math.min(1, dt * 2.5);
    p.x += p.v * dt;
    const v = Math.abs(p.v);
    p.faza += v * dt * 1.7;
    const kat = v > 0.6 ? Math.sign(p.v) * Math.PI / 2 : 0;
    const z = -BOISKO.szerokosc / 2 - ZWIERZETA.zaLinia;
    const skok = v > 1 ? Math.abs(Math.sin(p.faza)) * 0.2 : 0;
    const n = this.kury.length * Zwierzeta.KURA;
    this.kloc(n, p.x, z, kat, [0, 0.8 + skok, 0, 0.42, 0.44, 1.15]);
    this.kloc(n + 1, p.x, z, kat, [0, 1.18 + skok, 0.72, 0.4, 0.4, 0.44]);
    this.kloc(n + 2, p.x, z, kat, [0.17, 1.42 + skok, 0.64, 0.1, 0.22, 0.12]);
    this.kloc(n + 3, p.x, z, kat, [-0.17, 1.42 + skok, 0.64, 0.1, 0.22, 0.12]);
    for (let j = 0; j < 4; j++) this.kloc(n + 4 + j, p.x, z, kat, [j % 2 ? 0.14 : -0.14, 0.3 + skok * 0.6, (j < 2 ? 0.42 : -0.42) + (v > 0.6 ? Math.sin(p.faza + (j < 2 ? 0 : 1.6)) * 0.28 : 0), 0.12, 0.62, 0.14]);
    this.kloc(n + 8, p.x + (kat ? 0 : Math.sin(t * 14) * 0.12), z, kat, [0, 1.12 + skok, -0.68, 0.1, 0.44, 0.12]);
    this.siatka.instanceMatrix.needsUpdate = true;
  }
}

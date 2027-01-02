import { BoxGeometry, Color, DirectionalLight, Euler, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3, type Mesh, type Scene, type Texture, type WebGLRenderer } from 'three';

const E = new Euler();
const Q = new Quaternion();
const P = new Vector3();
const S = new Vector3();
const K = new Color();
const M = new Matrix4();

/** Coś, na czym można stawiać bryły: sama scena albo jej powiększony, przesunięty kawałek. */
export interface Stawia { dodaj(x: number, y: number, z: number, sx: number, sy: number, sz: number, kolor: string, ry?: number, rx?: number, rz?: number): Stawia }

/** Zbiera kolorowe prostopadłościany i oddaje je jako jeden InstancedMesh, czyli jedno wywołanie rysowania. */
export class Bryly {
  private readonly macierze: number[] = [];
  private readonly kolory: number[] = [];
  /** Zasypuje śniegiem większe poziome powierzchnie: dachy, korony drzew, pola i trybuny. */
  snieg = false;
  get ile(): number { return this.macierze.length / 16; }

  /** Środek podstawy (x, y, z), wymiary i obrót wokół pionu. */
  dodaj(x: number, y: number, z: number, sx: number, sy: number, sz: number, kolor: string, ry = 0, rx = 0, rz = 0): this {
    M.compose(P.set(x, y + sy / 2, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
    this.macierze.push(...M.elements);
    K.set(kolor);
    this.kolory.push(K.r, K.g, K.b);
    if (this.snieg && !rx && !rz && sx * sz > 2) {
      this.snieg = false;
      this.dodaj(x, y + sy, z, sx + 0.06, sy < 0.2 ? 0.05 : 0.22, sz + 0.06, '#eef3f6', ry);
      this.snieg = true;
    }
    return this;
  }

  siatka(rzuca = true, przyjmuje = true): InstancedMesh {
    const m = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial(), Math.max(1, this.ile));
    m.count = this.ile;
    m.instanceMatrix.array.set(this.macierze);
    for (let i = 0; i < this.ile; i++) m.setColorAt(i, K.fromArray(this.kolory, i * 3));
    m.castShadow = rzuca;
    m.receiveShadow = przyjmuje;
    m.computeBoundingSphere();
    return m;
  }
}

/** Prosta losowość do rozmieszczania ozdób: ta sama scena wygląda za każdym razem tak samo. */
export function kostka(ziarno: number): () => number {
  let s = (ziarno >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/** Zwalnia pamięć karty po małej scenie: karcie zawodnika, szatni albo ceremonii. */
export function posprzataj(scena: Scene, renderer: WebGLRenderer): void {
  scena.traverse((x) => {
    const m = x as Mesh;
    m.geometry?.dispose();
    const mat = m.material as (MeshLambertMaterial & { map?: Texture | null }) | undefined;
    mat?.map?.dispose();
    mat?.dispose();
    if (x instanceof InstancedMesh || x instanceof DirectionalLight) x.dispose();
  });
  scena.clear();
  renderer.dispose();
  renderer.forceContextLoss();
}

/** Puchar na nóżce, z uszami. Podstawa w (x, y, z), `h` to wysokość. */
export function puchar(b: Bryly, x: number, y: number, z: number, h: number, kolor: string): void {
  const cien = `#${new Color(kolor).multiplyScalar(0.72).getHexString()}`;
  b.dodaj(x, y, z, h * 0.42, h * 0.14, h * 0.42, '#3a2a1c');
  b.dodaj(x, y + h * 0.14, z, h * 0.14, h * 0.24, h * 0.14, cien);
  b.dodaj(x, y + h * 0.38, z, h * 0.36, h * 0.14, h * 0.36, kolor);
  b.dodaj(x, y + h * 0.52, z, h * 0.52, h * 0.48, h * 0.52, kolor);
  for (const k of [-1, 1]) { b.dodaj(x + k * h * 0.36, y + h * 0.58, z, h * 0.08, h * 0.34, h * 0.08, cien); b.dodaj(x + k * h * 0.3, y + h * 0.84, z, h * 0.14, h * 0.08, h * 0.08, cien); }
}

import { BoxGeometry, Color, Euler, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';

const E = new Euler();
const Q = new Quaternion();
const P = new Vector3();
const S = new Vector3();
const K = new Color();
const M = new Matrix4();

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

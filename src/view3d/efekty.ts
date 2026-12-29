import {
  AlwaysDepth, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, CustomBlending, DynamicDrawUsage, EqualStencilFunc, AlwaysStencilFunc, Euler, InstancedMesh, KeepStencilOp,
  LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, OneFactor, OneMinusSrcAlphaFactor, Points, Quaternion, ReplaceStencilOp, ShaderMaterial, SphereGeometry, Vector3,
  type Object3D,
} from 'three';
import { BOISKO } from '../config/transmisja.ts';
import { EFEKTY } from '../config/widok3d.ts';
import type { Barwy } from '../sim/model/typy.ts';
import type { Miejsce } from './otoczenie.ts';

const [M, P, Q, S, E, K] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(), new Euler(), new Color()];

/** Kopuła z przejściem koloru: u góry niebo, przy ziemi mgiełka w kolorze horyzontu. */
export function niebo(gora: string, dol: string, luna?: string): Mesh {
  const g = new SphereGeometry(820, 24, 12);
  const p = g.getAttribute('position');
  const barwy = new Float32Array(p.count * 3);
  const [a, b, c] = [new Color(gora), new Color(dol), new Color(luna ?? dol)];
  for (let i = 0; i < p.count; i++) {
    const h = Math.max(0, p.getY(i) / 820);
    // Łuna zachodu leży nisko i po stronie słońca.
    const bok = luna ? Math.max(0, -p.getX(i) / 820) * Math.max(0, 1 - h * 3) : 0;
    K.copy(b).lerp(a, Math.min(1, h * 1.9)).lerp(c, bok).toArray(barwy, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(barwy, 3));
  const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

/**
 * Wszystkie miękkie plamy sceny w jednym wywołaniu rysowania: mgła, para z ust, dym rac i poświata lamp.
 * Barwa jest przemnożona przez krycie, więc krycie 0 z jasną barwą działa jak samo światło.
 */
export class Czastki {
  readonly siatka: Points;
  private readonly poz: Float32Array;
  private readonly barwa: Float32Array;
  private readonly rozmiar: Float32Array;
  private n = 0;
  constructor(ile: number) {
    this.poz = new Float32Array(ile * 3);
    this.barwa = new Float32Array(ile * 4);
    this.rozmiar = new Float32Array(ile);
    const g = new BufferGeometry();
    for (const [nazwa, t, k] of [['position', this.poz, 3], ['barwa', this.barwa, 4], ['rozmiar', this.rozmiar, 1]] as const) g.setAttribute(nazwa, new BufferAttribute(t, k).setUsage(DynamicDrawUsage));
    this.siatka = new Points(g, new ShaderMaterial({
      uniforms: { skala: { value: 600 } }, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 barwa; attribute float rozmiar; uniform float skala; varying vec4 vB; void main(){ vB = barwa; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(900., rozmiar * skala / max(1., -p.z)); }',
      fragmentShader: 'varying vec4 vB; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .1, d); if (a < .01) discard; gl_FragColor = vB * a; }',
    }));
    this.siatka.frustumCulled = false;
    this.siatka.renderOrder = 5;
  }
  kadr(wysokosc: number, kat: number): void { (this.siatka.material as ShaderMaterial).uniforms.skala!.value = wysokosc / (2 * Math.tan((kat * Math.PI) / 360)); }
  zacznij(): void { this.n = 0; }
  /** `krycie` 0 daje samo światło, 1 zasłania to, co jest za plamą. */
  dodaj(x: number, y: number, z: number, rozmiar: number, r: number, g: number, b: number, sila: number, krycie: number): void {
    const i = this.n++;
    if (i >= this.rozmiar.length) return;
    this.poz.set([x, y, z], i * 3);
    this.barwa.set([r * sila, g * sila, b * sila, krycie * sila], i * 4);
    this.rozmiar[i] = rozmiar;
  }
  gotowe(): void {
    const g = this.siatka.geometry;
    g.setDrawRange(0, Math.min(this.n, this.rozmiar.length));
    for (const a of ['position', 'barwa', 'rozmiar']) g.getAttribute(a).needsUpdate = true;
    this.siatka.visible = this.n > 0;
  }
}

/** Siatki obu bramek. Po golu tył wybrzusza się w miejscu, w które trafiła piłka. */
export class Siatki {
  readonly siatka: LineSegments;
  private readonly baza: Float32Array;
  private readonly poz: Float32Array;
  private trafienie = { x: 0, y: 0, z: 0, t: 9 };
  constructor() {
    const [L, s, h, g] = [BOISKO.dlugosc / 2, BOISKO.bramka / 2, BOISKO.wysokoscBramki, 1.9];
    const w: number[] = [];
    const oczko = 0.4;
    /** Płat siatki rozpięty między trzema punktami; linie są dzielone, żeby dały się wygiąć. */
    const plat = (o: number[], a: number[], b: number[]): void => {
      const [na, nb] = [a, b].map((v) => Math.max(1, Math.round(Math.hypot(v[0]!, v[1]!, v[2]!) / oczko))) as [number, number];
      const pkt = (i: number, j: number) => [0, 1, 2].map((q) => o[q]! + (a[q]! * i) / na + (b[q]! * j) / nb);
      for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { if (i < na) w.push(...pkt(i, j), ...pkt(i + 1, j)); if (j < nb) w.push(...pkt(i, j), ...pkt(i, j + 1)); }
    };
    for (const k of [-1, 1]) {
      plat([k * (L + g), 0, -s], [0, 0, 2 * s], [0, h * 0.94, 0]);
      plat([k * L, h, -s], [0, 0, 2 * s], [k * g, -h * 0.06, 0]);
      for (const z of [-s, s]) plat([k * L, 0, z], [k * g, 0, 0], [0, h * 0.96, 0]);
    }
    this.baza = new Float32Array(w);
    this.poz = new Float32Array(w);
    this.siatka = new LineSegments(new BufferGeometry().setAttribute('position', new BufferAttribute(this.poz, 3).setUsage(DynamicDrawUsage)), new LineBasicMaterial({ color: '#f3f6f4', transparent: true, opacity: 0.62 }));
    this.siatka.frustumCulled = false;
  }
  traf(x: number, y: number, z: number): void { this.trafienie = { x, y, z, t: 0 }; }
  get drga(): boolean { return this.trafienie.t < 2; }
  ruch(dt: number): void {
    const f = this.trafienie;
    if (f.t >= 2) return;
    f.t += dt;
    const sila = f.t >= 2 ? 0 : 1.15 * Math.exp(-f.t * 2.2) * Math.cos(f.t * 9);
    const strona = Math.sign(f.x);
    for (let i = 0; i < this.baza.length; i += 3) {
      const [x, y, z] = [this.baza[i]!, this.baza[i + 1]!, this.baza[i + 2]!];
      if (Math.sign(x) !== strona) continue;
      const d2 = (y - f.y) ** 2 + (z - f.z) ** 2;
      // Przy słupkach siatka jest przywiązana, więc ruch rośnie w głąb bramki.
      const luz = Math.min(1, Math.max(0, (Math.abs(x) - BOISKO.dlugosc / 2) / 1.9));
      this.poz[i] = x + strona * sila * luz * Math.exp(-d2 / 2.4);
      this.poz[i + 1] = y + sila * 0.2 * luz * Math.exp(-d2 / 4);
    }
    this.siatka.geometry.getAttribute('position').needsUpdate = true;
  }
}

/** Ślady wślizgów i upadków na murawie. Najstarszy znika, gdy brakuje miejsca. */
export class Slady {
  readonly siatka: InstancedMesh;
  private nr = 0;
  private readonly ile: number;
  constructor(kolor: string, ile: number = EFEKTY.sladow, krycie = 0.55) {
    this.ile = ile;
    this.siatka = new InstancedMesh(new BoxGeometry(1, 0.012, 1), new MeshLambertMaterial({ color: kolor, transparent: true, opacity: krycie, depthWrite: false }), ile);
    this.siatka.receiveShadow = true;
    this.siatka.frustumCulled = false;
    for (let i = 0; i < ile; i++) this.siatka.setMatrixAt(i, M.makeScale(0, 0, 0));
  }
  dodaj(x: number, z: number, kat: number, dlugosc: number, szer = 0.34): void {
    this.siatka.setMatrixAt(this.nr++ % this.ile, M.compose(P.set(x, 0.03, z), Q.setFromEuler(E.set(0, kat, 0)), S.set(szer, 1, dlugosc)));
    this.siatka.instanceMatrix.needsUpdate = true;
  }
}

const PASM = 7;
/** Flagi na trybunach: każda z pionowych pasm, które falują jedno za drugim. */
export class Flagi {
  readonly siatka: InstancedMesh;
  private readonly miejsca: readonly Miejsce[];
  constructor(miejsca: readonly Miejsce[], barwy: Barwy) {
    this.miejsca = miejsca;
    this.siatka = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial(), Math.max(1, miejsca.length * (PASM + 1)));
    this.siatka.count = miejsca.length * (PASM + 1);
    this.siatka.frustumCulled = false;
    this.siatka.instanceMatrix.setUsage(DynamicDrawUsage);
    miejsca.forEach((_, i) => { for (let j = 0; j <= PASM; j++) this.siatka.setColorAt(i * (PASM + 1) + j, K.set(j === PASM ? '#8a6a45' : (i % 2 ? j < PASM / 2 : j % 2) ? barwy.koszulka : barwy.dodatek)); });
  }
  ruch(t: number, emocje: number): void {
    if (!this.miejsca.length) return;
    this.miejsca.forEach((m, i) => {
      const wych = Math.sin(t * (1.6 + (i % 3) * 0.3) + i) * (0.35 + Math.min(1, emocje) * 0.5);
      const [y, dl] = [m.y + 1.5, 3.4];
      const [sx, sy] = [Math.sin(wych), Math.cos(wych)];
      const [cx, cz] = [Math.cos(m.obrot), -Math.sin(m.obrot)];
      const nr = i * (PASM + 1);
      this.siatka.setMatrixAt(nr + PASM, M.compose(P.set(m.x + (cx * sx * dl) / 2, y + (sy * dl) / 2, m.z + (cz * sx * dl) / 2), Q.setFromEuler(E.set(0, m.obrot, -wych, 'YXZ')), S.set(0.08, dl, 0.08)));
      for (let j = 0; j < PASM; j++) {
        const w = (j + 0.5) * 0.34;
        const fala = Math.sin(t * 7 - j * 0.8 + i * 2) * 0.05 * (j + 1);
        // Pasmo odchodzi w bok od górnej połowy drzewca.
        const [u, v] = [sx * (dl - 0.75) + sy * w, sy * (dl - 0.75) - sx * w];
        this.siatka.setMatrixAt(nr + j, M.compose(P.set(m.x + cx * u + Math.sin(m.obrot) * fala, y + v, m.z + cz * u + Math.cos(m.obrot) * fala), Q.setFromEuler(E.set(0, m.obrot, -wych, 'YXZ')), S.set(0.35, 1.35, 0.05)));
      }
    });
    this.siatka.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Kałuże z odbiciem ludzi. Kałuża czyści głębię i zaznacza swój kształt w szablonie,
 * a potem ci sami ludzie rysują się drugi raz do góry nogami, tylko w tym kształcie.
 */
export function kaluze(prostokaty: readonly (readonly [x: number, z: number, sx: number, sz: number])[], gora: string, dol: string, ludzie: InstancedMesh | null): Object3D[] {
  const p: number[] = [];
  for (const [x, z, sx, sz] of prostokaty) { const [a, b, c, d] = [x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2]; p.push(a, 0, c, a, 0, d, b, 0, d, a, 0, c, b, 0, d, b, 0, c); }
  const mat = new ShaderMaterial({
    uniforms: { gora: { value: new Color(gora) }, dol: { value: new Color(dol) }, t: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: // Im bardziej z boku patrzymy, tym jaśniejsze niebo widać w wodzie, a między chmurami prześwituje dno.
      'uniform vec3 gora, dol; uniform float t; varying vec3 vP; void main(){ vec3 w = normalize(cameraPosition - vP); float bok = pow(1. - clamp(w.y, 0., 1.), 1.5); float f = sin(vP.x * 2.3 + vP.z * 1.1 + t * 1.6) * sin(vP.z * 3.1 - vP.x * .7 - t * 1.3); float ch = smoothstep(.1, .9, sin(vP.x * .5 + t * .12 + sin(vP.z * .7)) * .5 + .5); vec3 niebo = mix(gora, dol, clamp(bok * .8 + ch * .45, 0., 1.)); gl_FragColor = vec4(mix(vec3(.05, .045, .035), niebo, .42 + bok * .45) + f * .012, 1.); gl_FragDepth = 1.; \n#include <colorspace_fragment>\n }',
    stencilWrite: true, stencilRef: 1, stencilFunc: AlwaysStencilFunc, stencilZPass: ReplaceStencilOp,
  });
  // Kałuża rysuje się zaraz po ziemi i przed resztą sceny, więc niczego nie zasłoni, a potem każdy obiekt przejdzie test głębi.
  mat.depthFunc = AlwaysDepth;
  const m = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(p), 3)), mat);
  m.position.y = 0.021;
  m.renderOrder = -2;
  m.frustumCulled = false;
  if (!ludzie) return [m];
  const odbicie = new InstancedMesh(ludzie.geometry, new MeshLambertMaterial({
    transparent: true, opacity: 0.6, stencilWrite: true, stencilRef: 1, stencilFunc: EqualStencilFunc, stencilZPass: KeepStencilOp,
  }), ludzie.count);
  odbicie.instanceMatrix = ludzie.instanceMatrix;
  odbicie.instanceColor = ludzie.instanceColor;
  odbicie.scale.y = -1;
  odbicie.frustumCulled = false;
  odbicie.renderOrder = 1;
  return [m, odbicie];
}

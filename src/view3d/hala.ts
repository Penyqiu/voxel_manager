import { AmbientLight, Color, DirectionalLight, HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Material, type Object3D } from 'three';
import { HALA_3D as H } from '../config/widok3d.ts';
import type { AkcjaOsi } from '../sim/match/os.ts';
import type { Barwy } from '../sim/model/typy.ts';
import { Bryly, kostka } from './bryly.ts';
import { Postacie, type Wyglad } from './postacie.ts';

export interface OpcjeHali {
  /** Dziesięciu z pierwszego gwizdka: najpierw drużyna 0, potem 1, każda od bramkarza. */
  ludzie: Wyglad[];
  barwy: Barwy;
  jakosc: 'wysoka' | 'niska';
}
export interface KlatkaHali3D { ludzie: Float32Array; pilka: [number, number, number]; akcje: (AkcjaOsi | undefined)[]; t: number }

const [L, B] = [H.dl / 2, H.szer / 2];
const UBRANIA = ['#7a4a2b', '#3d5a80', '#5c6b3c', '#8a8f8c', '#a8321f', '#2d3a44', '#c9a94e', '#6a1b3a'];

/** Szkolna sala gimnastyczna: parkiet, bandy z reklamami, drabinki, kosze i ławki dla rodzin. */
function sala(b: Bryly, r: () => number, barwy: Barwy): void {
  // Parkiet z desek.
  for (let i = 0; i < 24; i++) b.dodaj(0, -0.1, -B - 4 + ((i + 0.5) * (H.szer + 8)) / 24, H.dl + 10, 0.1, (H.szer + 8) / 24, i % 2 ? '#c89455' : '#c08b4c');
  const linia = (x: number, z: number, sx: number, sz: number, k = '#f3efe4') => b.dodaj(x, 0.001, z, sx, 0.012, sz, k);
  linia(0, 0, 0.12, H.szer);
  for (const k of [-1, 1]) { linia(k * (L - 5), 0, 0.12, 9); for (const z of [-4.5, 4.5]) linia(k * (L - 2.5), z, 5, 0.12); linia(k * (L - 8), 0, 0.35, 0.35); linia(0, k * 3, 3, 0.1, '#3f6fa3'); linia(k * 1.5, 0, 0.1, 6, '#3f6fa3'); }
  // Linie do siatkówki, bo sala jest od wszystkiego.
  for (const x of [-9, 9]) linia(x, 0, 0.07, H.szer, '#c0504a');
  const BANDY = [barwy.koszulka, '#f2efe4', '#1e5aa8', '#f2c230', '#c62828', '#1f6b3a'];
  for (let i = 0; i < 12; i++) for (const k of [-1, 1]) b.dodaj(-L + ((i + 0.5) * H.dl) / 12, 0, k * (B + 0.15), H.dl / 12 - 0.06, H.banda, 0.2, BANDY[(i + (k > 0 ? 3 : 0)) % 6]!);
  for (const k of [-1, 1]) {
    for (const z of [-1, 1]) b.dodaj(k * (L + 0.15), 0, z * (H.bramka / 2 + (B - H.bramka / 2) / 2), 0.2, H.banda, B - H.bramka / 2, z > 0 ? barwy.dodatek : '#d8d2c2');
    // Bramka z siatką.
    for (const z of [-1, 1]) b.dodaj(k * L, 0, (z * H.bramka) / 2, 0.14, H.wysBramki, 0.14, '#e23b2e');
    b.dodaj(k * L, H.wysBramki, 0, 0.14, 0.14, H.bramka + 0.14, '#e23b2e');
    for (let i = 0; i <= 8; i++) b.dodaj(k * (L + 1.2), 0, -H.bramka / 2 + (i * H.bramka) / 8, 0.04, H.wysBramki, 0.04, '#e8ebe8');
    for (let i = 1; i <= 5; i++) b.dodaj(k * (L + 1.2), (i * H.wysBramki) / 5, 0, 0.04, 0.04, H.bramka, '#e8ebe8');
    for (const z of [-1, 1]) for (let i = 1; i <= 4; i++) b.dodaj(k * (L + 0.6), (i * H.wysBramki) / 4, (z * H.bramka) / 2, 1.2, 0.04, 0.04, '#e8ebe8');
    // Kosz nad bramką i ściana szczytowa.
    b.dodaj(k * (L + 2.2), 4.4, 0, 0.12, 1.5, 2.4, '#f4f4ee').dodaj(k * (L + 2.1), 4.7, 0, 0.1, 0.7, 0.9, '#c62828').dodaj(k * (L + 1.6), 4.5, 0, 0.9, 0.08, 0.9, '#e0762f').dodaj(k * (L + 3.4), 4.9, 0, 2.4, 0.2, 0.2, '#5b6670');
    b.dodaj(k * (L + 4.8), 0, 0, 0.4, 9, H.szer + 14, '#d7cfb8').dodaj(k * (L + 4.7), 0, 0, 0.35, 2, H.szer + 14, '#6f8f7a');
    // Materace i kozioł po kątach.
    b.dodaj(k * (L + 3.4), 0, -B - 2, 1.6, 1.1 + r() * 0.4, 2.8, '#3f6fa3');
  }
  // Ściana z oknami i drabinkami.
  const tyl = -B - 7.2;
  b.dodaj(0, 0, tyl, H.dl + 10, 9, 0.4, '#e2dac4').dodaj(0, 0, tyl + 0.1, H.dl + 10, 2, 0.35, '#6f8f7a');
  for (let i = -3; i <= 3; i++) {
    b.dodaj(i * 5.4, 5.4, tyl + 0.25, 3.8, 2.6, 0.1, '#bcd6e2').dodaj(i * 5.4, 5.4, tyl + 0.32, 0.12, 2.6, 0.08, '#f4f4ee').dodaj(i * 5.4, 6.6, tyl + 0.32, 3.8, 0.12, 0.08, '#f4f4ee');
    if (i % 3 === 0) continue;
    for (const dx of [-1.2, 1.2]) b.dodaj(i * 5.4 + dx, 2.2, tyl + 0.4, 0.12, 2.9, 0.2, '#a5743f');
    for (let j = 0; j < 8; j++) b.dodaj(i * 5.4, 2.4 + j * 0.36, tyl + 0.42, 2.4, 0.08, 0.1, '#c89455');
  }
  // Transparent w barwach gospodarza turnieju i tablica wyników.
  b.dodaj(0, 3.1, tyl + 0.5, 9, 1.3, 0.1, barwy.koszulka).dodaj(0, 3.35, tyl + 0.57, 8, 0.18, 0.06, barwy.dodatek).dodaj(0, 3.95, tyl + 0.57, 8, 0.18, 0.06, barwy.dodatek);
  // Trzy rzędy ławek.
  for (let i = 0; i < 3; i++) b.dodaj(0, 0, -B - 2.6 - i * 1.25, H.dl - 2, 0.45 + i * 0.5, 1.2, i % 2 ? '#a87d50' : '#9a7146');
  // Stół sędziowski z pucharem i kiełbasą od strony kamery.
  b.dodaj(0, 0, B + 1.7, 3.4, 0.9, 1, '#8a5a33').dodaj(-1, 0.9, B + 1.7, 0.45, 0.2, 0.45, '#7a5a20').dodaj(-1, 1.1, B + 1.7, 0.6, 0.55, 0.6, '#e3b63a');
  for (let i = 0; i < 4; i++) b.dodaj(0.2 + i * 0.32, 0.9, B + 1.7, 0.22, 0.2, 0.75, '#a5402a');
  // Ławki rezerwowych: po trzech czekających z każdej strony.
  for (const k of [-1, 1]) b.dodaj(k * 7, 0.4, B + 1.4, 4.6, 0.14, 0.6, '#9a7146').dodaj(k * 5.2, 0, B + 1.4, 0.2, 0.4, 0.5, '#5b6670').dodaj(k * 8.8, 0, B + 1.4, 0.2, 0.4, 0.5, '#5b6670');
}

/** Osobna, mała scena: nie dzieli z boiskiem niczego poza klockami i ludźmi. */
export class ScenaHali {
  readonly renderer: WebGLRenderer;
  private readonly scena = new Scene();
  private readonly kam = new PerspectiveCamera(H.kamera.kat, 16 / 9, 0.5, 120);
  private readonly slonce = new DirectionalLight('#fff4e0', 1.9);
  private readonly postacie: Postacie;
  private readonly tlum: InstancedMesh[] = [];
  private readonly pilka = new Mesh(new IcosahedronGeometry(0.26, 1), new MeshLambertMaterial({ color: '#f4f4ee', emissive: '#444444' }));
  private readonly cel = new Vector3();
  private czas = 0;
  private x = 0;
  /** Na wąskim ekranie widać kawałek parkietu, więc kamera idzie za piłką dalej. */
  private zaPilka: number = H.kamera.x;
  emocje = 0;

  constructor(canvas: HTMLCanvasElement, o: OpcjeHali) {
    const wysoka = o.jakosc === 'wysoka';
    this.renderer = new WebGLRenderer({ canvas, antialias: wysoka, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, wysoka ? 1.5 : 1));
    this.renderer.shadowMap.enabled = wysoka;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.scena.background = new Color('#2a2438');
    this.scena.add(new HemisphereLight('#ffffff', '#b98a55', 1.7), new AmbientLight('#ffffff', 0.4), this.slonce);
    this.slonce.position.set(-8, 24, 12);
    if (wysoka) {
      this.slonce.castShadow = true;
      this.slonce.shadow.mapSize.set(1024, 1024);
      const c = this.slonce.shadow.camera;
      [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-24, 24, 18, -18, 2, 60];
      this.slonce.shadow.normalBias = 0.04;
    }
    const r = kostka(77);
    const b = new Bryly();
    sala(b, r, o.barwy);
    this.scena.add(b.siatka(wysoka, wysoka));
    const grupy = [new Bryly(), new Bryly(), new Bryly()];
    for (let i = 0, n = 0; i < 3; i++) for (let x = -L + 1.5; x < L - 1.5; x += 0.85) {
      if (r() < 0.2 || n >= H.kibicow) continue;
      const g = grupy[n++ % 3]!;
      const [y, z] = [0.5 + i * 0.5, -B - 2.6 - i * 1.25];
      const maly = r() < 0.3 ? 0.75 : 1;
      g.dodaj(x, y, z, 0.55 * maly, 0.85 * maly, 0.4, r() < 0.35 ? o.barwy.koszulka : UBRANIA[Math.floor(r() * UBRANIA.length)]!).dodaj(x, y + 0.85 * maly, z, 0.36, 0.38, 0.36, ['#f0c8a0', '#e3b48a', '#d9a577'][Math.floor(r() * 3)]!);
    }
    for (const g of grupy) { const m = g.siatka(false, false); this.tlum.push(m); this.scena.add(m); }
    this.postacie = new Postacie(o.ludzie, wysoka);
    this.pilka.castShadow = wysoka;
    this.scena.add(this.postacie.siatka, this.pilka);
  }

  /** Zmiana w locie: na to samo miejsce wchodzi ktoś inny. */
  przebierz(i: number, w: Wyglad): void { this.postacie.przebierz(i, w); }

  rozmiar(szer: number, wys: number): void {
    if (szer < 2 || wys < 2) return;
    this.renderer.setSize(szer, wys, false);
    this.kam.aspect = szer / wys;
    this.zaPilka = this.kam.aspect < 1.2 ? H.kamera.waski : H.kamera.x;
    this.kam.fov = Math.min(70, H.kamera.kat * Math.max(1, 1.6 / this.kam.aspect));
    this.kam.updateProjectionMatrix();
  }

  rysuj(dt: number, k: KlatkaHali3D | null): void {
    this.czas += dt;
    this.emocje = Math.max(0, this.emocje - dt * 0.6);
    this.tlum.forEach((m, i) => { m.position.y = this.emocje > 0.02 ? Math.abs(Math.sin(this.czas * 9 + i * 1.6)) * 0.4 * Math.min(1, this.emocje) : 0; });
    if (k) {
      const [bx, by, bz] = k.pilka;
      for (let i = 0; i < 10; i++) this.postacie.ustaw(i, k.ludzie[i * 2]!, k.ludzie[i * 2 + 1]!, dt, k.akcje[i], k.t, bx, bz);
      this.postacie.koniecKlatki();
      this.pilka.rotation.z -= (bx - this.pilka.position.x) * 2;
      this.pilka.position.set(bx, Math.max(0.26, by + 0.1), bz);
      this.x += (bx * this.zaPilka - this.x) * (1 - Math.exp(-dt * 2.2));
    }
    this.kam.position.set(this.x * 0.7, H.kamera.y, H.kamera.z);
    this.kam.lookAt(this.cel.set(this.x, 0, -1.6));
    this.renderer.render(this.scena, this.kam);
  }

  staty(): { wywolania: number; trojkaty: number } { const { render } = this.renderer.info; return { wywolania: render.calls, trojkaty: render.triangles }; }

  zwolnij(): void {
    this.scena.traverse((x: Object3D) => {
      const m = x as Mesh;
      m.geometry?.dispose();
      for (const mat of m.material ? ([] as Material[]).concat(m.material) : []) mat.dispose();
      if (x instanceof InstancedMesh) x.dispose();
    });
    this.slonce.dispose();
    this.scena.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

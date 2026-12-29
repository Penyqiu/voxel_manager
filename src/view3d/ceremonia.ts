import { BoxGeometry, Color, DirectionalLight, DynamicDrawUsage, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, Quaternion, Scene, Euler, Vector3, WebGLRenderer } from 'three';
import type { Trofeum } from '../content/szatnia.ts';
import type { Barwy, Wies } from '../sim/model/typy.ts';
import { Bryly, kostka, posprzataj, puchar } from './bryly.ts';
import { Postacie, type Wyglad } from './postacie.ts';
import { KOLOR_TROFEUM } from './szatnia.ts';
import { miejsca3d } from './wies.ts';

export interface OpcjeCeremonii { barwy: Barwy; ludzie: Wyglad[]; wies: Wies; puchar: Trofeum; ziarno: number; ruch: boolean }

/** Droga biegnie przed frontami domów. Traktor jedzie od lewej i staje pod sklepem. */
const [DROGA, START, META, JAZDA] = [-58, -52, 4, 15];
/** Kapitan stoi z przodu przyczepy i trzyma puchar nad głową. */
const KAPITAN = [-0.9, 1.05] as const;
const [KONFETTI, PACZKA] = [220, 1.75];
const DOMY = [['#efe2c4', '#8a3a2a'], ['#d9e2d0', '#5b4a3c'], ['#f0d9c0', '#7a3324'], ['#e8e8e0', '#4a5a6a'], ['#e6cf9a', '#6b3a2a']] as const;

function dom(b: Bryly, x: number, z: number, [sciana, dach]: readonly [string, string]): void {
  b.dodaj(x, 0, z, 9, 4.6, 7, sciana);
  for (let i = 0; i < 5; i++) b.dodaj(x, 4.6 + i * 0.62, z, 10, 0.62, 8 * (1 - i / 5), dach);
  b.dodaj(x + 2.8, 6, z - 1, 0.9, 2.6, 0.9, '#8c5a3c');
  b.dodaj(x, 0, z + 3.55, 1.5, 2.7, 0.12, '#5b3a24');
  for (const k of [-2.8, 2.8]) { b.dodaj(x + k, 1.4, z + 3.55, 1.7, 1.7, 0.12, '#ffffff'); b.dodaj(x + k, 1.55, z + 3.6, 1.4, 1.4, 0.12, '#ffe6a0'); }
}

function drzewo(b: Bryly, x: number, z: number, h: number): void {
  b.dodaj(x, 0, z, 0.7, h * 0.45, 0.7, '#6b4a30');
  b.dodaj(x, h * 0.35, z, h * 0.6, h * 0.38, h * 0.6, '#4f8a3c');
  b.dodaj(x, h * 0.7, z, h * 0.4, h * 0.3, h * 0.4, '#5f9a46');
}

/** Kibic z klocków z szalikiem i rękami w górze. Cały rząd podskakuje jako jedna siatka. */
function kibic(b: Bryly, x: number, z: number, los: () => number, w: Barwy, wzrost = 0.85): void {
  const h = wzrost + los() * 0.25;
  const swoj = los() < 0.55;
  const ubranie = swoj ? w.koszulka : ['#5a6b8a', '#8a5a4a', '#5f7a5a', '#b9a05a'][Math.floor(los() * 4)]!;
  const skora = ['#f0c8a0', '#e0ae84', '#c98f62'][Math.floor(los() * 3)]!;
  b.dodaj(x, 0, z, 0.65 * h, 1.3 * h, 0.45 * h, '#3a4050');
  b.dodaj(x, 1.3 * h, z, 0.85 * h, 1.05 * h, 0.5 * h, ubranie);
  b.dodaj(x, 2.35 * h, z, 0.55 * h, 0.55 * h, 0.5 * h, skora);
  b.dodaj(x, 2.8 * h, z, 0.6 * h, 0.16 * h, 0.55 * h, ['#4a2f1c', '#1f1a18', '#c9a05a', w.koszulka][Math.floor(los() * 4)]!);
  const reka = los() < 0.7 ? 2.1 : 1.35;
  for (const k of [-1, 1]) b.dodaj(x + k * 0.52 * h, reka * h, z, 0.2 * h, 0.95 * h, 0.2 * h, ubranie, 0, 0, reka > 2 ? -k * 0.25 : 0);
  if (los() < 0.35 && reka > 2) { b.dodaj(x, 3.02 * h, z, 1.5 * h, 0.3, 0.08, w.koszulka); b.dodaj(x, 3.02 * h, z + 0.02, 0.5 * h, 0.3, 0.08, w.dodatek); }
  else b.dodaj(x, 2.2 * h, z, 0.75 * h, 0.2 * h, 0.6 * h, w.dodatek);
}

function wioska(o: OpcjeCeremonii): Bryly {
  const b = new Bryly();
  const los = kostka(o.ziarno + 7);
  b.dodaj(0, -0.3, -60, 220, 0.3, 130, '#7fae58');
  b.dodaj(0, 0, DROGA, 220, 0.05, 8, '#6a6a6c');
  for (let i = -18; i <= 18; i++) b.dodaj(i * 6, 0.05, DROGA, 2.4, 0.02, 0.18, '#e8e4d8');
  for (const k of [-1, 1]) b.dodaj(0, 0, DROGA + k * 4.6, 220, 0.12, 1.2, '#c9b58a');
  miejsca3d(b, o.wies, o.barwy);
  // Domy stoją w głębi i tam, gdzie wieś jeszcze nie wyrosła.
  [-88, -74, -60, -47, 21, 34, 47, 61, 75].forEach((x, i) => dom(b, x, -72 - (i % 3), DOMY[i % DOMY.length]!));
  if (o.wies.stopien < 5) dom(b, -33, -73, DOMY[1]);
  if (o.wies.stopien < 2) dom(b, 5, -74, DOMY[2]);
  for (let i = 0; i < 26; i++) drzewo(b, -100 + i * 8 + los() * 4, -92 - los() * 16, 7 + los() * 5);
  // Kościelna wieża nad dachami.
  b.dodaj(-16, 0, -104, 8, 20, 8, '#f0e9d6');
  for (let i = 0; i < 6; i++) b.dodaj(-16, 20 + i * 1.5, -104, 9 - i * 1.5, 1.5, 9 - i * 1.5, '#5f7a6a');
  // Proporce za plecami tłumu, na przemian w barwach klubu.
  for (let x = -75; x < 60; x += 15) {
    b.dodaj(x, 0, DROGA - 9.4, 0.25, 7.6, 0.25, '#8a6a48');
    for (let i = 0; i < 14; i++) {
      const y = 7.3 - Math.sin((Math.PI * (i + 0.5)) / 14) * 1.1;
      b.dodaj(x + 0.55 + i * 1.07, y, DROGA - 9.4, 1.08, 0.05, 0.05, '#e8e4d8');
      b.dodaj(x + 0.55 + i * 1.07, y - 0.8, DROGA - 9.4, 0.62, 0.8, 0.06, i % 2 ? o.barwy.koszulka : o.barwy.dodatek);
    }
  }
  return b;
}

/** Traktor z przodu, za nim przyczepa z burtami w barwach klubu. Przód w stronę dodatnich x. */
function zaprzeg(b: Bryly, o: OpcjeCeremonii): void {
  b.dodaj(7.6, 0.9, 0, 3.4, 1.35, 1.5, '#c62828'); b.dodaj(9.32, 1.05, 0, 0.1, 0.95, 1.2, '#2a2a2c'); b.dodaj(8.6, 2.25, 0.4, 0.18, 1.2, 0.18, '#2a2a2c');
  b.dodaj(5.4, 0.9, 0, 1.6, 0.9, 1.8, '#a82020'); b.dodaj(5.3, 1.8, 0, 0.9, 0.3, 1.1, '#1b1b1b');
  for (const x of [4.6, 6.1]) for (const z of [-0.85, 0.85]) b.dodaj(x, 1.8, z, 0.14, 2.3, 0.14, '#2a2a2c');
  b.dodaj(5.35, 4.1, 0, 2, 0.2, 2.1, '#c62828');
  // Kierowca: kierownik drużyny w czapce.
  b.dodaj(5.3, 2.1, 0, 0.6, 1, 0.8, '#5a6b8a'); b.dodaj(5.3, 3.1, 0, 0.5, 0.5, 0.5, '#e0ae84'); b.dodaj(5.35, 3.55, 0, 0.6, 0.15, 0.6, '#4a5a3a');
  const kolo = (x: number, z: number, r: number) => { for (let a = 0; a < 4; a++) b.dodaj(x, r * 0.59, z, r * 2, r * 0.82, 0.5, '#1b1b1b', 0, 0, (a * Math.PI) / 4); b.dodaj(x, r * 0.6, z, r * 0.8, r * 0.8, 0.56, '#f2c230'); };
  for (const z of [-1.15, 1.15]) { kolo(5, z, 1.25); kolo(8.6, z, 0.75); kolo(-3, z * 1.25, 0.8); kolo(1.6, z * 1.25, 0.8); }
  b.dodaj(3.7, 0.9, 0, 1.6, 0.18, 0.2, '#3d3d40');
  b.dodaj(-0.7, PACZKA - 0.25, 0, 7.6, 0.25, 4, '#8a6a48');
  for (const z of [-1.95, 1.95]) { b.dodaj(-0.7, PACZKA, z, 7.6, 0.75, 0.14, o.barwy.koszulka); b.dodaj(-0.7, PACZKA + 0.28, z, 7.62, 0.2, 0.16, o.barwy.dodatek); }
  for (const x of [-4.45, 3.05]) b.dodaj(x, PACZKA, 0, 0.14, 0.75, 4, o.barwy.koszulka);
  const [kolor, h] = KOLOR_TROFEUM[o.puchar];
  puchar(b, KAPITAN[0], PACZKA + 2.95, KAPITAN[1], h * 1.9, kolor);
}

const [M, Q, E, P, S] = [new Matrix4(), new Quaternion(), new Euler(), new Vector3(), new Vector3()];

/** Powrót z pucharem: traktor wiezie drużynę na przyczepie przez wieś, a ludzie stoją wzdłuż drogi. */
export class CeremoniaScena {
  private readonly renderer: WebGLRenderer;
  private readonly scena = new Scene();
  private readonly kam = new PerspectiveCamera(38, 1, 1, 260);
  private readonly woz = new Group();
  private readonly ludzie: Postacie;
  private readonly tlum: InstancedMesh[];
  private readonly konfetti: InstancedMesh;
  private readonly slonce = new DirectionalLight('#ffd9a0', 2.7);
  private readonly o: OpcjeCeremonii;
  private t: number;

  constructor(canvas: HTMLCanvasElement, o: OpcjeCeremonii) {
    this.o = o;
    // Bez ruchu od razu widać finał: traktor pod sklepem.
    this.t = o.ruch ? 0 : JAZDA;
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.scena.background = new Color('#f3c79a');
    this.scena.fog = new Fog('#f3c79a', 60, 170);
    const s = this.slonce;
    s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048);
    Object.assign(s.shadow.camera, { left: -34, right: 34, top: 26, bottom: -26, near: 1, far: 120 });
    s.shadow.normalBias = 0.05;
    const w = new Bryly();
    zaprzeg(w, o);
    const siatka = w.siatka();
    this.ludzie = new Postacie(o.ludzie, true);
    this.ludzie.siatka.position.y = PACZKA;
    this.woz.add(siatka, this.ludzie.siatka);
    this.woz.position.z = DROGA;
    const los = kostka(o.ziarno + 3);
    this.tlum = [0, 1].map((nr) => {
      const b = new Bryly();
      for (let i = 0; i < 60; i++) {
        const x = -62 + i * 1.6 + los() * 0.8;
        if (i % 2 === nr) kibic(b, x, DROGA - 6 - los() * 2.4, los, o.barwy);
        // Od strony kamery stoją tylko dzieci, żeby nikt nie zasłaniał przyczepy.
        else if (i % 5 === 0) kibic(b, x, DROGA + 5.8 + los(), los, o.barwy, 0.42);
      }
      return b.siatka();
    });
    this.konfetti = new InstancedMesh(new BoxGeometry(0.2, 0.02, 0.28), new MeshBasicMaterial(), KONFETTI);
    this.konfetti.instanceMatrix.setUsage(DynamicDrawUsage);
    this.konfetti.frustumCulled = false;
    const kolory = [o.barwy.koszulka, o.barwy.dodatek, '#ffd24a', '#ffffff'];
    for (let i = 0; i < KONFETTI; i++) this.konfetti.setColorAt(i, new Color(kolory[i % 4]));
    this.scena.add(new HemisphereLight('#ffe9cf', '#7a8a5a', 1.5), s, s.target, wioska(o).siatka(), ...this.tlum, this.woz, this.konfetti);
  }

  rozmiar(szer: number, wys: number): void {
    if (szer < 2 || wys < 2) return;
    this.renderer.setSize(szer, wys, false);
    this.kam.aspect = szer / wys;
    // Na szerokim ekranie po prawej stoi karta z wynikiem, więc przyczepa jedzie lewą połową.
    if (szer > 900) this.kam.setViewOffset(szer, wys, szer * 0.18, 0, szer, wys); else this.kam.clearViewOffset();
    this.kam.updateProjectionMatrix();
  }

  rysuj(dt: number): void {
    if (this.o.ruch) this.t += dt;
    const t = this.t;
    const u = Math.min(1, t / JAZDA);
    // Równa jazda i łagodne hamowanie.
    const droga = u < 0.7 ? u / 0.85 : 1 - ((1 - u) * (1 - u)) / 0.51;
    const x = START + (META - START) * droga;
    const jedzie = u < 1;
    this.woz.position.x = x;
    this.woz.position.y = jedzie && this.o.ruch ? Math.abs(Math.sin(t * 7)) * 0.05 : 0;
    this.ludzie.siatka.position.y = PACZKA;
    this.o.ludzie.forEach((_, i) => {
      const kapitan = i === this.o.ludzie.length - 1;
      const [lx, lz] = kapitan ? KAPITAN : [-3.7 + (i % 4) * 1.95 + (i > 3 ? 0.4 : 0), i > 3 ? 0 : -1.25];
      const w = (t + i * 0.83) % 5.2;
      this.ludzie.ustaw(i, lx, lz, dt, kapitan ? { t: w + 0.3, typ: 'aut', kto: i } : w < 3.4 ? { t: 0, typ: 'radosc', kto: i } : undefined, w, lx + (kapitan ? 0 : Math.sin(t * 0.7 + i) * 4), 9);
    });
    this.ludzie.koniecKlatki();
    this.tlum.forEach((s, i) => { s.position.y = this.o.ruch ? Math.abs(Math.sin(t * 5 + i * 1.5)) * 0.35 : 0; });
    for (let i = 0; i < KONFETTI; i++) {
      const f = (t * (0.11 + (i % 7) * 0.012) + i * 0.618) % 1;
      M.compose(P.set(x - 13 + ((i * 7.31) % 26) + Math.sin(t + i) * 0.8, 13 * (1 - f), DROGA - 7 + ((i * 3.77) % 14)), Q.setFromEuler(E.set(t * 2 + i, i, t * 3 + i)), S.set(1, 1, 1));
      this.konfetti.setMatrixAt(i, M);
    }
    this.konfetti.instanceMatrix.needsUpdate = true;
    // Kamera płynie razem z wozem, a po postoju powoli go okrąża.
    const waski = Math.max(0, 1.5 - this.kam.aspect);
    const a = -0.42 + 0.34 * u + Math.sin(Math.max(0, t - JAZDA) * 0.16) * 0.3;
    const dal = 24.5 + waski * 9 - 3 * u;
    this.kam.position.set(x + 1 + Math.sin(a) * dal, 6 - u, DROGA + Math.cos(a) * dal);
    this.kam.lookAt(x + 1.2, 4, DROGA);
    this.slonce.position.set(x - 28, 26, DROGA + 34);
    this.slonce.target.position.set(x, 0, DROGA);
    this.renderer.render(this.scena, this.kam);
  }

  staty(): { wywolania: number; trojkaty: number } { return { wywolania: this.renderer.info.render.calls, trojkaty: this.renderer.info.render.triangles }; }
  zwolnij(): void { posprzataj(this.scena, this.renderer); }
}

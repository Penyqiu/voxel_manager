import { CanvasTexture, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Scene, SRGBColorSpace, WebGLRenderer } from 'three';
import type { Trofeum } from '../content/szatnia.ts';
import type { Barwy, Gadzet, PosiadanyGadzet } from '../sim/model/typy.ts';
import { Bryly, posprzataj, puchar } from './bryly.ts';
import { Postacie, type Wyglad } from './postacie.ts';

/** `standard` od 0 (haczyki) do 3 (szafki jak z telewizji). */
export interface OpcjeSzatni { standard: 0 | 1 | 2 | 3; barwy: Barwy; nazwiska: string[]; ludzie: Wyglad[]; gadzety: PosiadanyGadzet[]; trofea: Trofeum[]; ruch: boolean }

/** Pokój ma 17 na 8 jednostek, zawodnik około trzech wysokości. */
const [SZER, GLEB, WYS, MIEJSC, ODSTEP] = [17, 8, 5.4, 11, 1.2];
const TYL = -GLEB / 2;
const naMiejscu = (i: number): number => (i - (MIEJSC - 1) / 2) * ODSTEP;

/** Ściana, pas przy podłodze i podłoga. Od drugiego standardu pas jest w barwach klubu. */
const POKOJ = [
  { sciana: '#c9c2a4', lamperia: '#6f8a6a', podloga: ['#8a6a48', '#7d5f40'], sufit: '#ffd9a0' },
  { sciana: '#ece5d2', lamperia: '', podloga: ['#b9a58a', '#a8947a'], sufit: '#fff0d8' },
  { sciana: '#e6ebef', lamperia: '', podloga: ['#cfd6da', '#b9c2c8'], sufit: '#f4f9ff' },
  { sciana: '#2c3038', lamperia: '', podloga: ['#454b55', '#3d424b'], sufit: '#fff4e2' },
] as const;

export const KOLOR_TROFEUM: Record<Trofeum, readonly [kolor: string, wysokosc: number]> = { europa: ['#e6ecf4', 1.05], liga: ['#ffcf3a', 0.85], gmina: ['#d08a4a', 0.7], hala: ['#f0b93a', 0.55] };

function koszulka(b: Bryly, x: number, y: number, z: number, w: Barwy): void {
  b.dodaj(x, y, z, 0.62, 0.95, 0.14, w.koszulka);
  for (const k of [-1, 1]) b.dodaj(x + k * 0.4, y + 0.55, z, 0.22, 0.4, 0.13, w.wzor === 'gladkie' ? w.dodatek : w.koszulka, 0, 0, k * 0.25);
  const wzor = (dx: number, sx: number) => b.dodaj(x + dx, y + 0.01, z + 0.02, sx, 0.93, 0.13, w.dodatek);
  if (w.wzor === 'pasy') { wzor(-0.18, 0.12); wzor(0.18, 0.12); } else if (w.wzor === 'polowki') wzor(0.155, 0.31); else if (w.wzor === 'szarfa') b.dodaj(x, y + 0.02, z + 0.02, 0.14, 0.95, 0.13, w.dodatek, 0, 0, 0.45);
}

function stanowiska(b: Bryly, o: OpcjeSzatni): void {
  const w = o.barwy;
  const cala = MIEJSC * ODSTEP;
  if (o.standard < 2) {
    const deska = o.standard ? w.koszulka : '#7a5a3a';
    b.dodaj(0, 3.35, TYL + 0.12, cala, 0.3, 0.12, deska);
    if (o.standard) b.dodaj(0, 4.05, TYL + 0.35, cala, 0.1, 0.65, '#a9855a');
    b.dodaj(0, 0.85, TYL + 0.75, cala, 0.14, 0.75, o.standard ? '#a9855a' : '#8a6a48');
    for (let i = 0; i <= 5; i++) b.dodaj(-cala / 2 + 0.3 + (i * (cala - 0.6)) / 5, 0, TYL + 0.75, 0.16, 0.85, 0.6, '#4d3a28');
  }
  for (let i = 0; i < MIEJSC; i++) {
    const x = naMiejscu(i);
    if (o.standard < 2) {
      b.dodaj(x, 3.38, TYL + 0.26, 0.08, 0.1, 0.22, '#3d3d40');
      // Na najniższym poziomie dwa stroje są akurat w praniu.
      if (o.standard || i % 5 !== 3) koszulka(b, x, 2.4 - (o.standard ? 0 : (i % 3) * 0.04), TYL + 0.32, w);
      b.dodaj(x + 0.1, 0.99, TYL + 0.75, 0.5, 0.16, 0.4, i % 2 ? w.spodenki : '#e8e4d8');
    } else if (o.standard === 2) {
      b.dodaj(x, 0.15, TYL + 0.5, ODSTEP - 0.06, 3.75, 0.9, w.koszulka);
      b.dodaj(x, 0.3, TYL + 0.94, ODSTEP - 0.2, 3.45, 0.06, `#${new Color(w.koszulka).lerp(new Color('#ffffff'), 0.16).getHexString()}`);
      for (const y of [0.55, 0.7, 0.85]) b.dodaj(x, y, TYL + 0.98, 0.6, 0.05, 0.03, '#20242c');
      b.dodaj(x + 0.4, 1.8, TYL + 1, 0.08, 0.35, 0.08, '#d8dde2');
      koszulka(b, x, 1.85, TYL + 1.06, w);
    } else {
      b.dodaj(x, 0, TYL + 0.1, ODSTEP, 4.3, 0.12, '#6b4a30');
      for (const k of [-1, 1]) b.dodaj(x + (k * ODSTEP) / 2, 0, TYL + 0.6, 0.08, 4.3, 1.1, '#543822');
      b.dodaj(x, 0, TYL + 0.75, ODSTEP - 0.1, 0.85, 1.2, '#543822');
      b.dodaj(x, 0.85, TYL + 0.8, ODSTEP - 0.16, 0.16, 1.15, w.koszulka);
      b.dodaj(x, 3.45, TYL + 0.6, ODSTEP - 0.08, 0.08, 1, '#543822');
      b.dodaj(x, 3.38, TYL + 0.95, ODSTEP - 0.16, 0.06, 0.08, '#fff6d8');
      koszulka(b, x, 2.1, TYL + 0.5, w);
      for (const k of [-0.18, 0.18]) b.dodaj(x + k, 1.01, TYL + 0.85, 0.22, 0.2, 0.45, '#1b1b1b');
    }
  }
  if (o.standard === 2) b.dodaj(0, 0.75, TYL + 2, cala - 1, 0.16, 0.7, '#a9855a');
  if (o.standard === 2) for (const k of [-5, 0, 5]) b.dodaj(k, 0, TYL + 2, 0.2, 0.75, 0.6, '#59636c');
}

function pokoj(b: Bryly, o: OpcjeSzatni): void {
  const p = POKOJ[o.standard];
  const pas = p.lamperia || o.barwy.koszulka;
  b.dodaj(0, 0, TYL - 0.15, SZER, WYS, 0.3, p.sciana);
  for (const k of [-1, 1]) {
    b.dodaj((k * SZER) / 2 + k * 0.15, 0, 0, 0.3, WYS, GLEB, p.sciana);
    b.dodaj((k * SZER) / 2, 0, 0, 0.06, o.standard === 3 ? 0.3 : 1.9, GLEB, pas);
  }
  b.dodaj(0, 0, TYL + 0.02, SZER, o.standard === 3 ? 0.3 : 1.9, 0.06, pas);
  const plytek = o.standard === 0 ? 12 : 17;
  for (let i = 0; i < plytek; i++) for (let j = 0; j < (o.standard ? 8 : 1); j++) {
    const [sx, sz] = [SZER / plytek, o.standard ? 1 : GLEB];
    b.dodaj(-SZER / 2 + sx * (i + 0.5), -0.2, o.standard ? TYL + j + 0.5 : 0, sx - 0.03, 0.2, sz - 0.03, p.podloga[(i + j) % 2]!);
  }
  b.dodaj(0, -0.3, 0, SZER, 0.12, GLEB, '#2a241e');
  if (o.standard === 0) {
    // Wiadro z mopem, zacieki i żarówka na kablu.
    b.dodaj(-6.1, 0, 1.6, 0.8, 0.75, 0.8, '#8fa3ad'); b.dodaj(-6.1, 0.7, 1.6, 0.68, 0.06, 0.68, '#4a6a7a');
    b.dodaj(-5.75, 0.3, 1.6, 0.1, 3.2, 0.1, '#a9855a', 0, 0, -0.22); b.dodaj(-6.1, 0.55, 1.6, 0.6, 0.25, 0.4, '#cfc9b8');
    for (const [x, y, sx, sy] of [[-7.4, 4.3, 1.2, 1.1], [7.2, 3.9, 1.5, 0.8], [7.5, 4.7, 0.9, 0.7]] as const) b.dodaj(x, y, TYL + 0.02, sx, sy, 0.03, '#a89f7e');
    b.dodaj(0, 4.5, 0.5, 0.04, 0.9, 0.04, '#2a241e'); b.dodaj(0, 4.25, 0.5, 0.24, 0.28, 0.24, '#ffe9a8');
  } else if (o.standard === 3) {
    b.dodaj(0, 0.01, 0.9, 7, 0.03, 3.4, o.barwy.koszulka); b.dodaj(0, 0.03, 0.9, 6.4, 0.02, 2.8, o.barwy.dodatek); b.dodaj(0, 0.04, 0.9, 6.1, 0.02, 2.5, o.barwy.koszulka);
    b.dodaj(0, WYS - 0.08, TYL + 0.4, SZER - 1, 0.08, 0.1, '#fff6d8');
  } else for (const x of [-4, 4]) b.dodaj(x, WYS - 0.15, TYL + 0.5, 3, 0.12, 0.3, '#ffffff');
  if (o.standard === 1) for (let i = 0; i < 6; i++) b.dodaj(SZER / 2 - 0.25, 0.3, -3 + i * 0.28, 0.25, 1.2, 0.2, '#f2efe6');
  // Tablica taktyczna na prawej ścianie, najwyżej ekran.
  const ekran = o.standard === 3;
  b.dodaj(SZER / 2 - 0.08, 2.3, 0.6, 0.1, 2, 3, ekran ? '#111418' : '#7a5a3a');
  b.dodaj(SZER / 2 - 0.12, 2.42, 0.6, 0.1, 1.76, 2.76, ekran ? '#1f6fb0' : '#2f7a45');
  b.dodaj(SZER / 2 - 0.18, 2.42, 0.6, 0.04, 1.76, 0.05, '#ffffff');
  for (const [y, z] of [[2.7, -0.4], [3.2, -0.3], [3.7, -0.4], [2.9, 0.3], [3.5, 0.3], [3.2, 1.3], [2.8, 1.6]] as const) b.dodaj(SZER / 2 - 0.2, y, z, 0.05, 0.16, 0.16, z > 0.5 ? '#ffd24a' : '#ffffff');
}

/** Półka z pucharami na lewej ścianie. W wyższych ligach to podświetlona gablota. */
function polki(b: Bryly, o: OpcjeSzatni): void {
  const x = -SZER / 2 + 0.55;
  const deska = o.standard === 3 ? '#dfe7ee' : o.standard ? '#a9855a' : '#7a5a3a';
  const poziomow = o.trofea.length > 5 ? 2 : 1;
  for (let j = 0; j < poziomow; j++) b.dodaj(x, 2 + j * 1.35, -0.4, 0.95, 0.1, 5.4, deska);
  if (o.standard === 3) b.dodaj(x - 0.42, 1.9, -0.4, 0.06, 2.7, 5.4, '#fff0c4');
  o.trofea.slice(0, 10).forEach((t, i) => { const [kolor, h] = KOLOR_TROFEUM[t]; puchar(b, x, 2.1 + Math.floor(i / 5) * 1.35, 1.8 - (i % 5) * 1.08, h, kolor); });
  // Bez pucharów na półce stoi to, co zawsze.
  if (!o.trofea.length) { b.dodaj(x, 2.1, 0.8, 0.3, 0.42, 0.3, '#7fb59a'); b.dodaj(x, 2.1, -0.6, 0.5, 0.5, 0.5, '#f4f4ee', 0.4); b.dodaj(x, 2.1, -1.9, 0.35, 0.25, 0.7, '#c8b48a'); }
}

type Kloc = (x: number, y: number, z: number, sx: number, sy: number, sz: number, k: string, ry?: number, rx?: number, rz?: number) => void;

const SPRZET: Record<Gadzet, (k: Kloc) => void> = {
  // Beczka przekrojona wzdłuż, na nogach z rurek.
  grill(k) {
    const [x, z] = [5.9, 2.5];
    for (const a of [-0.6, 0.6]) for (const c of [-0.25, 0.25]) k(x + a, 0, z + c, 0.1, 0.95, 0.1, '#3d3d40');
    k(x, 0.9, z, 1.7, 0.45, 0.85, '#8a3a24'); k(x, 1.35, z, 1.6, 0.05, 0.75, '#1f1f22');
    for (let i = 0; i < 4; i++) k(x - 0.55 + i * 0.36, 1.4, z, 0.14, 0.12, 0.5, '#b5563a');
    k(x, 1.35, z - 0.62, 1.7, 0.8, 0.12, '#8a3a24', 0, -0.35);
  },
  glosnik(k) {
    const [x, z] = [7.4, -3.2];
    k(x, 0, z, 1, 1.9, 0.9, '#23262e');
    k(x, 0.25, z + 0.46, 0.75, 0.75, 0.05, '#4a5160'); k(x, 0.45, z + 0.49, 0.35, 0.35, 0.05, '#c9ced8');
    k(x, 1.2, z + 0.46, 0.45, 0.45, 0.05, '#4a5160'); k(x + 0.3, 1.72, z + 0.47, 0.1, 0.08, 0.05, '#ff5a4a');
  },
  ekspres(k) {
    const [x, z] = [-7.3, 2.9];
    k(x, 0, z, 1.5, 1.2, 1, '#a9855a');
    k(x, 1.2, z, 0.95, 1.05, 0.75, '#c4ccd4'); k(x, 1.45, z + 0.3, 0.7, 0.45, 0.2, '#23262e'); k(x, 2.02, z + 0.38, 0.6, 0.12, 0.03, '#ff5a4a');
    k(x, 1.42, z + 0.42, 0.18, 0.2, 0.18, '#ffffff'); k(x + 0.6, 1.2, z + 0.1, 0.18, 0.2, 0.18, '#ffffff');
  },
  stol(k) {
    const [x, z] = [3.4, 1.7];
    for (const a of [-1, 1]) for (const c of [-0.5, 0.5]) k(x + a, 0, z + c, 0.18, 1, 0.18, '#4d3a28');
    k(x, 0.95, z, 2.5, 0.4, 1.4, '#7a4a2a'); k(x, 1.32, z, 2.2, 0.05, 1.1, '#3d9a4a');
    for (let i = 0; i < 4; i++) { const u = x - 0.8 + i * 0.53; k(u, 1.55, z, 0.05, 0.05, 1.9, '#d8dde2'); for (const c of [-0.3, 0.05, 0.4]) k(u, 1.38, z + c, 0.12, 0.3, 0.12, i % 2 ? '#d23c2f' : '#2b5fb0'); }
  },
  // Stoi na podwórku, widać go przez okno.
  autokar(k) {
    k(3.6, 4.42, TYL + 0.05, 2.6, 0.5, 0.05, '#c8402f'); k(3.6, 4.62, TYL + 0.08, 2.3, 0.2, 0.04, '#cfe3ec'); k(3.6, 4.92, TYL + 0.05, 2.4, 0.07, 0.05, '#f0e9d6');
  },
};

/** Szatnia klubu: standard zależy od ligi, a na półkach i podłodze stoi to, co klub zdobył i kupił. */
export class SzatniaScena {
  private readonly renderer: WebGLRenderer;
  private readonly scena = new Scene();
  private readonly kam = new PerspectiveCamera(32, 1, 1, 80);
  private readonly ludzie: Postacie;
  private readonly o: OpcjeSzatni;
  private t = 0;

  constructor(canvas: HTMLCanvasElement, o: OpcjeSzatni) {
    this.o = o;
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.scena.background = new Color('#15111d');
    const b = new Bryly();
    pokoj(b, o);
    // Okno wysoko nad szafkami.
    b.dodaj(3.6, 4.3, TYL + 0.02, 3, 0.95, 0.04, '#8ec5ea');
    for (const g of o.gadzety) {
      const kolor = new Color();
      SPRZET[g.co]((x, y, z, sx, sy, sz, k, ry, rx, rz) => b.dodaj(x, y, z, sx, sy, sz, g.zepsuty ? `#${kolor.set(k).lerp(new Color('#6f6c68'), 0.65).getHexString()}` : k, ry, rx, rz));
    }
    for (const x of [2.05, 3.6, 5.15]) b.dodaj(x, 4.25, TYL + 0.1, 0.1, 1.05, 0.08, '#f2efe6');
    for (const y of [4.22, 5.25]) b.dodaj(3.6, y, TYL + 0.1, 3.2, 0.1, 0.1, '#f2efe6');
    stanowiska(b, o);
    polki(b, o);
    const bryly = b.siatka();
    const swiatlo = new DirectionalLight(POKOJ[o.standard].sufit, o.standard ? 1.9 : 1.2);
    swiatlo.position.set(3, 12, 9);
    swiatlo.castShadow = true;
    swiatlo.shadow.mapSize.set(1024, 1024);
    Object.assign(swiatlo.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 30 });
    swiatlo.shadow.normalBias = 0.04;
    const lampa = new PointLight(POKOJ[o.standard].sufit, o.standard ? 30 : 70, 24);
    lampa.position.set(0, 4.2, 0.8);
    this.ludzie = new Postacie(o.ludzie, true);
    this.scena.add(new HemisphereLight('#f4f0ff', '#8a7a68', o.standard ? 1.5 : 1.1), swiatlo, lampa, bryly, this.ludzie.siatka, this.napisy());
  }

  /** Nazwiska nad miejscami, na jednej teksturze. */
  private napisy(): Mesh {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 160;
    const g = c.getContext('2d')!;
    const { standard: st, barwy, nazwiska } = this.o;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const krok = c.width / MIEJSC;
    if (st) nazwiska.forEach((n, i) => {
      const x = krok * (i + 0.5);
      g.fillStyle = st === 1 ? '#fffbe8' : st === 2 ? '#f4f4f0' : barwy.koszulka;
      g.fillRect(x - krok * 0.44, 90, krok * 0.88, 56);
      if (st === 3) { g.strokeStyle = '#fff6d8'; g.lineWidth = 3; g.strokeRect(x - krok * 0.44, 90, krok * 0.88, 56); }
      let r = 34;
      do g.font = `${st === 1 ? 'italic ' : ''}600 ${r}px 'Barlow Condensed', 'Arial Narrow', sans-serif`; while (g.measureText(n).width > krok * 0.82 && --r > 14);
      g.lineWidth = 5;
      g.strokeStyle = '#17131f';
      if (st === 3) g.strokeText(n, x, 119);
      g.fillStyle = st === 3 ? '#ffffff' : '#20242c';
      g.fillText(n, x, 119);
    });
    const mapa = new CanvasTexture(c);
    mapa.colorSpace = SRGBColorSpace;
    mapa.anisotropy = 4;
    const m = new Mesh(new PlaneGeometry(MIEJSC * ODSTEP, (MIEJSC * ODSTEP * c.height) / c.width), new MeshBasicMaterial({ map: mapa, transparent: true }));
    m.position.set(0, [0, 3.82, 3.6, 3.88][st]!, TYL + [0, 0.7, 1.02, 1.17][st]!);
    m.visible = st > 0;
    return m;
  }

  rozmiar(szer: number, wys: number): void {
    if (szer < 2 || wys < 2) return;
    this.renderer.setSize(szer, wys, false);
    this.kam.aspect = szer / wys;
    this.kam.updateProjectionMatrix();
  }

  rysuj(dt: number): void {
    if (this.o.ruch) this.t += dt;
    const t = this.t;
    // Cały pokój ma się zmieścić: na wąskim ekranie kamera staje dalej.
    const pol = Math.tan(((this.kam.fov / 2) * Math.PI) / 180);
    const dal = Math.max((WYS / 2 + 0.15) / pol, (SZER / 2 - 0.6) / (pol * this.kam.aspect));
    const bok = Math.sin(t * 0.18) * 1.6;
    this.kam.position.set(bok, 3.9, dal + 0.6);
    this.kam.lookAt(bok * 0.35, 2.45, 0);
    const miejsca = [[-3.2, 0.4], [-1.6, 0.9], [0.9, 0.2]] as const;
    this.o.ludzie.forEach((_, i) => {
      const [x, z] = miejsca[i]!;
      const [cx, cz] = miejsca[(i + (Math.sin(t * 0.4 + i) > 0 ? 1 : 2)) % this.o.ludzie.length] ?? [0, 9];
      this.ludzie.ustaw(i, x, z, dt, undefined, t, (cx + Math.sin(t * 0.3 + i) * 2) * 0.7, cz + 3);
    });
    this.ludzie.koniecKlatki();
    this.renderer.render(this.scena, this.kam);
  }

  staty(): { wywolania: number; trojkaty: number } { return { wywolania: this.renderer.info.render.calls, trojkaty: this.renderer.info.render.triangles }; }
  zwolnij(): void { posprzataj(this.scena, this.renderer); }
}

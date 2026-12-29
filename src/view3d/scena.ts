import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, HemisphereLight, IcosahedronGeometry, InstancedMesh,
  LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Scene, type ShaderMaterial, Vector3, WebGLRenderer,
  type Material, type Object3D, type Texture,
} from 'three';
import { BOISKO } from '../config/transmisja.ts';
import { CIALA, EFEKTY, NIEBO, PORY, SLONCE, WIDOK, type Swiatlo } from '../config/widok3d.ts';
import { LUDZI, NA_DRUZYNE, type AkcjaOsi, type OsFazy } from '../sim/match/os.ts';
import type { Barwy, StanMurawy, Wies } from '../sim/model/typy.ts';
import { Bryly, kostka } from './bryly.ts';
import { Ciala } from './ciala.ts';
import { murawa } from './murawa.ts';
import { transparenty } from './transparenty.ts';
import { Czastki, Flagi, kaluze, niebo, Siatki, Slady } from './efekty.ts';
import { miejsca3d } from './wies.ts';
import { budowa, haldy, okolica, stadion, type Miejsce, type Pora } from './otoczenie.ts';
import { Postacie, trwajacaAkcja, type Wyglad } from './postacie.ts';

export interface OpcjeSceny {
  /** Liczba ukończonych rozbudów obiektu, na którym odbywa się mecz. */
  stadion: number;
  budowa: { cel: number; postep: number } | null;
  pora: Pora;
  pogoda: 'slonce' | 'chmury' | 'deszcz' | 'mgla' | 'snieg';
  swiatlo: Swiatlo;
  /** Derby: na trybunach płoną race. */
  derby: boolean;
  murawa: StanMurawy;
  /** Hasła kibiców na płocie naprzeciw kamery, najwyżej trzy. */
  transparenty: readonly string[];
  /** Okolica klubu gracza; null, gdy gramy u kogoś innego. */
  wies: Wies | null;
  widzow: number;
  barwyGospodarza: Barwy;
  /** Wygląd każdego numeru osi czasu; null, gdy oglądamy sam stadion. */
  ludzie: (Wyglad | null)[] | null;
  jakosc: 'wysoka' | 'niska';
}
export interface KlatkaWidoku {
  ludzie: Float32Array;
  pilka: [number, number, number];
  os: OsFazy | null;
  t: number;
  powtorka: boolean;
  ujecie?: number;
}
export type Kamera = 'tv' | 'taktyka' | 'obrot';

const SEDZIA: Wyglad = { barwy: { koszulka: '#1b1b1b', dodatek: '#e8e337', spodenki: '#1b1b1b', wzor: 'gladkie' }, twarz: { skora: 0, wlosy: 5, fryzura: 'zakola', zarost: 'wasy', okulary: false, zmarszczki: true, piegi: false }, bramkarz: false };
const UBRANIA = ['#7a4a2b', '#3d5a80', '#5c6b3c', '#8a8f8c', '#a8321f', '#2d3a44', '#c9a94e', '#6a1b3a', '#d8d2c2', '#4f7566'];

/** Czy przeglądarka w ogóle umie WebGL 2. */
export function maWebGL(): boolean {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    g?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!g;
  } catch {
    return false;
  }
}

export class Scena {
  readonly renderer: WebGLRenderer;
  private readonly scena = new Scene();
  private readonly kam = new PerspectiveCamera(30, 16 / 9, 1, 900);
  private readonly slonce: DirectionalLight;
  private readonly tlum: InstancedMesh[] = [];
  private readonly postacie: Postacie | null;
  private readonly pilka: Mesh | null = null;
  private readonly kartka: Mesh | null = null;
  private opad: LineSegments | Points | null = null;
  private readonly sedzia = { x: 6, z: 6 };
  /** Liniowi: pierwszy pilnuje prawej połowy od strony kamery, drugi lewej po drugiej stronie boiska. */
  private readonly liniowi = [{ x: 30, z: BOISKO.szerokosc / 2 + WIDOK.liniowy.bok }, { x: -30, z: -BOISKO.szerokosc / 2 - WIDOK.liniowy.bok }];
  private readonly choragiewki = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), 4);
  private readonly ciala = new Ciala(LUDZI + 1, (i) => Math.floor(i / NA_DRUZYNE));
  private readonly cele = new Float32Array((LUDZI + 1) * 2);
  private readonly bramkarze: number[] = [];
  /** Czas osi z poprzedniej klatki: fizyka idzie tempem meczu, więc staje na pauzie i zwalnia w powtórce. */
  private zegar: { os: OsFazy | null; t: number; dt: number } = { os: null, t: 0, dt: 0 };
  private readonly cel = new Vector3();
  private readonly polozenie = new Vector3();
  private readonly patrz = new Vector3();
  private readonly siatki = new Siatki();
  private readonly slady: Slady;
  private readonly czastki: Czastki;
  private flagi: Flagi | null = null;
  private woda: ShaderMaterial | null = null;
  private readonly race: Miejsce[] = [];
  private readonly o: OpcjeSceny;
  private wBramce = false;
  private skok = true;
  private czas = 0;
  private ostatniePilka: [number, number, number] = [0, 0.2, 0];
  private byloZza = false;
  private readonly blisko = 1;
  private readonly pomocniczy = new Vector3();
  private bylaPowtorka = false;
  emocje = 0;
  kamera: Kamera = 'tv';
  /** Kąt i wysokość widoku obracanego myszą. */
  obrot = { kat: 0.5, wys: 0.42, odl: 118, sam: true };

  constructor(canvas: HTMLCanvasElement, o: OpcjeSceny) {
    this.o = o;
    const wysoka = o.jakosc === 'wysoka';
    this.renderer = new WebGLRenderer({ canvas, antialias: wysoka, stencil: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, wysoka ? 1.5 : 1));
    this.renderer.shadowMap.enabled = wysoka;
    this.renderer.shadowMap.type = PCFShadowMap;
    const n = o.swiatlo === 'dzien' ? NIEBO[o.pogoda] : NIEBO[o.swiatlo];
    const sl = SLONCE[o.swiatlo];
    const p = PORY[o.pora];
    this.scena.background = new Color(n.dol);
    this.scena.add(niebo(n.gora, n.dol, o.swiatlo === 'zachod' ? '#ff8c42' : undefined));
    this.scena.fog = new Fog(n.dol, n.mgla * 0.45, n.mgla);
    this.scena.add(new HemisphereLight(n.gora, '#8a9a6a', n.tlo), new AmbientLight('#ffffff', 0.35));
    this.slonce = new DirectionalLight(sl.barwa, n.slonce);
    this.slonce.position.fromArray(sl.poz);
    if (wysoka) {
      this.slonce.castShadow = true;
      this.slonce.shadow.mapSize.set(WIDOK.cien, WIDOK.cien);
      const c = this.slonce.shadow.camera;
      [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-82, 82, 62, -62, 10, 240];
      this.slonce.shadow.bias = -0.0006;
      this.slonce.shadow.normalBias = 0.05;
    }
    this.scena.add(this.slonce, this.slonce.target);

    const snieg = o.pogoda === 'snieg';
    const ziemia = new Mesh(new PlaneGeometry(1400, 1400), new MeshLambertMaterial({ color: snieg ? '#dfe6e9' : p.trawa }));
    ziemia.rotation.x = -Math.PI / 2;
    ziemia.position.y = -0.03;
    ziemia.receiveShadow = true;
    const plyta = murawa(o.stadion, p.trawa, o.murawa, o.pora, snieg);
    // Ziemia idzie pierwsza, bo kałuże muszą się narysować zaraz po niej.
    ziemia.renderOrder = plyta.siatka.renderOrder = -3;
    this.slady = new Slady(o.murawa === 'snieg' ? '#7d8a68' : '#5d4527');
    this.czastki = new Czastki(EFEKTY.czastek);
    this.scena.add(ziemia, plyta.siatka, this.siatki.siatka, this.slady.siatka, this.czastki.siatka);

    const r = kostka(1998 + o.stadion);
    const wies = new Bryly();
    wies.snieg = snieg;
    okolica(wies, r, o.pora, o.stadion, o.wies, o.swiatlo === 'wieczor');
    if (o.wies) miejsca3d(wies, o.wies, o.barwyGospodarza);
    const obiekt = new Bryly();
    obiekt.snieg = snieg;
    const miejsca = stadion(obiekt, r, o.stadion, [o.barwyGospodarza.koszulka, o.barwyGospodarza.dodatek]);
    if (o.budowa) budowa(obiekt, r, o.budowa.cel, o.budowa.postep);
    if (snieg) haldy(obiekt, r);
    obiekt.snieg = false;
    if (o.transparenty.length) this.scena.add(transparenty(obiekt, o.transparenty, o.barwyGospodarza));
    // Wieś leży poza zasięgiem cienia, więc nie płacimy za nią w mapie cieni.
    this.scena.add(wies.siatka(false, false), obiekt.siatka(wysoka, wysoka));
    this.widownia(miejsca, o, r, wysoka);

    if (o.ludzie) {
      const pusty: Wyglad = SEDZIA;
      o.ludzie.forEach((w, i) => { if (w?.bramkarz) this.bramkarze.push(i); });
      this.postacie = new Postacie([...o.ludzie.map((w) => w ?? pusty), SEDZIA, SEDZIA, SEDZIA], wysoka);
      ['#e8e2cf', '#ff7a1a', '#e8e2cf', '#ff7a1a'].forEach((c, i) => this.choragiewki.setColorAt(i, new Color(c)));
      this.choragiewki.frustumCulled = false;
      this.pilka = new Mesh(new IcosahedronGeometry(0.34, 1), new MeshLambertMaterial(snieg ? { color: '#ff6a13', emissive: '#6b2200' } : { color: '#ffffff', emissive: '#555555' }));
      this.pilka.castShadow = wysoka;
      this.kartka = new Mesh(new BoxGeometry(0.45, 0.65, 0.08), new MeshBasicMaterial({ color: '#f2c230' }));
      this.kartka.visible = false;
      this.scena.add(this.postacie.siatka, this.pilka, this.kartka, this.choragiewki);
    } else this.postacie = null;
    if (wysoka && plyta.kaluze.length && !snieg) {
      const [m, ...odbicie] = kaluze(plyta.kaluze, n.gora, this.postacie?.siatka ?? null);
      this.woda = (m as Mesh).material as ShaderMaterial;
      this.scena.add(m!, ...odbicie);
    }
    if (o.pogoda === 'deszcz' || o.pogoda === 'snieg') this.opady(o.pogoda, r);
  }

  /** Kibice w czterech grupach. Podskakują grupami, więc animacja nie wymaga przeliczania każdej osoby. */
  private widownia(miejsca: Miejsce[], o: OpcjeSceny, r: () => number, cien: boolean): void {
    const wolne = [...miejsca];
    for (let i = wolne.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [wolne[i], wolne[j]] = [wolne[j]!, wolne[i]!]; }
    // Obiekt mieści mniej figurek niż prawdziwych ludzi, więc przy dużych liczbach pokazujemy zapełnienie.
    const ilu = Math.min(wolne.length, WIDOK.kibicow, o.widzow <= 250 ? o.widzow : Math.round(250 + (o.widzow - 250) * 0.28));
    const grupy = [0, 1, 2, 3].map(() => new Bryly());
    for (let i = 0; i < ilu; i++) {
      const { x, y, z, obrot, siedzi } = wolne[i]!;
      const b = grupy[i % 4]!;
      const klubowy = r() < 0.4;
      const ubranie = klubowy ? o.barwyGospodarza.koszulka : UBRANIA[Math.floor(r() * UBRANIA.length)]!;
      const [w, h] = [siedzi ? 0.95 : 1.55, 0.42];
      b.dodaj(x, y, z, 0.62, w, h, ubranie, obrot).dodaj(x, y + w, z, 0.4, 0.42, 0.4, ['#f0c8a0', '#e3b48a', '#d9a577'][Math.floor(r() * 3)]!, obrot);
      // Szalik rozciągnięty nad głową.
      if (klubowy && r() < 0.3) b.dodaj(x, y + w + 0.62, z, 0.62, 0.24, 0.1, o.barwyGospodarza.koszulka, obrot).dodaj(x, y + w + 0.62, z, 1.15, 0.22, 0.07, o.barwyGospodarza.dodatek, obrot);
      const czapka = r();
      if (czapka < 0.55) b.dodaj(x, y + w + 0.4, z, 0.44, 0.14, 0.44, klubowy ? o.barwyGospodarza.dodatek : czapka < 0.3 ? '#4a3524' : '#7d8a94', obrot);
    }
    const naFlagi = wolne.slice(0, ilu).filter((m) => m.y < 9);
    this.flagi = new Flagi(naFlagi.slice(0, Math.min(EFEKTY.flag, Math.floor((o.widzow / EFEKTY.flagaNa) * (o.derby ? 2 : 1)))), o.barwyGospodarza);
    this.scena.add(this.flagi.siatka);
    if (o.derby) this.race.push(...naFlagi.filter((m) => m.z < 0).slice(-EFEKTY.race));
    for (const g of grupy) if (g.ile) { const m = g.siatka(cien, false); this.tlum.push(m); this.scena.add(m); }
  }

  private opady(typ: 'deszcz' | 'snieg', r: () => number): void {
    const deszcz = typ === 'deszcz';
    const n = deszcz ? WIDOK.deszcz : WIDOK.snieg;
    const p = new Float32Array(n * (deszcz ? 6 : 3));
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [(r() - 0.5) * 150, r() * 45, (r() - 0.5) * 120];
      if (deszcz) p.set([x, y, z, x + 0.15, y + 1.3, z], i * 6); else p.set([x, y, z], i * 3);
    }
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(p, 3));
    this.opad = deszcz ? new LineSegments(g, new LineBasicMaterial({ color: '#cfdde6', transparent: true, opacity: 0.45 })) : new Points(g, new PointsMaterial({ color: '#ffffff', size: 0.45 }));
    this.opad.frustumCulled = false;
    this.scena.add(this.opad);
  }

  rozmiar(szer: number, wys: number): void {
    if (szer < 2 || wys < 2) return;
    this.renderer.setSize(szer, wys, false);
    this.kam.aspect = szer / wys;
    this.kam.updateProjectionMatrix();
  }

  /** Następna klatka zaczyna nową scenę: bez wygładzania ruchu z poprzedniej. */
  ciecie(): void { this.skok = true; this.postacie?.zapomnij(); this.ciala.zapomnij(); }

  rysuj(dt: number, k: KlatkaWidoku | null): void {
    this.czas += dt;
    if (k && this.postacie) this.ruch(k, dt);
    this.emocje = Math.max(0, this.emocje - dt * 0.35);
    this.tlum.forEach((m, i) => { m.position.y = this.emocje > 0.02 ? Math.abs(Math.sin(this.czas * 8 + i * 1.4)) * 0.55 * Math.min(1, this.emocje) : 0; });
    if (this.opad) this.opad.position.y = -((this.czas * (this.opad instanceof Points ? 3 : 32)) % 45) * (this.opad instanceof Points ? 0.2 : 0.5);
    this.siatki.ruch(dt);
    this.flagi?.ruch(this.czas, this.emocje);
    if (this.woda) this.woda.uniforms.t!.value = this.czas;
    this.ustawKamere(dt, k);
    this.klebyDymu();
    this.renderer.render(this.scena, this.kam);
  }

  /** Mgła, para z ust, race i poświata lamp: wszystko, co miękkie, w jednym rysowaniu. */
  private klebyDymu(): void {
    const [C, t, o] = [this.czastki, this.czas, this.o];
    C.kadr(this.renderer.domElement.height, this.kam.fov);
    C.zacznij();
    const pol = o.jakosc === 'niska' ? 2 : 1;
    if (o.pogoda === 'mgla' && o.swiatlo === 'dzien') for (let i = 0; i < EFEKTY.klebowMgly; i += pol) {
      const x = ((i * 37 + t * (0.8 + (i % 3) * 0.4)) % 150) - 75;
      C.dodaj(x, 2 + (i % 4), ((i * 53) % 96) - 52, 26 + (i % 5) * 4, 0.82, 0.85, 0.85, 0.13, 1);
    }
    const P = this.postacie;
    const [pr, pg, pb] = o.pogoda === 'snieg' ? [0.6, 0.7, 0.8] as const : [1, 1, 1] as const;
    if (P && (o.pogoda === 'snieg' || o.pora === 'zima')) for (let i = 0; i < P.ilu; i++) {
      const [x, z, kat] = P.usta(i);
      const u = (t / EFEKTY.oddech + i * 0.37) % 1;
      if (Number.isNaN(x) || u > 0.45) continue;
      const w = u / 0.45;
      C.dodaj(x + Math.sin(kat) * (0.35 + w * 0.9), 2.5 + w * 0.35, z + Math.cos(kat) * (0.35 + w * 0.9), 0.4 + w, pr, pg, pb, 0.6 * (1 - w), 1);
    }
    for (const [i, m] of this.race.entries()) {
      const mig = 0.8 + Math.sin(t * 23 + i * 5) * 0.2;
      C.dodaj(m.x, m.y + 2.5, m.z, 7, 1, 0.22, 0.12, 0.55 * mig, 0);
      C.dodaj(m.x, m.y + 2.5, m.z, 1.3, 1, 0.75, 0.6, mig, 0.2);
      for (let j = 0; j < EFEKTY.dymu; j += pol) {
        const u = (t * 0.13 + j / EFEKTY.dymu + i * 0.21) % 1;
        C.dodaj(m.x + u * 9 + Math.sin(j * 2.4 + t) * u * 1.6, m.y + 2.6 + u * 11, m.z - u * 2, 1.4 + u * 8, 0.86, 0.45, 0.42, 0.34 * (1 - u), 0.9);
      }
    }
    if (o.swiatlo === 'wieczor' && o.stadion >= 4) for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const zap = o.stadion >= 7 ? 9 : 6.5;
      C.dodaj(x * (BOISKO.dlugosc / 2 + zap), (o.stadion >= 6 ? 26 : 20) + 1.4, z * (BOISKO.szerokosc / 2 + zap), 24, 0.95, 0.97, 1, 0.5, 0);
      C.dodaj(x * (BOISKO.dlugosc / 2 + zap), (o.stadion >= 6 ? 26 : 20) + 1.4, z * (BOISKO.szerokosc / 2 + zap), 7, 1, 1, 0.95, 0.8, 0);
    }
    C.gotowe();
  }

  private ruch(k: KlatkaWidoku, dt: number): void {
    const P = this.postacie!;
    if (k.powtorka !== this.bylaPowtorka) { this.bylaPowtorka = k.powtorka; this.ciecie(); }
    // W przewijanych fazach nie ma pozycji: zostaje ostatni kadr.
    if (k.os) this.ostatniePilka = k.pilka;
    const [bx, by, bz] = this.ostatniePilka;
    // Sędzia trzyma się kilka metrów od piłki, a przy kartce podchodzi do winnego.
    const kara = k.os?.akcje.find((a) => a.typ === 'kartka' && k.t >= a.t - 1 && k.t <= a.t + 1.6);
    const spalony = k.os?.akcje.find((a) => a.typ === 'spalony' && k.t >= a.t && k.t <= a.t + 2.2);
    const [cx, cz] = kara ? [k.ludzie[kara.kto * 2]! + 1.8, k.ludzie[kara.kto * 2 + 1]! + 0.6] : k.os?.zza ? [k.os.zza.x + k.os.zza.ka * 3, 13] : [bx * 0.86 - 3, bz * 0.7 + (bz > 0 ? -8 : 8)];
    const d = Math.hypot(cx - this.sedzia.x, cz - this.sedzia.z);
    const v = this.skok ? d : Math.min(d, 9 * dt);
    if (d > 0.4) { this.sedzia.x += ((cx - this.sedzia.x) / d) * v; this.sedzia.z += ((cz - this.sedzia.z) / d) * v; }
    if (k.os) this.ludzie(k, k.os, dt, bx, bz);
    P.ustaw(LUDZI, Number.isNaN(this.ciala.x[LUDZI]!) ? this.sedzia.x : this.ciala.x[LUDZI]!, Number.isNaN(this.ciala.x[LUDZI]!) ? this.sedzia.z : this.ciala.z[LUDZI]!, dt, kara && k.t >= kara.t ? { t: kara.t, typ: 'radosc', kto: LUDZI } : spalony ? { t: spalony.t, typ: 'spalony', kto: LUDZI, strona: 1 } : undefined, k.t, bx, bz);
    this.ruchLiniowych(k, dt, spalony, bx, bz);
    P.koniecKlatki();
    const pilka = this.pilka!;
    pilka.rotation.x += (bz - pilka.position.z) * 2;
    pilka.rotation.z -= (bx - pilka.position.x) * 2;
    pilka.position.set(bx, Math.max(0.34, by + 0.14), bz);
    const wSiatce = Math.abs(bx) > BOISKO.dlugosc / 2 + 0.7 && Math.abs(bz) < BOISKO.bramka / 2 && by < BOISKO.wysokoscBramki;
    if (wSiatce && !this.wBramce) this.siatki.traf(bx, by, bz);
    this.wBramce = wSiatce;
    const widac = !!kara && k.t >= kara.t && !Number.isNaN(cx);
    this.kartka!.visible = widac;
    if (widac) {
      this.kartka!.position.set(this.sedzia.x, 4.1, this.sedzia.z);
      (this.kartka!.material as MeshBasicMaterial).color.set(kara!.strona ? '#d32020' : '#f7d02c');
    }
  }

  /** Liniowi biegną na wysokości przedostatniego obrońcy, a przy spalonym stają i podnoszą chorągiewkę. */
  private ruchLiniowych(k: KlatkaWidoku, dt: number, spalony: AkcjaOsi | undefined, bx: number, bz: number): void {
    const P = this.postacie!;
    const xs = [0, 1].map((d) => Array.from({ length: NA_DRUZYNE }, (_, i) => k.ludzie[(d * NA_DRUZYNE + i) * 2]!).filter((x) => !Number.isNaN(x)).sort((a, b) => a - b));
    // Prawej bramki broni drużyna, której najbardziej cofnięty w lewo zawodnik stoi bliżej prawej.
    const prawa = (xs[0]![0] ?? 0) > (xs[1]![0] ?? 0) ? 0 : 1;
    this.liniowi.forEach((l, i) => {
      const s = i ? -1 : 1;
      const linia = i ? xs[1 - prawa]![1] : xs[prawa]!.at(-2);
      const moj = spalony?.ku && spalony.ku[0] * s > 0 ? spalony : undefined;
      const cel = moj ? moj.ku![0] : s * Math.min(BOISKO.dlugosc / 2, Math.max(0, bx * s, (linia ?? 0) * s));
      const d = cel - l.x;
      l.x += this.skok ? d : Math.sign(d) * Math.min(Math.abs(d), WIDOK.liniowy.bieg * dt);
      const nr = LUDZI + 1 + i;
      P.ustaw(nr, l.x, l.z, dt, moj && { t: moj.t, typ: 'spalony', kto: nr, strona: 1 }, k.t, bx, bz);
      const kat = P.usta(nr)[2];
      const S = WIDOK.skalaLudzi;
      // Chorągiewka jest w prawej dłoni: opuszczona w biegu, przy spalonym nad głową.
      const [hx, hz] = [l.x - Math.cos(kat) * 0.3 * S, l.z + Math.sin(kat) * 0.3 * S];
      const [y, dl] = moj ? [2.05 * S, 0.8 * S] : [0.42 * S, 0.6 * S];
      const m = new Matrix4();
      this.choragiewki.setMatrixAt(i * 2, m.makeScale(0.07, dl, 0.07).setPosition(hx, y + (moj ? dl * 0.4 : 0), hz));
      this.choragiewki.setMatrixAt(i * 2 + 1, m.makeScale(0.75, 0.55, 0.07).setPosition(hx + 0.38 * s, moj ? y + dl * 0.7 : y - dl * 0.25, hz));
    });
    this.choragiewki.instanceMatrix.needsUpdate = true;
  }

  /** Zderzenia i upadki: ciała gonią oś czasu, a sfaulowany przechodzi w ragdoll. */
  private ludzie(k: KlatkaWidoku, os: OsFazy, dt: number, bx: number, bz: number): void {
    const P = this.postacie!;
    const C = this.ciala;
    const z = this.zegar;
    const poprzedni = z.os === os ? z.t : 0;
    const krok = z.os === os ? Math.max(0, k.t - z.t) : k.t > 0 ? z.dt : 0;
    this.zegar = { os, t: k.t, dt: krok };
    this.cele.set(k.ludzie);
    this.cele[LUDZI * 2] = this.sedzia.x;
    this.cele[LUDZI * 2 + 1] = this.sedzia.z;
    let przy = -1;
    let naj = 2.2;
    C.podatnosc.fill(CIALA.podatnosc.zwykly);
    for (const b of this.bramkarze) C.podatnosc[b] = CIALA.podatnosc.bramkarz;
    for (let i = 0; i < LUDZI; i++) {
      const d = Math.hypot(this.cele[i * 2]! - bx, this.cele[i * 2 + 1]! - bz);
      if (d < naj) { naj = d; przy = i; }
      C.lezy[i] = P.lezy(i) ? 1 : 0;
    }
    // Wchodzący wślizgiem musi trafić w rywala, a nie odbić się od kogoś po drodze.
    for (const a of os.akcje) if (a.typ === 'wslizg' && k.t > a.t - 1 && k.t < a.t + 0.5) C.podatnosc[a.kto] = CIALA.podatnosc.wslizg;
    if (przy >= 0) C.podatnosc[przy] = CIALA.podatnosc.przyPilce;
    C.ruch(this.cele, krok);
    for (const a of os.akcje) {
      if (krok > 0 && !k.powtorka && a.t <= k.t && a.t >= poprzedni && (a.typ === 'wslizg' || a.typ === 'upadek' || (a.typ === 'radosc' && a.strona === 2))) this.slady.dodaj(C.x[a.kto]!, C.z[a.kto]!, Math.atan2(C.vx[a.kto]!, C.vz[a.kto]!), a.typ === 'upadek' ? 1.1 : 2.6);
      if (a.typ !== 'upadek' || a.t > k.t || a.t < poprzedni || krok === 0) continue;
      const i = a.kto;
      // Pchnięcie idzie od tego, kto wszedł wślizgiem.
      const w = os.akcje.find((q) => q.typ === 'wslizg' && Math.abs(q.t - a.t) < 0.5)?.kto ?? -1;
      let [dx, dz] = w >= 0 ? [C.x[i]! - C.x[w]!, C.z[i]! - C.z[w]!] : [1, 0];
      const d = Math.hypot(dx, dz);
      [dx, dz] = d > 0.01 ? [dx / d, dz / d] : [1, 0];
      const los = Math.abs(Math.sin((a.t + 1) * 91.7 + i * 12.9));
      P.przewroc(i, C.vx[i]!, C.vz[i]!, dx, dz, los);
    }
    for (let i = 0; i < LUDZI; i++) {
      if (P.upada(i)) {
        const przeszkody = [];
        for (let j = 0; j <= LUDZI; j++) if (j !== i && Math.hypot(C.x[j]! - C.x[i]!, C.z[j]! - C.z[i]!) < 4) przeszkody.push({ x: C.x[j]!, z: C.z[j]!, r: CIALA.odstep / 2 });
        // Piłka też odpycha leżącego, żeby nie wchodziła w ciało.
        przeszkody.push({ x: bx, z: bz, r: 0.6 });
        const m = P.fizyka(i, krok, przeszkody);
        if (m) C.przenies(i, m[0], m[1]);
      }
      const akcja = trwajacaAkcja(os, k.t, i);
      P.ustaw(i, C.x[i]!, C.z[i]!, dt, akcja, k.t, bx, bz, C.chwianie[i]!, C.pchX[i]!, C.pchZ[i]!);
    }
  }

  private ustawKamere(dt: number, k: KlatkaWidoku | null): void {
    const K = WIDOK.kamera;
    const [bx, by, bz] = this.ostatniePilka;
    let kat: number = K.tv.kat;
    const zza = k?.os?.zza && k.t < k.os.zza.do && !k.powtorka && this.kamera === 'tv' ? k.os.zza : null;
    const kadr = k?.os?.kadr && k.t < k.os.kadr.do && !k.powtorka && this.kamera !== 'obrot' ? k.os.kadr : null;
    if ((zza !== null || kadr !== null) !== this.byloZza) { this.byloZza = !this.byloZza; this.skok = true; }
    // Po golu operator szuka strzelca.
    const cieszy = this.kamera === 'tv' && !k?.powtorka ? k?.os?.akcje.find((a) => a.typ === 'radosc' && a.strona !== undefined && k.t > a.t + 0.5 && !Number.isNaN(this.ciala.x[a.kto]!)) : undefined;
    if (!k || this.kamera === 'obrot') {
      if (this.obrot.sam) this.obrot.kat += dt * 0.07;
      const { kat: a, wys, odl } = this.obrot;
      this.polozenie.set(Math.sin(a) * Math.cos(wys) * odl, Math.sin(wys) * odl, Math.cos(a) * Math.cos(wys) * odl);
      this.patrz.set(0, 0, -6);
      kat = 40;
    } else if (k.os?.wejscie) {
      // Wolny przejazd wzdłuż szpaleru.
      this.polozenie.set(-15 + k.t * 3.2, 5.2, 15);
      this.patrz.set(-5 + k.t * 1.2, 2, -9);
      kat = 42;
    } else if (k.powtorka && (k.ujecie ?? 0) % WIDOK.ujec === 2) {
      const strona = Math.sign(bx) || 1;
      this.polozenie.set(strona * (BOISKO.dlugosc / 2 + 8), 6.5, bz * 0.3 + 2);
      this.patrz.set(strona * Math.min(BOISKO.dlugosc / 2 - 6, Math.abs(bx) - 4), 0.8, bz * 0.7);
      kat = 48;
    } else if (k.powtorka && (k.ujecie ?? 0) % WIDOK.ujec === 0) {
      const strona = Math.sign(bx) || 1;
      this.polozenie.set(strona * (BOISKO.dlugosc / 2 - 13), 27, 15);
      this.patrz.set(strona * (BOISKO.dlugosc / 2 - 9), 0, bz * 0.3);
      kat = 42;
    } else if (k.powtorka) {
      // Powtórka z bliska: zza pola karnego, wzdłuż toru strzału.
      const strona = Math.sign(bx) || 1;
      // Kamera cofa się za piłkę, więc w kadrze są i strzelec, i bramka.
      const xb = Math.min(BOISKO.dlugosc / 2, Math.abs(bx));
      this.polozenie.set(strona * Math.min(BOISKO.dlugosc / 2 - 24, xb - 9), K.powtorka.y, Math.max(bz * 0.6, 0) + K.powtorka.odleglosc);
      this.patrz.set(strona * (xb * 0.6 + (BOISKO.dlugosc / 2) * 0.4), 1.2 + by * 0.3, bz * 0.6);
      kat = K.powtorka.kat;
    } else if (kadr) {
      const u = K.akcja[kadr.strona];
      const [dx, dz] = [kadr.px - kadr.x, kadr.pz - kadr.z];
      const d = Math.hypot(dx, dz) || 1;
      if (kadr.strona === 'atak') this.polozenie.set(kadr.x - (dx / d) * u.za, u.y, kadr.z - (dz / d) * u.za);
      else this.polozenie.set((BOISKO.dlugosc / 2 + u.za) * kadr.ka, u.y, kadr.z * 0.35);
      this.patrz.set(kadr.px, 0.8 - u.wDol, kadr.pz);
      kat = u.kat;
    } else if (zza) {
      // Karny z oczu strzelca: kamera stoi za piłką i patrzy w bramkę.
      const bramka = (BOISKO.dlugosc / 2) * zza.ka;
      const [dx, dz] = [bramka - zza.x, -zza.z];
      const d = Math.hypot(dx, dz) || 1;
      const u = k!.os!.czeka ? K.wybor : K.karny;
      this.polozenie.set(zza.x - (dx / d) * u.zaPilka + (dz / d) * K.karny.obok, u.y, zza.z - (dz / d) * u.zaPilka - (dx / d) * K.karny.obok);
      this.patrz.set(bramka, k!.os!.czeka ? 1.4 - K.wybor.wDol : 1.4, 0);
      kat = u.kat;
    } else if (this.kamera === 'taktyka') {
      this.polozenie.set(0, K.taktyka.y, K.taktyka.z);
      this.patrz.set(0, 0, 0);
      kat = K.taktyka.kat;
    } else if (cieszy) {
      const [x, z] = [this.ciala.x[cieszy.kto]!, this.ciala.z[cieszy.kto]!];
      this.polozenie.set(x * 0.82, K.zblizenie.y, z + K.zblizenie.z);
      this.patrz.set(x, 1.8, z);
      kat = K.zblizenie.kat;
    } else {
      const x = Math.max(-34, Math.min(34, bx * K.tv.sledzenie));
      this.polozenie.set(x * 0.8, K.tv.y, K.tv.z);
      // Przy bliższej linii kamera pochyla się w dół, bo inaczej wyrzut z autu wypada pod kadrem.
      this.patrz.set(x * 1.12, 0, bz * 0.22 - 3 + Math.max(0, bz - K.tv.blisko) * 0.9);
    }
    const t = this.skok ? 1 : 1 - Math.exp(-dt * (k?.powtorka ? 5 : 2.4));
    this.kam.position.lerp(this.polozenie, k ? t : 1);
    this.cel.lerp(this.patrz, k ? t : 1);
    this.skok = false;
    // Wąskie okno potrzebuje szerszego kąta, żeby nie ucinać bramek.
    const blisko = kadr?.strona === 'obrona' ? K.akcja.obrona.odcina : this.blisko;
    if (this.kam.near !== blisko) { this.kam.near = blisko; this.kam.updateProjectionMatrix(); }
    const f = Math.min(75, kat * Math.max(1, 1.5 / this.kam.aspect));
    if (Math.abs(this.kam.fov - f) > 0.01) { this.kam.fov = t === 1 || !k ? f : this.kam.fov + (f - this.kam.fov) * t; this.kam.updateProjectionMatrix(); }
    this.kam.lookAt(this.cel);
  }

  /** Punkt świata na płótnie, w pikselach CSS. Null, gdy jest za kamerą. */
  naEkran(x: number, y: number, z: number): [number, number] | null {
    const c = this.renderer.domElement;
    const p = this.pomocniczy.set(x, y, z).project(this.kam);
    return p.z > 1 ? null : [((p.x + 1) / 2) * c.clientWidth, ((1 - p.y) / 2) * c.clientHeight];
  }
  /** Miejsce murawy pod punktem płótna. Null nad horyzontem. */
  naBoisko(px: number, py: number): [number, number] | null {
    const c = this.renderer.domElement;
    const p = this.pomocniczy.set((px / c.clientWidth) * 2 - 1, 1 - (py / c.clientHeight) * 2, 0.5).unproject(this.kam).sub(this.kam.position);
    if (p.y >= -1e-4) return null;
    const t = -this.kam.position.y / p.y;
    return [this.kam.position.x + p.x * t, this.kam.position.z + p.z * t];
  }

  staty(): { wywolania: number; trojkaty: number; geometrie: number; tekstury: number } {
    const { render, memory } = this.renderer.info;
    return { wywolania: render.calls, trojkaty: render.triangles, geometrie: memory.geometries, tekstury: memory.textures };
  }

  /** Zwalnia całą pamięć karty. Bez tego każdy mecz zostawiałby po sobie bufory. */
  zwolnij(): void {
    this.scena.traverse((x: Object3D) => {
      const m = x as Mesh;
      m.geometry?.dispose();
      for (const mat of m.material ? ([] as Material[]).concat(m.material) : []) {
        (mat as Material & { map?: Texture | null }).map?.dispose();
        mat.dispose();
      }
      if (x instanceof InstancedMesh) x.dispose();
    });
    this.slonce.dispose();
    this.scena.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

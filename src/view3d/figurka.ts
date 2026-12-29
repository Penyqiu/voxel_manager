import { AmbientLight, CylinderGeometry, DirectionalLight, HemisphereLight, IcosahedronGeometry, Mesh, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { Postacie, type Wyglad } from './postacie.ts';

export interface OpcjeFigurki { wyglad: Wyglad; ruch: boolean; morale: number }

/** Jeden zawodnik na podstawce, do karty zawodnika. Zadowolony co jakiś czas podnosi ręce. */
export class FigurkaScena {
  private readonly renderer: WebGLRenderer;
  private readonly scena = new Scene();
  private readonly kam = new PerspectiveCamera(26, 1, 0.5, 40);
  private readonly postac: Postacie;
  private readonly pilka: Mesh;
  private readonly o: OpcjeFigurki;
  private t = 0;

  constructor(canvas: HTMLCanvasElement, o: OpcjeFigurki) {
    this.o = o;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    const slonce = new DirectionalLight('#fff1d6', 2.6);
    slonce.position.set(-4, 7, 6);
    slonce.castShadow = true;
    slonce.shadow.mapSize.set(512, 512);
    Object.assign(slonce.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 20 });
    slonce.shadow.normalBias = 0.03;
    const podstawka = new Mesh(new CylinderGeometry(1.5, 1.65, 0.22, 28), new MeshLambertMaterial({ color: '#4d8a3b' }));
    podstawka.position.y = -0.11;
    podstawka.receiveShadow = true;
    this.pilka = new Mesh(new IcosahedronGeometry(0.24, 1), new MeshLambertMaterial({ color: '#ffffff', emissive: '#444444' }));
    this.pilka.position.set(0.75, 0.24, 0.5);
    this.pilka.castShadow = true;
    this.postac = new Postacie([o.wyglad], true);
    this.scena.add(new HemisphereLight('#cfe3ff', '#6a5a80', 1.5), new AmbientLight('#ffffff', 0.35), slonce, podstawka, this.pilka, this.postac.siatka);
    this.kam.position.set(0, 2.1, 9.6);
    this.kam.lookAt(0, 1.5, 0);
  }

  rozmiar(szer: number, wys: number): void {
    if (szer < 2 || wys < 2) return;
    this.renderer.setSize(szer, wys, false);
    this.kam.aspect = szer / wys;
    this.kam.updateProjectionMatrix();
  }

  rysuj(dt: number): void {
    if (this.o.ruch) this.t += dt;
    const kat = 0.35 + Math.sin(this.t * 0.55) * 0.65;
    const w = this.t % 9;
    const cieszy = this.o.ruch && this.o.morale >= 60 && w > 5 && w < 8.6;
    this.postac.ustaw(0, 0, 0, dt, cieszy ? { t: 5, typ: 'radosc', kto: 0 } : undefined, w, Math.sin(kat) * 5, Math.cos(kat) * 5);
    this.postac.koniecKlatki();
    this.renderer.render(this.scena, this.kam);
  }

  staty(): { wywolania: number; trojkaty: number } { return { wywolania: this.renderer.info.render.calls, trojkaty: this.renderer.info.render.triangles }; }

  zwolnij(): void {
    this.postac.zwolnij();
    this.scena.traverse((x) => { const m = x as Mesh; m.geometry?.dispose(); (m.material as MeshLambertMaterial | undefined)?.dispose(); });
    this.scena.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

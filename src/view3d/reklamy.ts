import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace } from 'three';
import type { Epoka } from '../config/epoka.ts';
import { BOISKO } from '../config/transmisja.ts';

const [PX, PY, DL, WYS] = [1024, 128, 9.6, 1.2];
/** Tło i litery kolejnych tablic w każdej epoce: malowana dykta, folia, plandeka i ekrany. */
const BARWY: readonly (readonly (readonly [string, string])[])[] = [
  [['#e9dfc2', '#8c1d18'], ['#dfe6d2', '#1d4a2a'], ['#d9e0e6', '#1a3a6b']], [['#f2c230', '#1b1b1b'], ['#c62828', '#ffffff'], ['#1e5aa8', '#ffffff']],
  [['#ffffff', '#e0452f'], ['#1f6b3a', '#ffffff'], ['#ff8f1f', '#1b1b1b']], [['#0d1030', '#4de1ff'], ['#1a0b2e', '#ff5fc4'], ['#06251c', '#6dffa8']],
];

/** Tablice przy boisku, najwięcej za bramkami. Jedna siatka i jedna tekstura, a na dużych stadionach ostatniej epoki świecą. */
export function reklamy(teksty: readonly string[], epoka: Epoka, stadion: number): Mesh {
  const c = document.createElement('canvas');
  c.width = PX;
  c.height = PY * teksty.length;
  const g = c.getContext('2d')!;
  teksty.forEach((t, i) => {
    const [tlo, litery] = BARWY[epoka]![i % 3]!;
    g.fillStyle = tlo;
    g.fillRect(0, i * PY, PX, PY);
    g.fillStyle = litery;
    if (epoka < 2) { g.fillRect(0, i * PY + 5, PX, 5); g.fillRect(0, (i + 1) * PY - 10, PX, 5); }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let rozmiar = 84;
    do g.font = `900 ${rozmiar}px ${epoka === 0 ? '"Courier New", monospace' : '"Arial Black", Impact, sans-serif'}`; while (g.measureText(t).width > PX - 60 && (rozmiar -= 4) > 30);
    g.fillText(t, PX / 2, (i + 0.53) * PY);
  });
  const [L, B] = [BOISKO.dlugosc / 2 + 3.05, BOISKO.szerokosc / 2 + 3.05];
  // Środek tablicy i kierunek jej tekstu, patrząc z boiska.
  const miejsca: [number, number, number, number][] = [];
  // Na gołym boisku wiszą na płocie tylko cztery tablice od znajomych.
  for (const k of [-1, 1]) for (const z of stadion ? [-15.5, -5.2, 5.2, 15.5] : [-11.5 * k]) miejsca.push([k * L, z, 0, k]);
  for (const x of stadion ? [-46, 46] : [-34, 27]) miejsca.push([x, -B, 1, 0]);
  const [w, uv, ind]: [number[], number[], number[]] = [[], [], []];
  miejsca.forEach(([x, z, dx, dz], i) => {
    const n = w.length / 3;
    const [bx, bz] = [(dx * DL) / 2, (dz * DL) / 2];
    const nr = i % teksty.length;
    w.push(x - bx, 0.08, z - bz, x + bx, 0.08, z + bz, x + bx, 0.08 + WYS, z + bz, x - bx, 0.08 + WYS, z - bz);
    const [d, u] = [1 - (nr + 1) / teksty.length, 1 - nr / teksty.length];
    uv.push(0, d, 1, d, 1, u, 0, u);
    ind.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2);
  });
  const geo = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(w), 3)).setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(ind);
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(w.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new Mesh(geo, epoka === 3 && stadion >= 5 ? new MeshBasicMaterial({ map }) : new MeshLambertMaterial({ map }));
}

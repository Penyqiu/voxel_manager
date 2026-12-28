import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshLambertMaterial, SRGBColorSpace } from 'three';
import { BOISKO } from '../config/transmisja.ts';
import type { Barwy } from '../sim/model/typy.ts';
import type { Bryly } from './bryly.ts';

const [DL, WYS] = [20, 2.3];
const [PX, PY] = [1536, 176];
const PLOTNA = ['#f1ead8', '#e9e4dc', '#f4efe0'];

/** Malowane prześcieradła na płocie naprzeciw kamery. Wszystkie razem to jedna siatka z jedną teksturą. */
export function transparenty(b: Bryly, hasla: readonly string[], barwy: Barwy): Mesh {
  const c = document.createElement('canvas');
  c.width = PX;
  c.height = PY * hasla.length;
  const g = c.getContext('2d')!;
  const [wierzcholki, uv, indeksy]: [number[], number[], number[]] = [[], [], []];
  const z = -BOISKO.szerokosc / 2 - 3.1;
  hasla.forEach((t, i) => {
    g.fillStyle = PLOTNA[i % PLOTNA.length]!;
    g.fillRect(0, i * PY, PX, PY);
    g.fillStyle = barwy.koszulka;
    g.fillRect(0, i * PY, PX, 9);
    g.fillRect(0, (i + 1) * PY - 9, PX, 9);
    g.fillStyle = i % 2 ? '#8c1d18' : '#1d2a33';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let rozmiar = 124;
    do g.font = `900 ${rozmiar}px "Arial Black", Impact, sans-serif`; while (g.measureText(t).width > PX - 70 && (rozmiar -= 6) > 40);
    g.fillText(t, PX / 2, (i + 0.52) * PY);
    const x = (i - (hasla.length - 1) / 2) * (DL + 6);
    const n = wierzcholki.length / 3;
    // Płótno lekko się pochyla, żeby kamera z góry widziała litery.
    wierzcholki.push(x - DL / 2, 0.25, z + 0.55, x + DL / 2, 0.25, z + 0.55, x + DL / 2, 0.25 + WYS, z, x - DL / 2, 0.25 + WYS, z);
    const [d, u] = [1 - (i + 1) / hasla.length, 1 - i / hasla.length];
    uv.push(0, d, 1, d, 1, u, 0, u);
    indeksy.push(n, n + 1, n + 2, n, n + 2, n + 3);
    for (const k of [-1, 0, 1]) b.dodaj(x + (k * DL) / 2, 0, z - 0.12, 0.16, WYS + 0.5, 0.16, '#7d5b38');
  });
  const geo = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(wierzcholki), 3)).setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(indeksy);
  geo.computeVertexNormals();
  const mapa = new CanvasTexture(c);
  mapa.colorSpace = SRGBColorSpace;
  mapa.anisotropy = 8;
  return new Mesh(geo, new MeshLambertMaterial({ map: mapa }));
}

import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { BOISKO } from '../config/transmisja.ts';
import type { Bryly } from './bryly.ts';

/** Stanowisko powtórek przy dalszej linii bocznej. */
export const MONITOR = { x: 12, z: -BOISKO.szerokosc / 2 - 2.1, wys: 2.35 } as const;

/** Stojak trafia do brył stadionu, a ekran ma własną siatkę, bo świeci. */
export function monitor(b: Bryly): Mesh {
  const { x, z, wys } = MONITOR;
  b.dodaj(x, 0, z - 0.2, 1.5, 0.15, 0.9, '#2a2d33').dodaj(x, 0.1, z - 0.2, 0.28, 1.6, 0.28, '#3a3f47').dodaj(x, wys - 0.95, z - 0.2, 3, 1.9, 0.36, '#15171b');
  const c = document.createElement('canvas');
  [c.width, c.height] = [320, 192];
  const g = c.getContext('2d')!;
  const prost = (barwa: string, ...p: [number, number, number, number]): void => { g.fillStyle = barwa; g.fillRect(...p); };
  for (let i = 0; i < 8; i++) prost(i % 2 ? '#4f9a46' : '#5aa850', i * 40, 0, 40, 192);
  for (const p of [[250, 30, 4, 132], [250, 30, 70, 4], [250, 158, 70, 4]] as [number, number, number, number][]) prost('#ffffff', ...p);
  // Zatrzymany kadr: obrońca, napastnik i linia spalonego.
  for (const [px, py, barwa] of [[196, 48, '#c62828'], [150, 118, '#c62828'], [214, 92, '#1e5aa8']] as const) { prost('#f0c8a0', px + 4, py - 12, 12, 12); prost(barwa, px, py, 20, 24); prost('#20242c', px + 2, py + 24, 16, 14); }
  prost('#ffe14d', 216, 0, 3, 192);
  prost('#d32020', 10, 10, 84, 26);
  g.fillStyle = '#ffffff';
  g.font = '900 18px Arial, sans-serif';
  g.fillText('WIDEO', 20, 30);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  const m = new Mesh(new PlaneGeometry(2.7, 1.6), new MeshBasicMaterial({ map }));
  m.position.set(x, wys, z);
  return m;
}

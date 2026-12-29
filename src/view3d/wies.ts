import { Color } from 'three';
import { MIEJSCA_WSI, type Barwy, type MiejsceWsi, type Wies } from '../sim/model/typy.ts';
import type { Bryly } from './bryly.ts';

/** Piłkarz z muralu, rząd po rzędzie: w = włosy, s = skóra, k = koszulka, d = dodatek, n = spodenki, b = but, p = piłka. */
const MURAL = [
  '.....ww.......',
  '.....ss.......',
  '..kkkkkkkk....',
  '.s.kkddkk.s...',
  's..kkddkk..s..',
  '...kkkkkk.....',
  '...nnnnnn.....',
  '...nn..nnn....',
  '...ss....ss...',
  '...dd.....dd..',
  '...bb......bbp',
];

/** Miejsca, które przybywają wokół boiska. Wszystko trafia do jednej siatki wsi, więc nie kosztuje osobnych wywołań rysowania. */
export function miejsca3d(b: Bryly, w: Wies, barwy: Barwy): void {
  const K = new Color();
  MIEJSCA_WSI.slice(0, w.stopien).forEach((m, i) => {
    // To, co niszczeje, blaknie i szarzeje.
    const niszczeje = w.gasnie && i === w.stopien - 1;
    const kolor = (k: string): string => (niszczeje ? `#${K.set(k).lerp(new Color('#8d8a83'), 0.62).getHexString()}` : k);
    const kloc = (x: number, y: number, z: number, sx: number, sy: number, sz: number, k: string, ry = 0, rx = 0, rz = 0) => { b.dodaj(x, y, z, sx, sy, sz, kolor(k), ry, rx, rz); };
    RYSUJ[m](kloc, niszczeje, barwy);
  });
}

type Kloc = (x: number, y: number, z: number, sx: number, sy: number, sz: number, k: string, ry?: number, rx?: number, rz?: number) => void;

const RYSUJ: Record<MiejsceWsi, (kloc: Kloc, niszczeje: boolean, barwy: Barwy) => void> = {
  przystanek(kloc, niszczeje) {
    const [x, z] = [-14, -80.5];
    kloc(x, 0, z, 8, 0.15, 3, '#b9bdb6');
    kloc(x, 0, z - 1.3, 7, 2.9, 0.2, '#3f7fae');
    for (const k of [-3.4, 3.4]) kloc(x + k, 0, z, 0.2, 2.9, 2.6, '#7fb0cf');
    kloc(x, 2.9, z, 7.8, 0.25, 3.3, '#e2b33a');
    kloc(x, 0.5, z - 0.8, 5, 0.2, 0.7, '#9a7146');
    kloc(x + 5, 0, z + 0.6, 0.18, 3.4, 0.18, '#5b6670');
    kloc(x + 5, 2.8, z + 0.6, 1.3, 1.3, 0.15, '#f2c230');
    if (niszczeje) return;
    // Czerwony pekaes na przystanku.
    kloc(x - 2, 0.7, -85.2, 11, 2.7, 2.7, '#c8402f');
    kloc(x - 2, 2, -83.8, 9.8, 1, 0.1, '#cfe3ec');
    kloc(x - 2, 3.4, -85.2, 10.6, 0.25, 2.5, '#f0e9d6');
    for (const d of [-3.8, 3.4]) kloc(x - 2 + d, 0, -84, 1.2, 1.2, 0.4, '#1b1b1b');
  },
  sklep(kloc, niszczeje) {
    const [x, z] = [5, -72];
    kloc(x, 0, z, 12, 4, 7, '#efe2c4');
    kloc(x, 4, z, 12.8, 0.5, 7.8, '#7a3324');
    kloc(x, 3, z + 3.7, 11.4, 1, 0.3, '#d23c2f');
    kloc(x, 3.25, z + 3.88, 7, 0.45, 0.08, '#fff3d6');
    kloc(x - 3.4, 0.9, z + 3.55, 3.4, 1.8, 0.15, '#a9d4e6');
    kloc(x + 3.6, 0.9, z + 3.55, 2.8, 1.8, 0.15, '#a9d4e6');
    kloc(x + 0.4, 0, z + 3.55, 1.7, 2.6, 0.15, '#4a6b52');
    // Pasiasta markiza i skrzynki z oranżadą.
    for (let i = 0; i < 6; i++) kloc(x - 5 + i * 0.66, 2.7, z + 4.4, 0.66, 0.12, 1.5, i % 2 ? '#ffffff' : '#d23c2f', 0, 0.25);
    if (niszczeje) for (const d of [-3.4, 3.6]) { kloc(x + d, 1.2, z + 3.7, 3.7, 0.4, 0.12, '#8a6a42', 0, 0, 0.2); kloc(x + d, 1.9, z + 3.7, 3.7, 0.4, 0.12, '#8a6a42', 0, 0, -0.15); } else {
      for (let i = 0; i < 5; i++) kloc(x + 2 + (i % 3) * 1.1, Math.floor(i / 3) * 0.6, z + 4.5, 1, 0.55, 0.8, i % 2 ? '#e0912f' : '#3d7a4a');
      kloc(x - 1.6, 0, z + 5, 1.1, 1, 0.1, '#2c3a30', 0, -0.25);
    }
  },
  plac(kloc) {
    const [x, z] = [-14, -68];
    kloc(x, 0, z, 17, 0.08, 8, '#dcc48c');
    // Huśtawki.
    for (const d of [-7, -2.4]) for (const k of [-1, 1]) kloc(x + d, 0, z + k * 0.9, 0.22, 3.6, 0.22, '#c62828', 0, -k * 0.24);
    kloc(x - 4.7, 3.45, z, 5, 0.2, 0.2, '#c62828');
    for (const [d, a] of [[-5.8, 0.35], [-3.6, -0.2]] as const) { kloc(x + d, 0.9, z + a * 3, 0.9, 0.12, 0.45, '#f2c230'); for (const k of [-0.4, 0.4]) kloc(x + d + k, 1, z + a * 1.5, 0.06, 2.6, 0.06, '#5b6670', 0, -a); }
    // Zjeżdżalnia z wieżyczką.
    kloc(x + 2, 0, z, 1.8, 2.2, 1.8, '#3f6fa3');
    kloc(x + 2, 4, z, 2.3, 0.3, 2.3, '#c62828');
    for (const a of [-0.8, 0.8]) for (const c of [-0.8, 0.8]) kloc(x + 2 + a, 2.2, z + c, 0.15, 1.8, 0.15, '#f2c230');
    kloc(x + 4.7, 0.9, z, 4.4, 0.18, 1.2, '#f2c230', 0, 0, -0.5);
    // Piaskownica z wiaderkiem i bujak.
    kloc(x + 6.6, 0, z + 2.4, 3.2, 0.35, 2.6, '#9a7146');
    kloc(x + 6.6, 0.3, z + 2.4, 2.7, 0.1, 2.1, '#efd9a0');
    kloc(x + 6, 0.4, z + 2.2, 0.4, 0.4, 0.4, '#c62828');
    kloc(x - 1, 0.6, z + 2.7, 4, 0.18, 0.6, '#3d7a4a', 0, 0, 0.16);
  },
  // Samą nawierzchnię rysuje okolica. Tu dochodzą latarnie, znak i pobocze.
  droga(kloc, niszczeje) {
    for (let i = -5; i <= 5; i++) {
      if (i === -1) continue;
      kloc(i * 17, 0, -81.4, 0.22, 6.5, 0.22, '#5b6670');
      kloc(i * 17, 6.4, -82.4, 0.22, 0.2, 2.2, '#5b6670');
      kloc(i * 17, 6.2, -83.4, 0.5, 0.22, 0.9, niszczeje ? '#55524c' : '#fff3c4');
    }
    kloc(-34, 0, -81.6, 0.16, 2.6, 0.16, '#d8d8d0');
    kloc(-34, 2.2, -81.5, 1.2, 1.2, 0.12, '#1e5aa8');
  },
  mural(kloc, _, barwy) {
    const [x, z] = [-33, -73];
    kloc(x, 0, z, 17, 9.4, 8, '#8c5a3c');
    for (let i = 0; i < 5; i++) kloc(x, 9.4 + i * 0.75, z, 18, 0.75, 9 * (1 - i / 5), '#5f3a28');
    kloc(x, 0.5, z + 4.05, 15.4, 8.4, 0.12, '#f3ecd8');
    const farby: Record<string, string> = { w: '#4a2f1c', s: '#e3b48a', k: barwy.koszulka, d: barwy.dodatek, n: barwy.spodenki, b: '#1b1b1b', p: '#d23c2f' };
    MURAL.forEach((rzad, i) => [...rzad].forEach((c, j) => { if (farby[c]) kloc(x - 5.2 + j * 0.76, 7.9 - i * 0.7, z + 4.15, 0.74, 0.7, 0.1, farby[c]); }));
    kloc(x, 8.2, z + 4.18, 15.4, 0.7, 0.1, barwy.koszulka);
    kloc(x, 0.5, z + 4.18, 15.4, 0.45, 0.1, barwy.koszulka);
  },
};

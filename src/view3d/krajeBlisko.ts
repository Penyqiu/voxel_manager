import type { Kraj } from '../sim/model/typy.ts';
import { BOISKO } from '../config/transmisja.ts';
import type { Bryly, Stawia } from './bryly.ts';
import { owca } from './kraje.ts';

/** Kto siedzi na trybunie: ubrania, nakrycia głowy i szerokość ronda. */
export const PUBLICZNOSC: Record<Kraj, { ubrania: readonly string[]; czapki: readonly string[]; rondo: number; czesc: number }> = {
  slowacja: { ubrania: ['#f0ead8', '#7a4a2b', '#2d3a44', '#a8321f', '#5c6b3c'], czapki: ['#2b241e', '#4a3524'], rondo: 0.66, czesc: 0.6 },
  czechy: { ubrania: ['#5c6b3c', '#c9a94e', '#3d5a80', '#8a8f8c', '#a8321f'], czapki: ['#4d5a34', '#6b4a2f'], rondo: 0.5, czesc: 0.5 },
  norwegia: { ubrania: ['#b3262e', '#1f3c6e', '#e9e6dc', '#2f6b5a', '#d8882c'], czapki: ['#b3262e', '#1f3c6e', '#f2f2ee', '#d8882c'], rondo: 0.44, czesc: 0.95 },
  szkocja: { ubrania: ['#2f4a3a', '#1f3c6e', '#7a2430', '#5b5f66', '#c9a94e'], czapki: ['#1f3c6e', '#7a2430', '#2f4a3a'], rondo: 0.6, czesc: 0.75 },
  niemcy: { ubrania: ['#2f5d3a', '#8a8f8c', '#2d3a44', '#a8321f', '#d8d2c2'], czapki: ['#2f5d3a', '#5b5f66'], rondo: 0.58, czesc: 0.5 },
  turcja: { ubrania: ['#a8321f', '#2d3a44', '#e0b04a', '#2f6b7a', '#e9e2d0'], czapki: ['#3a3430', '#6b5a48'], rondo: 0.5, czesc: 0.4 },
  wlochy: { ubrania: ['#f4f1ea', '#2d5a8a', '#c8402f', '#3a7a4a', '#1f2428'], czapki: ['#1f2428', '#f4f1ea'], rondo: 0.46, czesc: 0.3 },
  hiszpania: { ubrania: ['#f2c230', '#c62828', '#f7efdc', '#d8703a', '#3d5a80'], czapki: ['#e6cf8e', '#d9bd72'], rondo: 0.86, czesc: 0.7 },
};
const PROPORCZYKI: Record<Kraj, readonly string[]> = {
  slowacja: ['#ffffff', '#1f4fa0', '#d23c2f'], czechy: ['#ffffff', '#d23c2f', '#1f4fa0'], norwegia: ['#c8202f', '#ffffff', '#1f3c6e'], szkocja: ['#1f5fb0', '#ffffff'],
  niemcy: ['#1f2428', '#d23c2f', '#f2c230'], turcja: ['#d23c2f', '#ffffff'], wlochy: ['#2f8a4a', '#ffffff', '#d23c2f'], hiszpania: ['#d23c2f', '#f2c230'],
};

const [L, B] = [BOISKO.dlugosc / 2, BOISKO.szerokosc / 2];
/** Pas przed ławkami po stronie kamery. Nie sięga do ławek rezerwowych. */
const Z = B + 5.4;
/** Scenka w narożniku ma własny środek. `naBoisko` stawia ją w obu dalszych narożnikach. */
const KAT = [0, 0] as const;
const SRODEK = [1, 3.8] as const;
/** Powiększenie scenek: z kamery transmisji drobiazgi naturalnej wielkości giną. */
const WIEKSZE = { kat: 1.65, pas: 1.4 };

function naBoisko(b: Bryly): Stawia {
  const w: Stawia = {
    dodaj(x, y, z, sx, sy, sz, kolor, ry, rx, rz) {
      const pas = z > 20;
      const k = pas ? WIEKSZE.pas : WIEKSZE.kat;
      const postaw = (cx: number, cz: number, ox: number, oz: number) => b.dodaj(cx + (x - ox) * k, y * k, cz + (z - oz) * k, sx * k, sy * k, sz * k, kolor, ry, rx, rz);
      if (pas) { const ox = x < 0 ? -37 : 36; postaw(ox, Z, ox, Z); } else for (const s of [-1, 1]) postaw(s * (L + 10), -B - 3, ...SRODEK);
      return w;
    },
  };
  return w;
}

function ktos(b: Stawia, x: number, z: number, ubranie: string, spodnie: string, czapka: string, rondo = 0.6, ry = 0): void {
  b.dodaj(x, 0, z, 0.5, 0.75, 0.34, spodnie, ry).dodaj(x, 0.75, z, 0.68, 0.75, 0.4, ubranie, ry).dodaj(x, 1.5, z, 0.4, 0.4, 0.4, '#e3b48a', ry).dodaj(x, 1.88, z, rondo, 0.07, rondo, czapka, ry).dodaj(x, 1.93, z, 0.4, 0.2, 0.4, czapka, ry);
}
function budka(b: Stawia, x: number, z: number, sciana: string, daszek: readonly [string, string], lada: string): void {
  b.dodaj(x, 0, z, 4, 1.1, 2.4, sciana).dodaj(x, 1.1, z - 0.9, 4, 1.5, 0.6, sciana).dodaj(x, 1.1, z + 1.1, 4.2, 0.12, 0.7, lada);
  for (const k of [-1, 1]) b.dodaj(x + k * 1.9, 1.1, z + 0.9, 0.14, 1.5, 0.14, '#6b4a2f');
  for (let i = 0; i < 8; i++) b.dodaj(x - 1.95 + i * 0.56, 2.6, z + 0.2, 0.56, 0.16, 3, daszek[i % 2]!);
}
function kot(b: Stawia, x: number, z: number, k: string): void {
  b.dodaj(x, 0.12, z, 0.62, 0.3, 0.26, k).dodaj(x + 0.36, 0.3, z, 0.28, 0.28, 0.26, k).dodaj(x + 0.36, 0.57, z - 0.08, 0.08, 0.1, 0.08, k).dodaj(x + 0.36, 0.57, z + 0.08, 0.08, 0.1, 0.08, k).dodaj(x - 0.36, 0.35, z, 0.08, 0.5, 0.08, k);
}
function parasol(b: Stawia, x: number, z: number, k: readonly [string, string]): void {
  b.dodaj(x, 0, z, 0.1, 2.5, 0.1, '#e9e2cc').dodaj(x, 2.35, z, 2.8, 0.16, 2.8, k[0]).dodaj(x, 2.5, z, 1.9, 0.16, 1.9, k[1]).dodaj(x, 2.65, z, 0.9, 0.16, 0.9, k[0]).dodaj(x, 0.7, z, 1.1, 0.08, 1.1, '#f4f1ea');
}

const OZDOBY: Record<Kraj, (b: Stawia, r: () => number) => void> = {
  slowacja(b, r) {
    const [x, z] = KAT;
    for (let i = 0; i < 5; i++) owca(b, r, x - 1 + (i % 3) * 2, z + 4 - Math.floor(i / 3) * 2.2 + r());
    ktos(b, x + 2.6, z + 5.6, '#f0ead8', '#e6dfd0', '#2b241e', 0.8);
    b.dodaj(x + 3.2, 0, z + 5.7, 0.09, 2, 0.09, '#6b4a2f');
    // Kocioł z żętycą na trójnogu.
    for (const k of [-0.7, 0.7]) b.dodaj(34 + k, 0, Z, 0.1, 2.1, 0.1, '#6b4a2f', 0, 0, k * 0.4);
    b.dodaj(34, 0, Z, 1, 0.25, 0.8, '#e0712f').dodaj(34, 0.5, Z, 1.1, 0.7, 1.1, '#3a3430').dodaj(34, 1.18, Z, 0.9, 0.06, 0.9, '#f4efdc');
    for (let i = 0; i < 4; i++) b.dodaj(37 + i * 0.7, 0, Z, 0.55, 0.35, 0.55, '#e6c46a');
  },
  czechy(b, r) {
    const [x, z] = KAT;
    for (const [dx, y] of [[-1.3, 0], [0, 0], [1.3, 0], [-0.65, 1.15], [0.65, 1.15], [0, 2.3]] as const) {
      b.dodaj(x + dx, y, z + 3, 1.15, 1.12, 1, '#a06a34');
      for (const h of [0.15, 0.85]) b.dodaj(x + dx, y + h, z + 3, 1.2, 0.1, 1.05, '#3d464d');
    }
    // Kret kopie zawsze tuż za linią.
    for (let i = 0; i < 6; i++) { const [kx, kz] = [-46 + i * 3.1 + r(), Z - 0.8 + r()]; b.dodaj(kx, 0, kz, 1.1, 0.25, 1, '#5b4230').dodaj(kx, 0.25, kz, 0.6, 0.22, 0.55, '#6b4f3a'); if (i === 3) b.dodaj(kx, 0.45, kz, 0.36, 0.42, 0.32, '#2b2a2c').dodaj(kx, 0.58, kz + 0.2, 0.14, 0.12, 0.14, '#e08a8a'); }
    for (const sx of [32, 36]) { b.dodaj(sx, 0.75, Z, 2.4, 0.1, 0.9, '#a5774a').dodaj(sx, 0, Z, 0.3, 0.75, 0.5, '#6b4a2f'); for (const k of [-0.7, 0.1, 0.8]) b.dodaj(sx + k, 0.85, Z, 0.2, 0.28, 0.2, '#e6a92c').dodaj(sx + k, 1.13, Z, 0.22, 0.09, 0.22, '#fdf8ea'); }
  },
  norwegia(b) {
    const [x, z] = KAT;
    budka(b, x + 1, z + 2, '#b3262e', ['#f4f1ea', '#1f3c6e'], '#e9e2cc');
    for (let i = 0; i < 3; i++) b.dodaj(x - 0.3 + i, 1.22, z + 3.1, 0.55, 0.12, 0.5, '#d99a3a').dodaj(x - 0.3 + i, 1.34, z + 3.1, 0.25, 0.1, 0.25, '#a82038');
    // Pług śnieżny stoi gotowy cały rok.
    b.dodaj(36, 0.5, Z, 3, 1, 1.5, '#e8741c').dodaj(35.3, 1.5, Z, 1.3, 0.9, 1.4, '#8fb6c6').dodaj(35.3, 2.4, Z, 1.4, 0.12, 1.5, '#e8741c').dodaj(38.1, 0.05, Z, 0.25, 1, 2, '#c8ccd0', 0.3);
    for (const k of [34.9, 37]) b.dodaj(k, 0, Z + 0.75, 0.8, 0.8, 0.2, '#22262a').dodaj(k, 0, Z - 0.75, 0.8, 0.8, 0.2, '#22262a');
    // Łoś, który przyszedł na mecz.
    const [mx, mz] = [KAT[0] - 2.2, KAT[1] + 5];
    for (const [dx, dz] of [[-0.8, -0.3], [-0.8, 0.3], [0.8, -0.3], [0.8, 0.3]] as const) b.dodaj(mx + dx, 0, mz + dz, 0.2, 1.3, 0.2, '#8d7a66');
    b.dodaj(mx, 1.2, mz, 2.2, 1.1, 0.85, '#5b4230').dodaj(mx + 1.2, 1.9, mz, 0.55, 0.9, 0.5, '#5b4230').dodaj(mx + 1.6, 2.5, mz, 1, 0.45, 0.42, '#6b4f3a');
    for (const k of [-1, 1]) b.dodaj(mx + 1.3, 2.95, mz + k * 0.6, 0.5, 0.12, 0.9, '#d8c49a').dodaj(mx + 1.5, 3, mz + k * 0.95, 0.12, 0.4, 0.12, '#d8c49a').dodaj(mx + 1.1, 3, mz + k * 0.95, 0.12, 0.4, 0.12, '#d8c49a');
  },
  szkocja(b, r) {
    const [x, z] = KAT;
    for (let i = 0; i < 3; i++) owca(b, r, x - 1 + i * 2, z + 2 + r() * 2);
    // Dudziarze w kratę.
    for (const [px, pz] of [[x + 1, z + 6.2], [x + 3, z + 6.2], [34, Z], [36, Z]] as const) {
      ktos(b, px, pz, '#2d3a44', '#a8321f', '#1f2428', 0.5);
      b.dodaj(px, 0.45, pz, 0.72, 0.4, 0.5, '#2f5d3a').dodaj(px, 0.58, pz, 0.74, 0.08, 0.52, '#c9a94e').dodaj(px - 0.4, 1, pz + 0.15, 0.42, 0.4, 0.34, '#7a2430');
      for (let i = 0; i < 3; i++) b.dodaj(px - 0.5 - i * 0.14, 1.35, pz, 0.07, 1 - i * 0.15, 0.07, '#2b241e', 0, 0, 0.25);
    }
  },
  niemcy(b) {
    const [x, z] = KAT;
    budka(b, x + 1, z + 2, '#8a5a34', ['#c62828', '#f4f1ea'], '#6b4a2f');
    for (let i = 0; i < 3; i++) b.dodaj(x - 0.3 + i, 1.22, z + 3.1, 0.7, 0.14, 0.18, '#a8532f');
    // Krasnale równo co półtora metra, zgodnie z regulaminem.
    for (let i = 0; i < 8; i++) { const kx = -44 + i * 1.5; b.dodaj(kx, 0, Z, 0.42, 0.45, 0.36, ['#1e5aa8', '#2f7a3a', '#c9742c'][i % 3]!).dodaj(kx, 0.45, Z, 0.34, 0.3, 0.32, '#f0c8a0').dodaj(kx, 0.38, Z - 0.16, 0.36, 0.26, 0.1, '#f7f5ee').dodaj(kx, 0.74, Z, 0.38, 0.14, 0.36, '#c8202f').dodaj(kx, 0.88, Z, 0.2, 0.26, 0.2, '#c8202f'); }
    ['#f2c230', '#1e5aa8', '#2f7a3a', '#3d464d', '#6b4a2f'].forEach((k, i) => b.dodaj(31 + i * 1.3, 0, Z, 1, 1.25, 0.9, k).dodaj(31 + i * 1.3, 1.25, Z, 1.06, 0.14, 0.96, '#22262a'));
  },
  turcja(b) {
    const [x, z] = KAT;
    for (const [px, pz] of [[x, z + 4], [x + 2.2, z + 5], [35, Z]] as const) { ktos(b, px, pz, '#a8321f', '#2d3a44', '#3a3430', 0.45); b.dodaj(px + 0.1, 0.7, pz + 0.55, 1, 0.9, 0.6, '#c62828').dodaj(px + 0.1, 0.72, pz + 0.88, 0.86, 0.86, 0.08, '#f7efdc'); }
    ['#e0913a', '#3a3a3c', '#f1ede4', '#8a8f8c', '#e0913a'].forEach((k, i) => kot(b, -45 + i * 3.4, Z - (i % 2) * 0.8, k));
    // Herbata zawsze gotowa.
    b.dodaj(40, 0, Z, 0.25, 0.65, 0.25, '#6b4a2f').dodaj(40, 0.65, Z, 1.3, 0.08, 1, '#c9a04a');
    for (const k of [-0.4, 0, 0.4]) b.dodaj(40 + k, 0.73, Z, 0.13, 0.22, 0.13, '#b3401f');
    for (const k of [-1.2, 1.2]) b.dodaj(40 + k, 0, Z, 0.55, 0.42, 0.55, '#2f6b7a');
  },
  wlochy(b) {
    const [x, z] = KAT;
    b.dodaj(x + 1, 0, z + 2, 3.2, 1, 2.6, '#d8c2a0').dodaj(x + 1, 1, z + 2, 2.8, 0.9, 2.3, '#c8643a').dodaj(x + 1, 1.9, z + 2, 1.9, 0.5, 1.6, '#c8643a').dodaj(x + 1, 1.05, z + 3.15, 1.1, 0.6, 0.1, '#ffb347').dodaj(x + 1.3, 2.3, z + 1.6, 0.5, 1.3, 0.5, '#8a5a44');
    ktos(b, x - 1.6, z + 3, '#ffffff', '#f4f1ea', '#ffffff', 0.44);
    b.dodaj(x - 1, 0.9, z + 3.5, 0.9, 0.06, 0.9, '#f0c46a').dodaj(x - 1, 0.95, z + 3.5, 0.7, 0.05, 0.7, '#c8402f');
    // Skutery zaparkowane tam, gdzie nie wolno.
    ['#8fc9b4', '#c8402f', '#f2e6b8', '#5a8fc0'].forEach((k, i) => {
      const sx = -45 + i * 2.8;
      for (const d of [-0.6, 0.65]) b.dodaj(sx + d, 0, Z, 0.5, 0.5, 0.16, '#22262a');
      b.dodaj(sx - 0.45, 0.4, Z, 0.9, 0.45, 0.42, k).dodaj(sx + 0.15, 0.32, Z, 0.7, 0.1, 0.4, k).dodaj(sx + 0.55, 0.4, Z, 0.14, 0.85, 0.46, k).dodaj(sx - 0.45, 0.85, Z, 0.85, 0.12, 0.34, '#3a2a22').dodaj(sx + 0.55, 1.25, Z, 0.1, 0.1, 0.8, '#3d464d');
    });
    parasol(b, 35, Z, ['#2f8a4a', '#f4f1ea']);
  },
  hiszpania(b) {
    for (let i = 0; i < 5; i++) {
      const px = -46 + i * 3.6;
      b.dodaj(px, 0, Z, 0.9, 0.7, 0.9, '#c8643a').dodaj(px, 0.7, Z, 0.18, 0.6, 0.18, '#6b4a2f').dodaj(px, 1.2, Z, 1.3, 1, 1.3, '#3f7a3a');
      for (const [dx, y, dz] of [[-0.5, 1.4, -0.66], [0.3, 1.8, -0.66], [0.66, 1.5, 0.2], [-0.1, 2.15, 0.1], [-0.66, 1.9, 0.3]] as const) b.dodaj(px + dx, y, Z + dz, 0.24, 0.24, 0.24, '#f28c1c');
    }
    parasol(b, 33, Z, ['#f2c230', '#d23c2f']);
    parasol(b, 37, Z, ['#d23c2f', '#f2c230']);
    // Gitarzysta gra, póki nie pada.
    const [x, z] = KAT;
    ktos(b, x, z + 4, '#1f2428', '#1f2428', '#1f2428', 0.9);
    b.dodaj(x - 0.1, 0.95, z + 4.35, 0.6, 0.45, 0.16, '#c8843a', 0, 0, 0.3).dodaj(x + 0.55, 1.2, z + 4.35, 0.8, 0.1, 0.08, '#5b3a22', 0, 0, 0.3);
  },
};

/** Drobiazgi tuż przy boisku. Trafiają do istniejących brył, więc nie kosztują osobnego rysowania. */
export function przyBoisku(b: Bryly, r: () => number, kraj: Kraj): void {
  const snieg = b.snieg;
  b.snieg = false;
  const barwy = PROPORCZYKI[kraj];
  // Proporczyki za bramkami, nad płotem.
  for (const x of [-L - 3.5, L + 3.5]) {
    for (let z = -33; z <= 33; z += 11) b.dodaj(x, 0, z, 0.1, 2.5, 0.1, '#e9e2cc');
    for (let i = 0; i < 44; i++) { const z = -32.2 + i * 1.5; const zwis = Math.sin(((((z + 33) % 11) + 11) % 11) / 11 * Math.PI) * 0.35; b.dodaj(x, 2 - zwis, z, 0.05, 0.42, 0.55, barwy[i % barwy.length]!); }
  }
  OZDOBY[kraj](naBoisko(b), r);
  b.snieg = snieg;
}

import type { Kraj } from '../sim/model/typy.ts';
import type { Bryly, Stawia } from './bryly.ts';

type Los = () => number;
type Drzewo = (b: Bryly, r: Los, x: number, z: number, barwy: readonly string[]) => void;

/** Wygląd okolicy za granicą: domy, drzewa, pola i to, co widać w oddali. */
export interface Krajobraz {
  domy: readonly (readonly [sciana: string, dach: string])[];
  /** Płaski dach bez kalenicy, jak na południu. */
  plaski?: boolean;
  /** Belki na ścianach. */
  mur?: boolean;
  drzewo: Drzewo;
  /** Kolory pól. Brak oznacza zwykłe pola według pory roku. */
  pole?: readonly string[];
  /** Budynek przy drodze, w miejscu remizy, około (-58, -73). */
  blisko: (b: Bryly, r: Los, okno: string) => void;
  /** Duża budowla w miejscu kościoła, około (52, -128), i dalekie tło. */
  daleko: (b: Bryly, r: Los, okno: string) => void;
}

/** Góra ze schodkowych brył. Od `snieg` (część wysokości) jest biała. */
function gora(b: Bryly, r: Los, x: number, z: number, szer: number, wys: number, barwy: readonly string[], snieg = 2): void {
  const n = 9;
  let [dx, dz] = [0, 0];
  for (let i = 0; i < n; i++) {
    const s = szer * (1 - i / n) ** 1.15;
    dx += (r() - 0.5) * szer * 0.05;
    dz += (r() - 0.5) * szer * 0.03;
    b.dodaj(x + dx, (wys * i) / n, z + dz, s, wys / n + 0.05, s * 0.6, i / n >= snieg ? (i % 2 ? '#f4f8fa' : '#e3ebf0') : barwy[i % barwy.length]!, (r() - 0.5) * 0.12);
  }
}
function pasmo(b: Bryly, r: Los, z: number, wys: number, szer: number, barwy: readonly string[], snieg = 2): void {
  for (let x = -250; x <= 250; x += szer * 0.55) gora(b, r, x + (r() - 0.5) * szer * 0.3, z - r() * 20, szer * (0.8 + r() * 0.5), wys * (0.6 + r() * 0.6), barwy, snieg);
}

const swierk: Drzewo = (b, r, x, z) => {
  const h = 6 + r() * 5;
  const k = ['#2f5d3a', '#3a6b42', '#28523a'][Math.floor(r() * 3)]!;
  b.dodaj(x, 0, z, 0.6, h * 0.3, 0.6, '#5b4230');
  for (let i = 0; i < 4; i++) { const s = (3.6 - i * 0.85) * (0.8 + h / 30); b.dodaj(x, h * (0.18 + i * 0.2), z, s, h * 0.2, s, k); }
};
const lisciaste: Drzewo = (b, r, x, z, barwy) => {
  const h = 2.5 + r() * 2;
  const s = 2.8 + r() * 2.2;
  const k = barwy[Math.floor(r() * barwy.length)]!;
  b.dodaj(x, 0, z, 0.7, h, 0.7, '#6b4a2f').dodaj(x, h - 0.6, z, s, s * 0.8, s, k).dodaj(x + 0.3, h + s * 0.6, z - 0.2, s * 0.65, s * 0.55, s * 0.65, k);
};
const cyprys: Drzewo = (b, r, x, z) => {
  const h = 7 + r() * 6;
  const k = r() < 0.5 ? '#2f5a35' : '#38663a';
  b.dodaj(x, 0, z, 0.5, 1, 0.5, '#5b4230').dodaj(x, 0.8, z, 1.7, h * 0.65, 1.7, k).dodaj(x, 0.8 + h * 0.65, z, 1.1, h * 0.3, 1.1, k);
};
const oliwka: Drzewo = (b, r, x, z) => {
  const s = 2.6 + r() * 1.4;
  b.dodaj(x, 0, z, 0.8, 1.8, 0.8, '#7d6a52').dodaj(x, 1.6, z, s, s * 0.6, s, '#8a9a68').dodaj(x + 0.7, 1.6 + s * 0.5, z, s * 0.6, s * 0.35, s * 0.6, '#9aa878');
};
const palma: Drzewo = (b, r, x, z) => {
  const h = 6 + r() * 4;
  const kat = r() * 6;
  for (let i = 0; i < 5; i++) b.dodaj(x + i * i * 0.05, (h * i) / 5, z, 0.62 - i * 0.05, h / 5 + 0.05, 0.62 - i * 0.05, i % 2 ? '#8d6e4a' : '#a07f56');
  for (let i = 0; i < 7; i++) {
    const a = kat + (i * Math.PI * 2) / 7;
    for (const [d, y, dl] of [[1.1, 0, 2.2], [2.7, -0.45, 1.5]] as const) b.dodaj(x + 0.8 + Math.cos(a) * d, h + y, z - Math.sin(a) * d, dl, 0.22, 0.75, d > 2 ? '#4c8a3a' : '#5da045', a);
  }
};
const albo = (a: Drzewo, c: Drzewo, czesc: number): Drzewo => (b, r, x, z, k) => { (r() < czesc ? a : c)(b, r, x, z, k); };

/** Jezioro, fiord albo morze: gładkie pasy wody. */
function woda(b: Bryly, z: number, gl: number, barwy: readonly [string, string]): void {
  for (let i = 0; i < 6; i++) b.dodaj(0, 0, z + gl / 2 - (gl / 6) * (i + 0.5), 620, 0.16, gl / 6, barwy[i % 2]!);
}
function zamek(b: Bryly, x: number, z: number, kamien: string, dach: string | null, y = 0): void {
  b.dodaj(x, y, z, 26, 11, 14, kamien);
  for (const [dx, h] of [[-13, 17], [13, 15], [3, 22]] as const) {
    b.dodaj(x + dx, y, z + 2, 7, h, 7, kamien);
    if (dach) for (let i = 0; i < 4; i++) b.dodaj(x + dx, y + h + i * 1.6, z + 2, 8 - i * 2, 1.6, 8 - i * 2, dach);
    else for (const k of [-1, 0, 1]) b.dodaj(x + dx + k * 2.7, y + h, z + 5, 1.4, 1.5, 1.2, kamien);
  }
  for (let i = -5; i <= 5; i++) b.dodaj(x + i * 2.4, y + 11, z + 6.6, 1.3, 1.3, 0.8, kamien);
  b.dodaj(x - 4, y, z + 7.1, 4, 5.5, 0.3, '#4a3526');
}
export function owca(b: Stawia, r: Los, x: number, z: number): void {
  b.dodaj(x, 0.5, z, 1.5, 0.9, 0.9, '#f1efe6').dodaj(x + 0.95, 0.9, z, 0.5, 0.5, 0.45, r() < 0.7 ? '#2d2a28' : '#e6dfd0').dodaj(x - 0.45, 0, z, 0.2, 0.5, 0.6, '#2d2a28').dodaj(x + 0.45, 0, z, 0.2, 0.5, 0.6, '#2d2a28');
}
const stado = (b: Bryly, r: Los, ile: number): void => { for (let i = 0; i < ile; i++) owca(b, r, -130 + r() * 95, -92 - r() * 5); };
/** Dom z dachem dwuspadowym frontem do boiska. */
function chata(b: Bryly, x: number, z: number, sx: number, h: number, sz: number, sciana: string, dach: string, okno: string): void {
  b.dodaj(x, 0, z, sx, h, sz, sciana);
  for (let i = 0; i < 5; i++) b.dodaj(x, h + i * 0.8, z, (sx + 1.2) * (1 - i / 5), 0.8, sz + 1, dach);
  for (const k of [-1, 1]) b.dodaj(x + k * sx * 0.27, h * 0.35, z + sz / 2 + 0.05, 1.5, 1.5, 0.1, okno);
  b.dodaj(x, 0, z + sz / 2 + 0.05, 1.5, 2.5, 0.12, '#4a3526');
}
/** Wieża z hełmem ze zwężających się brył. */
function wieza(b: Bryly, x: number, z: number, s: number, h: number, sciana: string, helm: string): void {
  b.dodaj(x, 0, z, s, h, s, sciana);
  for (let i = 0; i < 4; i++) b.dodaj(x, h + i * s * 0.35, z, s * (1.1 - i * 0.28), s * 0.35, s * (1.1 - i * 0.28), helm);
}

export const KRAJOBRAZY: Record<Kraj, Krajobraz> = {
  slowacja: {
    domy: [['#8a6038', '#4d3a2a'], ['#a5774a', '#5b4230'], ['#7a5230', '#3f342b']],
    drzewo: albo(swierk, lisciaste, 0.8),
    blisko(b, r, okno) {
      chata(b, -62, -73, 15, 4.5, 10, '#8a6038', '#4d3a2a', okno);
      for (let i = 0; i < 4; i++) b.dodaj(-62, 0.8 + i * 1.1, -67.9, 15.1, 0.12, 0.1, '#6b4526');
      for (let i = 0; i < 3; i++) owca(b, r, -50 + i * 2.6, -69 - i);
    },
    daleko(b, r) {
      pasmo(b, r, -205, 62, 95, ['#6d7a80', '#7d898e'], 0.55);
      pasmo(b, r, -160, 17, 80, ['#3f6b42', '#4a7848']);
      // Kolejka linowa na halę.
      for (let i = 0; i < 4; i++) b.dodaj(40 + i * 15, 0, -128 - i * 12, 0.7, 12 + i * 7, 0.7, '#5b6670');
      for (let i = 0; i < 3; i++) b.dodaj(47 + i * 15, 11 + i * 7, -134 - i * 12, 3.4, 2.6, 2, '#d23c2f').dodaj(47 + i * 15, 12.2 + i * 7, -132.9 - i * 12, 2.8, 0.9, 0.1, '#cfe3ec');
    },
  },
  czechy: {
    domy: [['#f0dca0', '#b5482f'], ['#e8b8a0', '#a8402a'], ['#cfe0c8', '#b5482f'], ['#f3ead2', '#8f3a26']],
    drzewo: lisciaste,
    blisko(b, _r, okno) {
      // Gospoda z browarem: komin, beczki i ławy.
      chata(b, -62, -73, 17, 5, 10, '#f0dca0', '#b5482f', okno);
      b.dodaj(-49.5, 0, -74, 3, 17, 3, '#b0583c').dodaj(-49.5, 15, -74, 3.3, 1, 3.3, '#f3ead2').dodaj(-62, 3.4, -67.8, 7, 1, 0.2, '#3d6b3a');
      for (let i = 0; i < 4; i++) b.dodaj(-54 + i * 1.7, 0, -67, 1.3, 1.6, 1.3, '#9a6a3a').dodaj(-54 + i * 1.7, 0.65, -67, 1.4, 0.25, 1.4, '#4b4f52');
    },
    daleko(b, r) {
      pasmo(b, r, -190, 20, 110, ['#5f8a4a', '#6d9852']);
      gora(b, r, 52, -140, 76, 17, ['#5f8a4a', '#6d9852']);
      zamek(b, 52, -138, '#eadfc4', '#b5482f', 13);
    },
  },
  norwegia: {
    domy: [['#a83228', '#3c4246'], ['#c23a2c', '#4a4f52'], ['#e0b23a', '#3c4246'], ['#f1efe6', '#4a4f52'], ['#3f6f8f', '#3c4246']],
    drzewo: swierk, pole: ['#6f8f56', '#7c9a5c', '#64844f'],
    blisko(b, _r, okno) {
      // Czerwony hangar na łodzie i kuter na brzegu.
      chata(b, -64, -73, 13, 5, 10, '#a83228', '#3c4246', okno);
      b.dodaj(-50, 0.5, -72, 8, 1.4, 2.6, '#f1efe6').dodaj(-50, 1.7, -72, 8.4, 0.3, 2.9, '#2f6a9a').dodaj(-51, 2, -72, 2.6, 1.8, 1.9, '#d23c2f').dodaj(-48.5, 2, -72, 0.2, 4.5, 0.2, '#8b8a84');
    },
    daleko(b, r, okno) {
      woda(b, -146, 60, ['#3f6f8a', '#477a96']);
      // Strome ściany fiordu z dwóch stron i góry w głębi.
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) gora(b, r, k * (95 + i * 34), -170 - i * 8, 74, 46 + r() * 20, ['#56645f', '#65746c', '#4c5a58'], 0.6);
      pasmo(b, r, -238, 66, 90, ['#6a7880', '#788890'], 0.45);
      // Prom z rzędem okien.
      b.dodaj(38, 0.2, -138, 24, 3.5, 7, '#f4f4ee').dodaj(38, 0.2, -138, 24.3, 1.2, 7.2, '#b23327').dodaj(36, 3.7, -138, 15, 2.6, 5.5, '#ffffff').dodaj(36, 4.4, -135.2, 13.5, 1, 0.1, okno).dodaj(33, 6.3, -138, 2.6, 3, 2.6, '#b23327');
    },
  },
  szkocja: {
    domy: [['#8f9088', '#4d5356'], ['#a29f92', '#565b5e'], ['#e9e6da', '#4d5356']],
    drzewo: albo(lisciaste, swierk, 0.55), pole: ['#7f9a52', '#8a6f92', '#6f8f4a', '#97799c'],
    blisko(b, r, okno) {
      chata(b, -62, -74, 14, 4, 8, '#e9e6da', '#4d5356', okno);
      b.dodaj(-66, 6, -74, 1.6, 3.5, 1.6, '#8f9088');
      // Kamienny murek i czerwona budka telefoniczna.
      for (let i = 0; i < 12; i++) b.dodaj(-73 + i * 2, 0, -67.5, 1.9, 0.9 + r() * 0.3, 0.7, i % 2 ? '#8f9088' : '#7c7d76');
      b.dodaj(-48, 0, -70, 1.7, 3.6, 1.7, '#c22a22').dodaj(-48, 0.9, -69.1, 1.1, 2, 0.1, '#d9e6ea');
    },
    daleko(b, r) {
      woda(b, -152, 34, ['#4a6470', '#52707c']);
      pasmo(b, r, -196, 32, 105, ['#6a7a4c', '#7f6a86', '#74844f']);
      zamek(b, 52, -128, '#8b8d86', null);
      stado(b, r, 16);
      // Trzy garby na jeziorze. To na pewno konary.
      for (const [dx, h] of [[0, 4.5], [5, 1.8], [9, 1.3]] as const) b.dodaj(-22 + dx, 0, -146, 2, h, 1.6, '#3d5a48');
      b.dodaj(-23.3, 4, -146, 3.4, 1.2, 1.4, '#3d5a48');
    },
  },
  niemcy: {
    domy: [['#f3ead2', '#9a3f2a'], ['#efe0b8', '#8f3a26'], ['#f6f1e2', '#a8482f']], mur: true,
    drzewo: albo(lisciaste, swierk, 0.7),
    blisko(b, _r, okno) {
      chata(b, -62, -73, 16, 6, 10, '#f3ead2', '#9a3f2a', okno);
      for (const y of [0, 2.9, 5.8]) b.dodaj(-62, y, -67.9, 16.1, 0.35, 0.15, '#5a3b26');
      for (let i = -4; i <= 4; i++) b.dodaj(-62 + i * 2, 0, -67.9, 0.35, 6, 0.15, '#5a3b26');
      // Krasnale stoją równo.
      for (let i = 0; i < 5; i++) b.dodaj(-51 + i * 1.6, 0, -69, 0.7, 0.8, 0.6, '#2f6a9a').dodaj(-51 + i * 1.6, 0.8, -69, 0.6, 0.4, 0.55, '#e8b896').dodaj(-51 + i * 1.6, 1.2, -69, 0.55, 0.7, 0.5, '#c8302a');
    },
    daleko(b, r) {
      pasmo(b, r, -195, 22, 120, ['#3f6f45', '#4b7c4c']);
      // Ratusz z zegarem i dwa wiatraki.
      b.dodaj(56, 0, -130, 26, 12, 13, '#efe0b8');
      for (let i = 0; i < 5; i++) b.dodaj(56, 12 + i * 1.6, -130, 27, 1.6, 14 * (1 - i / 5), '#9a3f2a');
      wieza(b, 43, -128, 7, 25, '#efe0b8', '#4f7566');
      b.dodaj(43, 18, -124.4, 4, 4, 0.2, '#fdfbf2').dodaj(43, 20, -124.2, 0.4, 1.7, 0.1, '#1b1b1b').dodaj(43.7, 19.8, -124.2, 1.5, 0.4, 0.1, '#1b1b1b');
      for (const [x, z] of [[-95, -150], [-20, -165], [125, -155]] as const) {
        b.dodaj(x, 0, z, 1.6, 34, 1.6, '#eef1f2').dodaj(x, 33, z + 0.6, 2, 2, 3, '#dfe4e6');
        for (let i = 0; i < 3; i++) { const a = 0.4 + (i * Math.PI * 2) / 3; b.dodaj(x - Math.sin(a) * 7.5, 34 + Math.cos(a) * 7.5 - 7, z + 2.2, 1, 14, 0.3, '#f7f9fa', 0, 0, a); }
      }
    },
  },
  turcja: {
    domy: [['#f0e6d0', '#c0603a'], ['#e8c9a0', '#b5583a'], ['#f6efe0', '#c86a42']],
    drzewo: albo(cyprys, albo(oliwka, palma, 0.6), 0.35), pole: ['#c9b06a', '#b9a05a', '#a8a45a', '#d2b978'],
    blisko(b, _r, okno) {
      // Kryty bazar z kolorowymi markizami i czajnikiem na dachu.
      b.dodaj(-62, 0, -73, 22, 5, 10, '#f0e6d0');
      ['#c8302a', '#e0a52f', '#2f8a8a', '#7a3f7a'].forEach((k, i) => b.dodaj(-70.2 + i * 5.5, 3, -67, 5, 0.3, 2.6, k, 0, 0.25).dodaj(-70.2 + i * 5.5, 0, -67.4, 4, 1.1, 1.2, '#9a7146').dodaj(-70.2 + i * 5.5, 1.1, -67.4, 3.6, 0.4, 1, i % 2 ? '#d98c3a' : '#8fae4a'));
      b.dodaj(-62, 5, -73, 3.6, 3, 3.6, '#b9c0c4').dodaj(-62, 8, -73, 2.6, 1.2, 2.6, '#cdd4d8').dodaj(-59.5, 6.2, -73, 2, 0.7, 0.7, '#b9c0c4', 0, 0, 0.5).dodaj(-52, 1.5, -67.9, 1.8, 2, 0.1, okno);
    },
    daleko(b, r, okno) {
      woda(b, -168, 46, ['#2f86a0', '#3792ac']);
      pasmo(b, r, -225, 24, 100, ['#a08e68', '#b09c72']);
      // Meczet: kopuły ze schodkowych brył i dwa minarety.
      const kopula = (x: number, y: number, z: number, s: number) => { for (let i = 0; i < 5; i++) { const q = Math.sqrt(1 - (i / 5) ** 2) * s; b.dodaj(x, y + i * s * 0.1, z, q, s * 0.1 + 0.05, q, '#8fa9ae'); } b.dodaj(x, y + s * 0.5, z, 0.4, 2, 0.4, '#d8b13a'); };
      b.dodaj(52, 0, -130, 26, 10, 20, '#efe6d2').dodaj(52, 10, -130, 17, 3, 17, '#e3d8c0');
      kopula(52, 13, -130, 16);
      for (const k of [-1, 1]) {
        kopula(52 + k * 10, 10, -122.5, 6);
        b.dodaj(52 + k * 17, 0, -124, 3, 30, 3, '#f4eddc').dodaj(52 + k * 17, 21, -124, 4.4, 0.8, 4.4, '#d8ccb0');
        for (let i = 0; i < 4; i++) b.dodaj(52 + k * 17, 30 + i * 1.7, -124, 2.8 - i * 0.7, 1.7, 2.8 - i * 0.7, '#5f7f86');
      }
      for (let i = -3; i <= 3; i++) b.dodaj(52 + i * 3.4, 2, -119.9, 1.4, 4, 0.15, okno);
      // Balony nad doliną.
      [['#d23c2f', -95, 34], ['#e0a52f', -40, 44], ['#2f8a8a', 5, 36]].forEach(([k, x, y]) => { const [kol, px, py] = [k as string, x as number, y as number]; b.dodaj(px, py, -170, 6, 6, 6, kol).dodaj(px, py + 6, -170, 4, 1.4, 4, '#f6efe0').dodaj(px, py - 1.2, -170, 4, 1.2, 4, '#f6efe0').dodaj(px, py - 4.5, -170, 1.8, 1.4, 1.8, '#8a6038'); });
    },
  },
  wlochy: {
    domy: [['#e8b070', '#b5583a'], ['#e0986a', '#a84f32'], ['#f0cf90', '#b5583a'], ['#d98a6a', '#a84f32']],
    drzewo: albo(cyprys, oliwka, 0.6), pole: ['#9aa84e', '#c9b05a', '#8a9a48', '#b8a452'],
    blisko(b, _r, okno) {
      // Trattoria z pergolą i skuterem.
      chata(b, -63, -74, 14, 5.5, 8, '#e8b070', '#b5583a', okno);
      ['#2f7a45', '#f4f4ee', '#c8302a'].forEach((k, i) => b.dodaj(-67.5 + i * 4.5, 3.2, -68.6, 4.5, 0.3, 3, k, 0, 0.2));
      for (let i = 0; i < 3; i++) b.dodaj(-52 + i * 2.8, 0, -70, 0.25, 1, 0.25, '#7a4a2b').dodaj(-52 + i * 2.8, 1, -70, 1.9, 0.12, 1.9, i % 2 ? '#c8302a' : '#f4f4ee');
      b.dodaj(-55.4, 0.4, -67, 1.7, 0.5, 0.4, '#3f8f8a').dodaj(-54.7, 0.8, -67, 0.2, 0.8, 0.5, '#3f8f8a').dodaj(-56, 0, -67, 0.6, 0.6, 0.2, '#1b1b1b').dodaj(-54.7, 0, -67, 0.6, 0.6, 0.2, '#1b1b1b');
    },
    daleko(b, r, okno) {
      pasmo(b, r, -190, 24, 115, ['#8a9a4e', '#a3a558', '#7a8c48']);
      // Rzędy winorośli na wzgórzu i miasteczko z dzwonnicą.
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) b.dodaj(-120 + j * 17, 0, -113 - i * 3.6, 15, 1.2, 0.8, '#5f7a35');
      gora(b, r, 56, -142, 74, 11, ['#8a9a4e', '#a3a558']);
      for (let i = 0; i < 8; i++) b.dodaj(38 + i * 5, 5 + (i % 3) * 1.5, -134 - (i % 2) * 5, 5.4, 8 + (i % 3) * 2, 6, ['#e8b070', '#e0986a', '#f0cf90'][i % 3]!).dodaj(38 + i * 5, 13 + (i % 3) * 3.5, -134 - (i % 2) * 5, 6, 0.9, 6.6, '#b5583a').dodaj(38 + i * 5, 9 + (i % 3) * 1.5, -130.9 - (i % 2) * 5, 1.2, 1.7, 0.1, okno);
      b.dodaj(58, 5, -140, 6, 28, 6, '#d9a070').dodaj(58, 29, -140, 6.8, 0.7, 6.8, '#f4e6cc').dodaj(58, 25, -136.9, 2.4, 3.4, 0.1, '#5a3b2a');
      for (let i = 0; i < 3; i++) b.dodaj(58, 33 + i * 1.6, -140, 6 - i * 2, 1.6, 6 - i * 2, '#b5583a');
    },
  },
  hiszpania: {
    domy: [['#fbf8f0', '#c86a42'], ['#f6f0e2', '#c0603a'], ['#ffffff', '#3f7fae']], plaski: true,
    drzewo: albo(palma, oliwka, 0.5), pole: ['#d2b060', '#c49a4e', '#b8a058', '#d9bc74'],
    blisko(b, _r, okno) {
      // Biały dom z arkadami i wiatrak.
      b.dodaj(-64, 0, -73, 15, 5.5, 9, '#fbf8f0').dodaj(-64, 5.5, -73, 15.8, 0.6, 9.8, '#c86a42');
      for (let i = -2; i <= 2; i++) b.dodaj(-64 + i * 2.8, 0, -68.4, 1.7, 3, 0.15, i ? '#7a5a42' : okno).dodaj(-64 + i * 2.8, 4, -68.3, 1.8, 0.35, 0.5, '#c23a5a');
      b.dodaj(-49, 0, -73, 5.5, 8.5, 5.5, '#fbf8f0');
      for (let i = 0; i < 3; i++) b.dodaj(-49, 8.5 + i * 0.9, -73, 5.8 - i * 1.7, 0.9, 5.8 - i * 1.7, '#55606a');
      for (let i = 0; i < 4; i++) { const a = 0.5 + (i * Math.PI) / 2; b.dodaj(-49 - Math.sin(a) * 3, 8.2 + Math.cos(a) * 3 - 2.7, -69.7, 1.1, 5.4, 0.15, '#d8ccb0', 0, 0, a); }
    },
    daleko(b, r) {
      woda(b, -176, 44, ['#2f94b8', '#38a0c4']);
      pasmo(b, r, -230, 26, 95, ['#b08a5a', '#c09a68']);
      // Białe miasteczko schodzi ze wzgórza, a na nim byk z blachy.
      gora(b, r, 52, -138, 78, 15, ['#c49a5a', '#b88e50']);
      for (let i = 0; i < 12; i++) { const [q, w] = [i % 6, Math.floor(i / 6)]; b.dodaj(36 + q * 6 + w * 3, 1 + w * 5, -118 - w * 7, 5.6, 5 + (i % 3), 5.5, i % 4 ? '#fbf8f0' : '#f3e6cc').dodaj(36 + q * 6 + w * 3 - 0.8, 3 + w * 5, -115.2 - w * 7, 1.1, 1.4, 0.1, '#3f7fae'); }
      const [x, y, z] = [52, 14, -137];
      b.dodaj(x, y + 3, z, 9, 4.5, 0.8, '#1b1b1b').dodaj(x + 5, y + 5, z, 3, 2.6, 0.8, '#1b1b1b').dodaj(x + 6, y + 7.4, z, 0.5, 1.6, 0.8, '#1b1b1b').dodaj(x + 4.6, y + 7.4, z, 0.5, 1.6, 0.8, '#1b1b1b');
      for (const d of [-3.8, -2.4, 2.4, 3.8]) b.dodaj(x + d, y, z, 0.8, 3.2, 0.8, '#1b1b1b');
    },
  },
};

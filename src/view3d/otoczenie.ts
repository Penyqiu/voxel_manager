import { ROZBUDOWY } from '../config/klub.ts';
import { BOISKO } from '../config/transmisja.ts';
import { PORY } from '../config/widok3d.ts';
import { MIEJSCA_WSI, type Kraj, type Wies } from '../sim/model/typy.ts';
import type { Bryly } from './bryly.ts';
import { KRAJOBRAZY, type Krajobraz } from './kraje.ts';

export type Pora = keyof typeof PORY;
export interface Miejsce { x: number; y: number; z: number; obrot: number; siedzi: boolean }

const [L, B] = [BOISKO.dlugosc / 2, BOISKO.szerokosc / 2];
const DREWNO = '#9a7146';
const BETON = '#b9bdb6';
const STAL = '#5b6670';

/** Kierunek od boiska: trybuna północna leży przy z < 0, naprzeciw kamery. */
type Strona = 'n' | 's' | 'w' | 'e';
const obroc = (s: Strona, wzdluz: number, odLinii: number): [number, number] =>
  s === 'n' ? [wzdluz, -B - odLinii] : s === 's' ? [wzdluz, B + odLinii] : s === 'w' ? [-L - odLinii, wzdluz] : [L + odLinii, wzdluz];
const PRZOD: Record<Strona, number> = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 };

interface Trybuna { strona: Strona; dl: number; rzedy: number; od: number; siedziska: readonly string[] | null; dach: boolean; srodek?: number }

function trybuna(b: Bryly, m: Miejsce[], t: Trybuna): void {
  const poprz = t.strona === 'n' || t.strona === 's';
  const gab = (x: number, z: number): [number, number] => (poprz ? [x, z] : [z, x]);
  const kloc = (wzdluz: number, od: number, y: number, dl: number, wys: number, gl: number, kolor: string): void => {
    const [x, z] = obroc(t.strona, wzdluz + (t.srodek ?? 0), od);
    const [sx, sz] = gab(dl, gl);
    b.dodaj(x, y, z, sx, wys, sz, kolor);
  };
  const [KROK, STOPIEN] = [1.05, 0.62];
  for (let i = 0; i < t.rzedy; i++) {
    const od = t.od + i * KROK;
    const y = 0.5 + i * STOPIEN;
    kloc(0, od, 0, t.dl, y, KROK, t.siedziska ? BETON : i % 2 ? DREWNO : '#a87d50');
    const n = Math.floor(t.dl / 1.02);
    for (let j = 0; j < n; j++) {
      const w = (j - (n - 1) / 2) * 1.02;
      // Przejścia między sektorami.
      if (t.dl > 30 && Math.abs(((w + 500) % 13) - 6.5) < 0.6) continue;
      if (t.siedziska) kloc(w, od + 0.1, y, 0.72, 0.32, 0.6, t.siedziska[(Math.floor((j + i * 2) / 7)) % t.siedziska.length]!);
      const [x, z] = obroc(t.strona, w + (t.srodek ?? 0), od + 0.15);
      m.push({ x, y: y + (t.siedziska ? 0.22 : 0.02), z, obrot: PRZOD[t.strona], siedzi: true });
    }
  }
  const tyl = t.od + t.rzedy * KROK;
  const wys = 0.5 + t.rzedy * STOPIEN;
  kloc(0, tyl, 0, t.dl, wys + 1.1, 0.3, t.siedziska ? '#8f958f' : '#7d5b38');
  if (t.dach) {
    const nad = wys + 3.4;
    for (let w = -t.dl / 2 + 1; w <= t.dl / 2; w += 9) kloc(w, tyl + 0.4, 0, 0.35, nad, 0.35, STAL);
    const glebokosc = t.strona === 's' ? t.rzedy * KROK * 0.45 : t.rzedy * KROK + 1.5;
    kloc(0, tyl + 0.6 - glebokosc / 2, nad, t.dl + 1, 0.28, glebokosc, '#e8ece6');
    kloc(0, tyl + 0.6 - glebokosc, nad - 0.5, t.dl + 1, 0.6, 0.2, t.siedziska?.[0] ?? '#1f6b3a');
  }
}

function bramka(b: Bryly, k: 1 | -1): void {
  const s = BOISKO.bramka / 2;
  const h = BOISKO.wysokoscBramki;
  for (const z of [-s, s]) b.dodaj(k * L, 0, z, 0.16, h, 0.16, '#ffffff');
  b.dodaj(k * L, h, 0, 0.16, 0.16, BOISKO.bramka + 0.16, '#ffffff');
  // Sama siatka jest osobno, bo faluje po golu. Tu zostaje stelaż.
  for (const z of [-s, s]) b.dodaj(k * (L + 1.9), 0, z, 0.08, h * 0.94, 0.08, '#dfe5e2').dodaj(k * (L + 0.95), h * 0.96, z, 1.9, 0.06, 0.06, '#dfe5e2');
  b.dodaj(k * (L + 1.9), h * 0.94, 0, 0.08, 0.08, BOISKO.bramka, '#dfe5e2');
}

function drzewo(b: Bryly, r: () => number, x: number, z: number, barwy: readonly string[]): void {
  const h = 2.5 + r() * 2;
  b.dodaj(x, 0, z, 0.7, h, 0.7, '#6b4a2f');
  const s = 2.6 + r() * 2;
  const k = barwy[Math.floor(r() * barwy.length)]!;
  b.dodaj(x, h - 0.6, z, s, s * 0.8, s, k).dodaj(x + 0.3, h + s * 0.6, z - 0.2, s * 0.65, s * 0.55, s * 0.65, k);
}

function maluch(b: Bryly, x: number, z: number, kolor: string, ry: number): void {
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  const cz = (dx: number, dz: number, y: number, sx: number, sy: number, sz: number, k: string) => b.dodaj(x + dx * c + dz * s, y, z - dx * s + dz * c, sx, sy, sz, k, ry);
  cz(0, 0, 0.35, 3.1, 0.75, 1.5, kolor);
  cz(-0.15, 0, 1.1, 1.8, 0.6, 1.35, '#2d3a44');
  cz(-0.15, 0, 1.7, 1.7, 0.12, 1.4, kolor);
  for (const dx of [-1, 1]) for (const dz of [-0.7, 0.7]) cz(dx, dz, 0, 0.6, 0.6, 0.2, '#1b1b1b');
  cz(1.56, 0, 0.7, 0.06, 0.2, 1.1, '#f4efc8');
}

function dom(b: Bryly, x: number, z: number, sx: number, h: number, sz: number, sciana: string, dach: string, okno: string, styl?: Krajobraz): void {
  b.dodaj(x, 0, z, sx, h, sz, sciana);
  if (styl?.mur) for (let i = -2; i <= 2; i++) b.dodaj(x + i * sx * 0.24, 0, z + sz / 2 + 0.02, 0.3, h, 0.1, '#5a3b26');
  if (styl?.plaski) b.dodaj(x, h, z, sx + 0.6, 0.6, sz + 0.6, dach);
  else for (let i = 0; i < 5; i++) b.dodaj(x, h + i * 0.7, z, sx + 0.8, 0.7, (sz + 1) * (1 - i / 5), dach);
  for (let i = -1; i <= 1; i++) b.dodaj(x + i * sx * 0.3, 1.2, z + sz / 2 + 0.03, 1.1, 1.3, 0.08, okno);
}

/** Wieś wokół boiska: pola, droga, remiza, kościół, drzewa i parking. Od II ligi dochodzą bloki. */
export function okolica(b: Bryly, r: () => number, pora: Pora, poziom: number, wies: Wies | null, noc = false, kraj?: Kraj): void {
  const obcy = kraj && KRAJOBRAZY[kraj];
  const okno = noc ? '#ffdf7a' : '#bcd6e2';
  const p = PORY[pora];
  const pole = (pora !== 'zima' && obcy && obcy.pole) || p.pole;
  // Pola za północną linią. Leżą płasko i nie rzucają cienia, bo mają 6 cm wysokości.
  for (let i = -6; i <= 6; i++) for (let j = 0; j < 4; j++) b.dodaj(i * 44 + (j % 2) * 20, 0, -118 - j * 46, 42, 0.06 + r() * 0.05, 44, pole[Math.floor(r() * pole.length)]!);
  const nrDrogi = MIEJSCA_WSI.indexOf('droga') + 1;
  const asfalt = !wies || wies.stopien >= nrDrogi;
  b.dodaj(0, 0, -86, 620, 0.1, 7, asfalt ? '#8b8a84' : '#a08a66');
  if (asfalt) for (let i = -30; i < 30; i++) b.dodaj(i * 10, 0.1, -86, 4, 0.03, 0.25, '#e8e6d8');
  // Koleiny i kałuże na gruntówce albo dziury w asfalcie, o który nikt nie dba.
  if (!asfalt) for (const z of [-87.6, -84.6]) b.dodaj(0, 0.1, z, 620, 0.02, 0.7, '#8a7350');
  if (!asfalt || (wies?.gasnie && wies.stopien === nrDrogi)) for (let i = 0; i < 26; i++) b.dodaj(-150 + i * 12 + (i % 3) * 3, 0.13, -84 - (i % 4) * 1.3, 2.4, 0.02, 1, asfalt ? '#4c4a46' : '#6f8291');

  if (obcy) {
    obcy.blisko(b, r, okno);
    obcy.daleko(b, r, okno);
  } else {
    // Remiza strażacka z wieżą i dwiema bramami.
    b.dodaj(-62, 0, -72, 20, 6.5, 11, '#d9d2c0').dodaj(-62, 6.5, -72, 21, 0.8, 12, '#a8321f').dodaj(-49.5, 0, -73, 5, 13, 5, '#d9d2c0').dodaj(-49.5, 13, -73, 5.8, 1.2, 5.8, '#a8321f');
    for (const x of [-67, -60]) b.dodaj(x, 0, -66.4, 5, 4.6, 0.25, '#c62828').dodaj(x, 3, -66.25, 3.8, 0.7, 0.1, '#e9eef0');
    b.dodaj(-49.5, 8, -70.4, 1.6, 1.6, 0.2, '#f2efe4');
    // Kościół w tle.
    b.dodaj(52, 0, -128, 15, 11, 28, '#efe9da').dodaj(52, 11, -128, 17, 2, 29, '#8c3b2a').dodaj(52, 13, -128, 12, 2, 28, '#8c3b2a').dodaj(52, 15, -128, 6, 2, 27, '#8c3b2a');
    b.dodaj(52, 0, -110, 9, 24, 9, '#f4efe2').dodaj(52, 24, -110, 7, 4, 7, '#4f7566').dodaj(52, 28, -110, 4, 4, 4, '#4f7566').dodaj(52, 32, -110, 0.5, 4, 0.5, '#d8b13a').dodaj(52, 34, -110, 2, 0.5, 0.5, '#d8b13a');
    b.dodaj(52, 16, -105.4, 2.6, 2.6, 0.2, '#fdfbf2');
  }
  const DOMY = obcy ? obcy.domy : [['#e8dcc0', '#8c3b2a'], ['#cfd8d2', '#6b4238'], ['#e3c9a8', '#7a3324'], ['#d5dbe0', '#55606a']] as const;
  for (let i = 0; i < 9; i++) { const [s, d] = DOMY[i % DOMY.length]!; dom(b, -150 + i * 30 + r() * 8, -99 - r() * 8, 9 + r() * 3, 4, 8, s, d, okno, obcy); }
  if (poziom >= 5 && !obcy) for (let i = 0; i < 6; i++) {
    const x = -210 + i * 78;
    b.dodaj(x, 0, -190, 34, 26 + (i % 3) * 7, 12, i % 2 ? '#c9c4b6' : '#b9c0bd');
    for (let q = 0; q < 6; q++) b.dodaj(x, 3 + q * 4, -183.9, 32, 1.3, 0.2, noc && (i + q) % 3 ? '#e8c65e' : '#6f8795');
  }
  for (let i = 0; i < 90; i++) {
    const x = (r() - 0.5) * 420;
    const z = i < 55 ? -93 - r() * 150 : -78 + r() * 3;
    if (Math.abs(x + 58) < 18 && z > -84) continue;
    if (Math.abs(x - 52) < (obcy ? 34 : 14) && z < -100) continue;
    // Dalej są już góry albo woda.
    if (obcy && z < -138) continue;
    (obcy?.drzewo ?? drzewo)(b, r, x, z, p.drzewa);
  }
  for (const k of [-1, 1]) for (let i = 0; i < 16; i++) (obcy?.drzewo ?? drzewo)(b, r, k * (92 + r() * 60), -70 + r() * 130, p.drzewa);
  // Parking z maluchami i jednym ciągnikiem.
  b.dodaj(48, 0, -74, 46, 0.08, 14, '#a39c8c');
  const LAKIER = ['#c62828', '#e8e4d4', '#3f6fa3', '#d9a521', '#3d7a4a', '#d98c5a'];
  for (let i = 0; i < 5 + Math.min(9, poziom * 2); i++) maluch(b, 29 + (i % 8) * 5, -77.5 + Math.floor(i / 8) * 6.5, LAKIER[(i * 5) % 6]!, Math.PI / 2 + (r() - 0.5) * 0.15);
  if (poziom < 5) b.dodaj(20, 0.9, -75, 3.4, 1.2, 1.5, '#b3372a').dodaj(19, 2.1, -75, 1.4, 1.5, 1.5, '#b3372a').dodaj(18.9, 0, -74, 1.8, 1.8, 0.5, '#1b1b1b').dodaj(18.9, 0, -76, 1.8, 1.8, 0.5, '#1b1b1b').dodaj(21.4, 0, -75, 0.9, 0.9, 1.8, '#1b1b1b');
}

function rower(b: Bryly, x: number, z: number, kolor: string): void {
  // Koła z dwóch skrzyżowanych klocków, rama oparta o płot.
  for (const dx of [-0.62, 0.62]) b.dodaj(x + dx, 0.05, z, 0.62, 0.62, 0.06, '#1b1b1b').dodaj(x + dx, 0.05, z + 0.01, 0.62, 0.62, 0.05, '#1b1b1b', 0, 0, Math.PI / 4).dodaj(x + dx, 0.2, z + 0.03, 0.34, 0.34, 0.05, '#9aa2a6');
  b.dodaj(x, 0.62, z, 1.05, 0.08, 0.08, kolor).dodaj(x - 0.22, 0.38, z, 0.08, 0.62, 0.08, kolor, 0, 0, 0.25).dodaj(x + 0.42, 0.42, z, 0.08, 0.72, 0.08, kolor, 0, 0, -0.2).dodaj(x - 0.32, 0.98, z, 0.34, 0.08, 0.18, '#2a1d16').dodaj(x + 0.5, 1.06, z, 0.08, 0.08, 0.6, '#3a3a3a');
}

/** Zarośla tuż za linią wiejskiego boiska: wysoka trawa, krzaki, kwiaty, ścieżki i rowery. Z rozbudową jest ich coraz mniej. */
export function zarosla(b: Bryly, r: () => number, pora: Pora, poziom: number): void {
  const p = PORY[pora];
  const lato = pora !== 'zima';
  const zdzbla = pora === 'jesien' ? ['#8f8a45', '#a3924a', '#767a3a'] : lato ? ['#4f8232', '#6b9a3e', '#7fa845'] : ['#8c8a68', '#9a9270'];
  // Wydeptane ścieżki: od parkingu do boiska i wzdłuż płotu.
  const sciezka = (x0: number, z0: number, x1: number, z1: number): void => {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.1);
    for (let i = 0; i <= n; i++) b.dodaj(x0 + ((x1 - x0) * i) / n + (r() - 0.5) * 0.7, -0.02, z0 + ((z1 - z0) * i) / n + (r() - 0.5) * 0.5, 1.5 + r() * 0.7, 0.05, 1.4 + r() * 0.5, r() < 0.5 ? '#a48a5c' : '#97804f');
  };
  sciezka(30, -67, 14, -B - 8);
  sciezka(-58, -65, -40, -B - 8);
  sciezka(-40, -B - 8, 40, -B - 8);
  const gestosc = [1, 0.8, 0.5, 0.35, 0.25][poziom] ?? 0;
  const wolne = (x: number, z: number): boolean => (Math.abs(x) > L + 5 || Math.abs(z) > B + 9) && !(x > 24 && x < 74 && z < -64) && !(Math.abs(x + 58) < 14 && z < -62) && !(z < -80 && z > -92);
  for (let i = 0; i < 620 * gestosc; i++) {
    const [x, z] = [(r() - 0.5) * 190, -78 + r() * 128];
    if (!wolne(x, z)) continue;
    // Kępa z trzech źdźbeł różnej wysokości.
    for (let j = 0; j < 3; j++) b.dodaj(x + (r() - 0.5) * 0.9, 0, z + (r() - 0.5) * 0.9, 0.22, 0.5 + r() * 0.8, 0.22, zdzbla[Math.floor(r() * zdzbla.length)]!, r() * 3, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3);
    if (lato && pora !== 'jesien' && r() < 0.35) b.dodaj(x, 0.75 + r() * 0.4, z, 0.24, 0.24, 0.24, ['#f2d23a', '#d8413a', '#ffffff', '#8a6ad8'][Math.floor(r() * 4)]!);
  }
  for (let i = 0; i < 46 * gestosc; i++) {
    const [x, z] = [(r() - 0.5) * 180, -76 + r() * 118];
    if (!wolne(x, z)) continue;
    const s = 1.1 + r() * 1.3;
    const k = p.drzewa[Math.floor(r() * p.drzewa.length)]!;
    b.dodaj(x, 0, z, s * 1.3, s * 0.8, s, k).dodaj(x + s * 0.5, 0, z + s * 0.25, s * 0.8, s * 0.55, s * 0.8, k).dodaj(x - 0.1, s * 0.7, z, s * 0.7, s * 0.4, s * 0.6, k);
  }
}

/** Rowery kibiców przy płocie i skrzynka z napojami. */
export function podPlotem(b: Bryly, r: () => number): void {
  const KOLORY = ['#c62828', '#1e5aa8', '#1f6b3a', '#e0912f', '#6a1b3a'];
  for (let i = 0; i < 7; i++) rower(b, -47 + i * 2.1 + r() * 0.5, -B - 7.2, KOLORY[i % 5]!);
  for (let i = 0; i < 4; i++) rower(b, 34 + i * 2.2 + r() * 0.5, -B - 7.2, KOLORY[(i + 2) % 5]!);
  for (const dx of [0, 0.9]) { b.dodaj(-30 + dx, 0, -B - 7, 0.8, 0.45, 0.55, '#c62828'); for (let j = 0; j < 3; j++) b.dodaj(-30.24 + dx + j * 0.24, 0.45, -B - 7, 0.13, 0.2, 0.13, '#5d3a1c'); }
}

/** Obiekt po `poziom` ukończonych rozbudowach. Zwraca miejsca dla kibiców. */
export function stadion(b: Bryly, r: () => number, poziom: number, barwy: readonly [string, string]): Miejsce[] {
  const m: Miejsce[] = [];
  bramka(b, 1);
  bramka(b, -1);
  for (const x of [-L, L]) for (const z of [-B, B]) b.dodaj(x, 0, z, 0.1, 1.5, 0.1, '#f4f4ee').dodaj(x + 0.3, 1.1, z, 0.6, 0.4, 0.05, '#f2c230');
  // Ławki rezerwowych po stronie kamery.
  for (const x of [-14, 14]) {
    b.dodaj(x, 0.35, B + 5.2, 7, 0.15, 0.6, DREWNO).dodaj(x, 0, B + 5.6, 7, 1.7, 0.12, poziom >= 3 ? '#9fc4cf' : DREWNO);
    if (poziom >= 3) b.dodaj(x, 1.7, B + 5, 7.2, 0.1, 1.5, '#9fc4cf');
  }

  // Ogrodzenie boiska: lina, potem barierki i bandy.
  const obwod = (co: (x: number, z: number, poprz: boolean) => void, krok: number, zapas: number): void => {
    for (let x = -L - zapas; x <= L + zapas; x += krok) for (const z of [-B - zapas, B + zapas]) co(x, z, true);
    for (let z = -B - zapas + krok; z < B + zapas; z += krok) for (const x of [-L - zapas, L + zapas]) co(x, z, false);
  };
  if (poziom < 2) {
    obwod((x, z) => { if (Math.abs(x) > 25 || z < 0) b.dodaj(x, 0, z, 0.14, 1.05, 0.14, DREWNO, 0, 0, (r() - 0.5) * 0.12); }, 4.2, 3.4);
    for (const z of [-B - 3.4, B + 3.4]) if (z < 0) b.dodaj(0, 0.85, z, 112, 0.07, 0.07, '#e9e2cc'); else for (const k of [-1, 1]) b.dodaj(k * 40.5, 0.85, z, 31, 0.07, 0.07, '#e9e2cc');
    for (const x of [-L - 3.4, L + 3.4]) b.dodaj(x, 0.85, 0, 0.07, 0.07, 75, '#e9e2cc');
  } else {
    const BANDY = poziom >= 5 ? ['#1e5aa8', '#f2c230', '#c62828', '#ffffff', '#1f6b3a'] : ['#e8e4d4', '#c9d3c2'];
    let i = 0;
    obwod((x, z, poprz) => { if (z < 0 || Math.abs(x) > 26 || !poprz) b.dodaj(x, 0, z, poprz ? 5.8 : 0.15, 0.9, poprz ? 0.15 : 5.8, BANDY[i++ % BANDY.length]!); }, 6, 3.4);
  }
  const siedziska = poziom >= 5 ? ([barwy[0], barwy[0], barwy[1]] as const) : null;
  const dach = poziom >= 6;
  if (poziom >= 1 && poziom < 5) {
    // Proste ławki po bokach, a od trybuny ona stoi pośrodku.
    for (let rzad = 0; rzad < 2; rzad++) for (let x = -46; x <= 46; x += 5.4) {
      if (poziom >= 2 && Math.abs(x) < 25) continue;
      if (poziom >= 3 && x > 28) continue;
      const z = -B - 5.6 - rzad * 1.9;
      b.dodaj(x, 0.42, z, 4.4, 0.12, 0.5, DREWNO).dodaj(x - 1.7, 0, z, 0.2, 0.42, 0.4, '#6b4a2f').dodaj(x + 1.7, 0, z, 0.2, 0.42, 0.4, '#6b4a2f');
      for (let j = 0; j < 4; j++) m.push({ x: x - 1.6 + j * 1.06, y: 0.14, z, obrot: 0, siedzi: true });
    }
  }
  if (poziom >= 2 && poziom < 5) trybuna(b, m, { strona: 'n', dl: 44, rzedy: 6, od: 5.5, siedziska: null, dach: false });
  if (poziom >= 5) trybuna(b, m, { strona: 'n', dl: 92, rzedy: poziom >= 7 ? 15 : 9, od: 5.5, siedziska, dach });
  if (poziom >= 5) trybuna(b, m, { strona: 's', dl: 92, rzedy: poziom >= 7 ? 11 : 6, od: 7.5, siedziska, dach });
  if (poziom >= 7) for (const strona of ['w', 'e'] as const) trybuna(b, m, { strona, dl: 62, rzedy: 11, od: 6.5, siedziska, dach });
  if (poziom >= 3) {
    // Szatnia: budynek klubowy przy północno-wschodnim narożniku.
    const [x, z] = poziom >= 5 ? [66, -B - 14] : [43, -B - 11];
    b.dodaj(x, 0, z, 18, 4.2, 7, '#ece6d6').dodaj(x, 4.2, z, 19, 0.5, 8, '#1f6b3a').dodaj(x - 4, 0, z + 3.55, 1.6, 2.6, 0.12, '#7a4a2b').dodaj(x + 4, 0, z + 3.55, 1.6, 2.6, 0.12, '#7a4a2b');
    for (const dx of [-7, 0, 7]) b.dodaj(x + dx, 1.6, z + 3.55, 1.5, 1.1, 0.1, '#a9cbd6');
    b.dodaj(x, 3.1, z + 3.6, 7, 0.8, 0.12, '#f2c230');
  }
  if (poziom >= 4) for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const [mx, mz] = [x * (L + (poziom >= 7 ? 9 : 6)), z * (B + (poziom >= 7 ? 9 : 7))];
    const h = poziom >= 6 ? 26 : 20;
    b.dodaj(mx, 0, mz, 0.7, h, 0.7, STAL).dodaj(mx, h, mz, 5, 2.6, 0.5, '#3d464d', Math.atan2(-mx, -mz));
    for (let i = 0; i < 8; i++) {
      const a = Math.atan2(-mx, -mz);
      const w = ((i % 4) - 1.5) * 1.15;
      b.dodaj(mx + Math.cos(a) * w + Math.sin(a) * 0.35, h + 0.3 + Math.floor(i / 4) * 1.15, mz - Math.sin(a) * w + Math.cos(a) * 0.35, 0.85, 0.85, 0.2, '#fffbe6', a);
    }
  }
  // Stojący przy linie: na niskim poziomie to główna widownia.
  if (poziom < 5) for (let i = 0; i < 170; i++) {
    const poln = r() < 0.72;
    const x = poln ? (r() - 0.5) * 104 : (r() < 0.5 ? -1 : 1) * (L + 4.5 + r() * 2);
    const z = poln ? -B - 4.3 - r() * (poziom ? 0.5 : 2.6) : (r() - 0.5) * 60;
    m.push({ x, y: 0, z, obrot: poln ? 0 : x < 0 ? Math.PI / 2 : -Math.PI / 2, siedzi: false });
  }
  return m;
}

/** Hałdy odgarniętego śniegu za linią boczną i bramkami. */
export function haldy(b: Bryly, r: () => number): void {
  for (let i = 0; i < 46; i++) {
    const bok = r() < 0.6;
    const x = bok ? (r() - 0.5) * 104 : (r() < 0.5 ? -1 : 1) * (L + 2.4);
    const z = bok ? (r() < 0.7 ? -B - 2 : B + 2.6) : (r() - 0.5) * 58;
    if (!bok && Math.abs(z) < 6) continue;
    const s = z < -B ? 0.7 + r() * 0.5 : 1 + r() * 1.6;
    b.dodaj(x, 0, z, s * 1.6, s * 0.3, s, '#e9eff3').dodaj(x + 0.2, s * 0.3, z, s, s * 0.22, s * 0.6, '#f7fafb');
  }
}

/** Plac budowy następnej rozbudowy: rusztowanie rośnie z postępem prac. */
export function budowa(b: Bryly, r: () => number, cel: number, postep: number): void {
  const [x0, z0] = cel === 3 ? [43, -B - 13] : cel === 7 ? [-L - 13, 0] : cel === 4 ? [-L - 8, -B - 8] : cel === 5 ? [30, -B - 12] : [0, -B - 13];
  const dl = cel === 7 ? 8 : cel === 4 ? 8 : 26;
  const pietra = 1 + Math.round(postep * (cel >= 4 ? 4 : 2));
  for (let p = 0; p < pietra; p++) {
    for (let x = -dl / 2; x <= dl / 2; x += 4) for (const z of [-1, 1]) b.dodaj(x0 + x, p * 2.2, z0 + z, 0.13, 2.2, 0.13, '#e0912f');
    b.dodaj(x0, (p + 1) * 2.2, z0, dl + 0.5, 0.14, 2.3, '#c59a62');
    b.dodaj(x0, p * 2.2 + 1.1, z0 + 1, dl, 0.09, 0.09, '#e0912f');
  }
  b.dodaj(x0, 0, z0 - 1.6, dl, Math.max(0.4, pietra * 2.2 * postep), 0.8, '#b5573c');
  // Stos cegieł, worki i betoniarka od strony boiska.
  const zx = cel === 7 ? 5 : 0;
  for (let i = 0; i < 24; i++) b.dodaj(x0 - 6 + (i % 4) * 0.75 + zx, Math.floor(i / 8) * 0.42, z0 + 4 + (Math.floor(i / 4) % 2) * 0.8, 0.7, 0.4, 0.7, r() < 0.5 ? '#b5573c' : '#a34a32');
  for (let i = 0; i < 5; i++) b.dodaj(x0 + 1 + i * 0.95 + zx, 0, z0 + 4.4, 0.85, 0.45, 1.2, '#d8d2c2');
  const bx = x0 + 9 + zx;
  b.dodaj(bx, 0.9, z0 + 4.5, 1.7, 1.7, 1.7, '#e0912f', 0.5, 0, 0.5).dodaj(bx, 0, z0 + 4.5, 1.9, 0.9, 1, STAL).dodaj(bx + 0.8, 2, z0 + 4.5, 0.9, 0.9, 0.9, '#8a8f8c', 0.5, 0, 0.5);
}
export const LICZBA_ROZBUDOW = ROZBUDOWY.length;

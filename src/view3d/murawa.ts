import { CanvasTexture, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { BOISKO } from '../config/transmisja.ts';
import type { StanMurawy } from '../sim/model/typy.ts';
import { kostka } from './bryly.ts';
import type { Pora } from './otoczenie.ts';

const [SZER, WYS] = [125, 88];
const PX = 16;

const LISCIE = ['#c9782a', '#d9a52f', '#a4552a', '#8a4a22'];

/** Murawa z liniami. Na niskim poziomie ma łaty błota i krzywe linie, wyżej równe pasy koszenia. `snieg` mówi, że biało jest dookoła płyty. */
export function murawa(poziom: number, trawa: string, stan: StanMurawy, pora: Pora, snieg: boolean): { siatka: Mesh; kaluze: [number, number, number, number][] } {
  const kaluze: [number, number, number, number][] = [];
  const c = document.createElement('canvas');
  c.width = SZER * PX;
  c.height = WYS * PX;
  const g = c.getContext('2d')!;
  const r = kostka(7);
  g.fillStyle = trawa;
  g.fillRect(0, 0, c.width, c.height);
  // Szum z dużych kwadratów pasuje do voxelowej reszty.
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,210,.05)' : 'rgba(0,30,0,.07)';
    const s = PX * (0.5 + Math.floor(r() * 3) * 0.5);
    g.fillRect(Math.floor(r() * SZER * 2) * PX * 0.5, Math.floor(r() * WYS * 2) * PX * 0.5, s, s);
  }
  if (poziom >= 2) {
    g.fillStyle = `rgba(255,255,220,${poziom >= 5 ? 0.12 : 0.07})`;
    for (let i = 0; i < 20; i += 2) g.fillRect((10 + i * 5.25) * PX, 10 * PX, 5.25 * PX, 68 * PX);
  }
  const srodek = (x: number, z: number): [number, number] => [(x + SZER / 2) * PX, (z + WYS / 2) * PX];
  const lata = (x: number, z: number, n: number, rozrzut: number): void => {
    for (let i = 0; i < n; i++) {
      const [px, pz] = srodek(x + (r() - 0.5) * rozrzut, z + (r() - 0.5) * rozrzut * 0.8);
      const s = PX * (1 + Math.floor(r() * 3)) * 0.5;
      g.fillStyle = r() < 0.6 ? 'rgba(122,92,52,.55)' : 'rgba(150,118,70,.45)';
      g.fillRect(Math.floor(px / 8) * 8, Math.floor(pz / 8) * 8, s * 2, s);
    }
  };
  const bloto = [260, 190, 120, 70, 40, 18, 8, 0][poziom]!;
  for (const x of [-49, 49]) lata(x, 0, bloto, 13);
  lata(0, 0, bloto * 0.6, 12);
  if (poziom < 3) for (let i = 0; i < 14 - poziom * 4; i++) lata((r() - 0.5) * 95, (r() - 0.5) * 60, 34, 6);
  if (stan === 'bloto') {
    // Najgorzej jest tam, gdzie biega najwięcej ludzi: środkiem i pod bramkami.
    for (let i = 0; i < 46; i++) lata((r() - 0.5) * 98, (r() + r() - 1) * 32, 60, 5 + r() * 9);
    for (const x of [-46, 0, 46]) lata(x, 0, 420, 17);
  }
  if (stan === 'bloto' || stan === 'mokra') {
    if (stan === 'mokra') { g.fillStyle = 'rgba(10,40,30,.13)'; g.fillRect(0, 0, c.width, c.height); }
    for (let i = 0; i < (stan === 'bloto' ? 26 : 9); i++) {
      const [px, pz] = srodek((r() - 0.5) * 100, (r() - 0.5) * 62);
      const w = 1.4 + r() * 2.6;
      const [kx, kz] = [Math.floor(px / 4) * 4, Math.floor(pz / 4) * 4];
      const fazy = [r() * 6, r() * 6, r() * 6] as const;
      // Kształt z klocków po ćwierć metra: elipsa z falującym brzegiem, a dookoła błotnisty rant.
      const promien = (a: number): number => 1 + 0.2 * Math.sin(a * 2 + fazy[0]) + 0.14 * Math.sin(a * 3 + fazy[1]) + 0.09 * Math.sin(a * 5 + fazy[2]);
      const zasieg = (dz: number, zapas: number): [number, number] | null => {
        let [od, doo] = [99, -99];
        for (let dx = -Math.ceil(w * 1.5); dx <= w * 1.5; dx += 0.25) if (Math.hypot(dx / w, dz / (w * 0.55)) < promien(Math.atan2(dz, dx)) + zapas) { od = Math.min(od, dx); doo = Math.max(doo, dx); }
        return od < doo ? [od, doo] : null;
      };
      for (const [zapas, kolor] of [[0.3, 'rgba(92,74,46,.5)'], [0.12, 'rgba(74,58,36,.7)'], [0, '']] as const) for (let dz = -Math.ceil(w); dz <= w; dz += 0.25) {
        const q = zasieg(dz, zapas);
        if (!q) continue;
        if (kolor) { g.fillStyle = kolor; g.fillRect(kx + q[0] * PX, kz + dz * PX, (q[1] - q[0]) * PX, 0.25 * PX); } else {
          g.fillStyle = '#7f929b';
          g.fillRect(kx + q[0] * PX, kz + dz * PX, (q[1] - q[0]) * PX, 0.25 * PX);
          kaluze.push([kx / PX - SZER / 2 + (q[0] + q[1]) / 2, kz / PX - WYS / 2 + dz + 0.125, q[1] - q[0], 0.25]);
        }
      }
    }
  }
  const pada = (kolor: () => string, n: number, bok: number, plyta: boolean): void => {
    for (let i = 0; i < n; i++) {
      const [x, z] = [(r() - 0.5) * SZER, (r() - 0.5) * WYS];
      if (!plyta && Math.abs(x) < BOISKO.dlugosc / 2 + 1 && Math.abs(z) < BOISKO.szerokosc / 2 + 1) continue;
      const [px, pz] = srodek(x, z);
      g.fillStyle = kolor();
      g.fillRect(Math.floor(px / 4) * 4, Math.floor(pz / 4) * 4, bok * PX, bok * PX);
    }
  };
  if (snieg) pada(() => (r() < 0.5 ? 'rgba(236,242,246,.85)' : 'rgba(214,224,232,.8)'), 16_000, 1.6, false);
  if (stan === 'snieg') {
    g.fillStyle = 'rgba(232,239,243,.9)';
    g.fillRect(0, 0, c.width, c.height);
    pada(() => (r() < 0.6 ? 'rgba(255,255,255,.5)' : 'rgba(176,194,206,.35)'), 5000, 1.2, true);
    // Wydeptane miejsca, spod których wychodzi trawa.
    for (const x of [-48, 0, 48]) for (let i = 0; i < 90; i++) { const [px, pz] = srodek(x + (r() - 0.5) * 14, (r() - 0.5) * 16); g.fillStyle = 'rgba(112,128,84,.4)'; g.fillRect(Math.floor(px / 8) * 8, Math.floor(pz / 8) * 8, PX, PX * 0.75); }
  } else if (pora === 'jesien' && !snieg) pada(() => LISCIE[Math.floor(r() * LISCIE.length)]!, 1500, 0.4, true);

  const drga = poziom === 0 ? 0.28 : poziom === 1 ? 0.14 : 0;
  g.strokeStyle = poziom === 0 ? 'rgba(245,245,235,.8)' : 'rgba(250,250,245,.95)';
  g.lineWidth = PX * 0.2;
  const linia = (...p: [number, number][]): void => {
    g.beginPath();
    p.forEach(([x, z], i) => {
      const [a, b] = srodek(x, z);
      if (i === 0) return g.moveTo(a, b);
      const [px, pz] = p[i - 1]!;
      const n = Math.max(1, Math.ceil(Math.hypot(x - px, z - pz) / 4));
      for (let j = 1; j <= n; j++) {
        const [q, w] = srodek(px + ((x - px) * j) / n + (r() - 0.5) * drga, pz + ((z - pz) * j) / n + (r() - 0.5) * drga);
        g.lineTo(q, w);
      }
    });
    g.stroke();
  };
  const luk = (x: number, z: number, prom: number, a: number, b: number): void => { const [p, q] = srodek(x, z); g.beginPath(); g.arc(p, q, prom * PX, a, b); g.stroke(); };
  const [L, B] = [BOISKO.dlugosc / 2, BOISKO.szerokosc / 2];
  const linie = (): void => {
    linia([-L, -B], [L, -B], [L, B], [-L, B], [-L, -B]);
    linia([0, -B], [0, B]);
    luk(0, 0, 9.15, 0, 7);
    for (const k of [-1, 1]) {
      linia([k * L, -20.16], [k * (L - 16.5), -20.16], [k * (L - 16.5), 20.16], [k * L, 20.16]);
      linia([k * L, -9.16], [k * (L - 5.5), -9.16], [k * (L - 5.5), 9.16], [k * L, 9.16]);
      const [px, pz] = srodek(k * (L - BOISKO.karny), 0);
      g.fillStyle = '#fff';
      g.fillRect(px - 3, pz - 3, 6, 6);
      const kat = Math.acos(5.5 / 9.15);
      if (k > 0) luk(L - 11, 0, 9.15, Math.PI - kat, Math.PI + kat); else luk(-L + 11, 0, 9.15, -kat, kat);
      for (const z of [-1, 1]) luk(k * L, z * B, 1, k > 0 ? (z > 0 ? Math.PI : Math.PI / 2) : z > 0 ? -Math.PI / 2 : 0, k > 0 ? (z > 0 ? 1.5 * Math.PI : Math.PI) : z > 0 ? 0 : Math.PI / 2);
    }
  };
  if (stan === 'snieg') {
    // Gospodarz odśnieżył tylko linie.
    const [kolor, grubosc] = [g.strokeStyle, g.lineWidth];
    g.strokeStyle = trawa;
    g.lineWidth = PX * 1.5;
    linie();
    g.strokeStyle = kolor;
    g.lineWidth = grubosc;
  }
  linie();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  const m = new Mesh(new PlaneGeometry(SZER, WYS), new MeshLambertMaterial({ map: t }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  m.receiveShadow = true;
  return { siatka: m, kaluze };
}

import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { CIALA, RAGDOLL, WIDOK } from '../../src/config/widok3d.ts';
import { OS } from '../../src/config/transmisja.ts';
import { interpoluj, klatkiFazy, LUDZI, NA_DRUZYNE, nowaOs } from '../../src/sim/match/os.ts';
import { krokMeczu, nowyMecz } from '../../src/sim/match/silnik.ts';
import { Ciala } from '../../src/view3d/ciala.ts';
import { Postacie, type Wyglad } from '../../src/view3d/postacie.ts';
import { podciecie, PRETY, PUNKT, PUNKTOW, Ragdoll } from '../../src/view3d/ragdoll.ts';
import { klubTestowy, strona } from '../pomoc/druzyny.ts';

const S = WIDOK.skalaLudzi;
const STOJI = [
  [-0.34, 1.38, 0], [0.34, 1.38, 0], [-0.14, 0.84, 0], [0.14, 0.84, 0], [-0.34, 1.12, 0], [0.34, 1.12, 0],
  [-0.34, 0.82, 0], [0.34, 0.82, 0], [-0.14, 0.48, 0], [0.14, 0.48, 0], [-0.14, 0.04, 0], [0.14, 0.04, 0], [0, 1.64, 0],
].flat().map((v) => v * S);

describe('ragdoll', () => {
  it('przewraca się, leży na murawie, nie rozciąga się i uspokaja', () => {
    for (let n = 0; n < 60; n++) {
      const kat = n * 0.7;
      const r = new Ragdoll(STOJI, podciecie(Math.cos(n) * 9, Math.sin(n) * 9, Math.cos(kat), Math.sin(kat), (n % 10) / 10));
      let najwyzej = 0;
      for (let t = 0; t < RAGDOLL.lezy; t += 1 / 60) {
        r.ruch(1 / 60);
        expect(r.p.every(Number.isFinite)).toBe(true);
        for (let i = 0; i < PUNKTOW; i++) { expect(r.p[i * 3 + 1]!).toBeGreaterThan(0); najwyzej = Math.max(najwyzej, r.p[i * 3 + 1]!); }
        for (const [a, b, d] of PRETY) {
          const q = Math.hypot(...[0, 1, 2].map((k) => r.p[a * 3 + k]! - r.p[b * 3 + k]!));
          expect(Math.abs(q / d - 1), `pręt ${a}-${b}, upadek ${n}`).toBeLessThan(0.2);
        }
      }
      expect(najwyzej).toBeLessThan(4.5);
      expect(r.p[PUNKT.glowa * 3 + 1]!, `głowa, upadek ${n}`).toBeLessThan(0.9 * S);
      expect(r.srodek(PUNKT.biodro)[1]).toBeLessThan(0.6 * S);
      const przed = Float64Array.from(r.p);
      r.ruch(0.1);
      expect(Math.max(...r.p.map((v, i) => Math.abs(v - przed[i]!)))).toBeLessThan(0.35);
    }
  });

  it('ten sam upadek wygląda tak samo przy 30, 60 i 240 klatkach na sekundę', () => {
    const upadek = (fps: number) => {
      const r = new Ragdoll(STOJI, podciecie(6, 2, 1, 0, 0.4));
      for (let i = 0; i < fps; i++) r.ruch(1 / fps);
      return r.srodek(PUNKT.biodro);
    };
    const wzor = upadek(60);
    for (const fps of [30, 240]) upadek(fps).forEach((v, k) => expect(v).toBeCloseTo(wzor[k]!, 1));
  });
});

describe('zderzenia', () => {
  it('biegnący na siebie mijają się bokiem i wracają na swoje miejsca', () => {
    const c = new Ciala(2, (i) => i);
    let chwianie = 0;
    for (let t = 0; t <= 4; t += 1 / 60) {
      const x = Math.min(10, t * 8);
      c.ruch([-5 + x, 0, 5 - x, 0], 1 / 60);
      expect(Math.hypot(c.x[0]! - c.x[1]!, c.z[0]! - c.z[1]!)).toBeGreaterThan(CIALA.odstep * 0.9);
      chwianie = Math.max(chwianie, c.chwianie[0]!);
    }
    expect(chwianie).toBeGreaterThan(0.5);
    expect(Math.hypot(c.x[0]! - 5, c.z[0]!)).toBeLessThan(0.05);
  });

  it('w meczach nikt się nie przenika ani nie przeskakuje, a zawodnik z piłką zostaje przy niej', () => {
    let [par, bliskich, surowych, najdalej, najszybciej, mial, ile, prowadzi, daleko] = [0, 0, 0, 0, 0, -1, 0, 0, 0];
    const cele = new Float32Array(LUDZI * 2);
    for (let i = 0; i < 3; i++) {
      const st = nowyMecz(i, 8, strona(klubTestowy(i, 41, 8, {}, 1), true), strona(klubTestowy(i + 500, 40, 8, {}, 2)));
      const os = nowaOs(i);
      const c = new Ciala(LUDZI, (k) => Math.floor(k / NA_DRUZYNE));
      while (!st.koniec) {
        const od = st.zdarzenia.length;
        const opis = krokMeczu(st)!;
        const f = klatkiFazy(os, st, opis, st.zdarzenia.slice(od));
        if (f.ciecie) c.zapomnij();
        for (let t = 0; t <= f.dlugosc; t += 1 / 30) {
          const [bx, , bz] = interpoluj(f, t, cele);
          let [przy, naj] = [-1, 2.2];
          for (let k = 0; k < LUDZI; k++) { const d = Math.hypot(cele[k * 2]! - bx, cele[k * 2 + 1]! - bz); if (d < naj) { naj = d; przy = k; } }
          c.podatnosc.fill(CIALA.podatnosc.zwykly);
          if (przy >= 0) c.podatnosc[przy] = CIALA.podatnosc.przyPilce;
          const [x0, z0] = [Float64Array.from(c.x), Float64Array.from(c.z)];
          c.ruch(cele, 1 / 30);
          ile = przy === mial ? ile + 1 : 0;
          mial = przy;
          // Tuż po przejęciu piłki zawodnik dopiero wraca na swoje miejsce, więc liczymy prowadzenie od 0,3 s.
          if (przy >= 0 && ile > 9) {
            const d = Math.hypot(c.x[przy]! - cele[przy * 2]!, c.z[przy]! - cele[przy * 2 + 1]!);
            prowadzi++;
            if (d > 0.5) daleko++;
            najdalej = Math.max(najdalej, d);
          }
          for (let a = 0; a < LUDZI; a++) {
            const krok = Math.hypot(c.x[a]! - x0[a]!, c.z[a]! - z0[a]!) * 30;
            if (krok > najszybciej) najszybciej = krok;
            for (let b = a + 1; b < LUDZI; b++) {
              if (Math.hypot(cele[a * 2]! - cele[b * 2]!, cele[a * 2 + 1]! - cele[b * 2 + 1]!) < CIALA.odstep * 0.8) surowych++;
              const d = Math.hypot(c.x[a]! - c.x[b]!, c.z[a]! - c.z[b]!);
              if (Number.isNaN(d)) continue;
              par++;
              if (d < CIALA.odstep * 0.8) bliskich++;
            }
          }
        }
      }
    }
    console.log(`przenikania bez kolizji ${surowych}, z kolizjami ${bliskich} na ${par} par; prowadzący ponad 0,5 m od osi: ${daleko} z ${prowadzi} klatek, najwyżej ${najdalej.toFixed(2)} m; najszybciej ${najszybciej.toFixed(1)} m/s`);
    expect(surowych).toBeGreaterThan(500);
    expect(bliskich).toBeLessThan(surowych * 0.02);
    expect(najdalej).toBeLessThan(0.5);
    expect(najszybciej).toBeLessThan(CIALA.najPredkosc + OS.bieg);
  }, 60_000);
});

describe('postać w upadku', () => {
  const w: Wyglad = { barwy: { koszulka: '#ffffff', dodatek: '#000000', spodenki: '#000000', wzor: 'gladkie' }, twarz: { skora: 0, wlosy: 0, fryzura: 'jez', zarost: 'brak', okulary: false, zmarszczki: false, piegi: false }, bramkarz: false };
  const klocki = (m: InstancedMesh) => Array.from({ length: m.count }, (_, j) => { const M = new Matrix4(); m.getMatrixAt(j, M); return new Vector3().setFromMatrixPosition(M); });

  it('przejście z biegu w upadek i z powrotem nie ma skoku, a na końcu zawodnik stoi', () => {
    const P = new Postacie([w], false);
    const dt = 1 / 60;
    let x = 0;
    let z = 0;
    for (let i = 0; i < 40; i++) { x += 7 * dt; P.ustaw(0, x, 0, dt, undefined, i * dt, 50, 0); }
    let stare = klocki(P.siatka);
    P.przewroc(0, 7, 0, 0, 1, 0.5);
    let [najwiekszy, lezal] = [0, false];
    for (let i = 0; i < 180; i++) {
      const m = P.fizyka(0, dt, []);
      if (m) [x, z] = m;
      P.ustaw(0, x, z, dt, undefined, i * dt, 50, 0);
      if (!P.upada(0)) break;
      const nowe = klocki(P.siatka);
      nowe.forEach((v, j) => { najwiekszy = Math.max(najwiekszy, v.distanceTo(stare[j]!)); });
      if (nowe[8]!.y < 1) lezal = true;
      stare = nowe;
    }
    expect(lezal).toBe(true);
    expect(najwiekszy).toBeLessThan(0.6);
    for (let i = 0; i < 60; i++) P.ustaw(0, x, z, dt, undefined, i * dt, 50, 0);
    expect(klocki(P.siatka)[8]!.y).toBeGreaterThan(1.5 * S);
    P.zwolnij();
  });
});

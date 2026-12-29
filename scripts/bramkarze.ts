/** Czy ręce bramkarza spotykają piłkę i czy piłka leci ciągłym łukiem: `node scripts/bramkarze.ts [mecze]`. */
import { BOISKO, OS } from '../src/config/transmisja.ts';
import { interpoluj, kierunek, klatkiFazy, LUDZI, nowaOs } from '../src/sim/match/os.ts';
import { krokMeczu, nowyMecz } from '../src/sim/match/silnik.ts';
import { Postacie, trwajacaAkcja, type Wyglad } from '../src/view3d/postacie.ts';
import { klubTestowy, strona } from '../tests/pomoc/druzyny.ts';

const mecze = Number(process.argv[2] ?? 12);
const wyglad: Wyglad = { barwy: { koszulka: '#ffffff', dodatek: '#000000', spodenki: '#000000', wzor: 'gladkie' }, twarz: { skora: 0, wlosy: 0, fryzura: 'jez', zarost: 'brak', okulary: false, zmarszczki: false, piegi: false }, bramkarz: false };
const D: Record<string, number[]> = {};
const licz: Record<string, number> = {};
const dodaj = (n: string, x: number) => (D[n] ??= []).push(x);
const plus = (n: string) => { licz[n] = (licz[n] ?? 0) + 1; };
for (let i = 0; i < mecze; i++) {
  const st = nowyMecz(i, 8, strona(klubTestowy(i, 41), true), strona(klubTestowy(i + 500, 40, 8, {}, 2)));
  const os = nowaOs(i);
  const P = new Postacie(Array.from({ length: LUDZI }, () => wyglad), false);
  while (!st.koniec) {
    const od = st.zdarzenia.length;
    const opis = krokMeczu(st)!;
    const f = klatkiFazy(os, st, opis, st.zdarzenia.slice(od));
    const k = kierunek(opis.druzyna, opis.drugaPolowa);
    if (opis.slupek) plus(opis.slupek);
    const l = new Float32Array(LUDZI * 2);
    let stara = interpoluj(f, 0, l);
    let naj = 0;
    for (let t = 1 / 60; t <= f.dlugosc; t += 1 / 60) { const p = interpoluj(f, t, l); naj = Math.max(naj, Math.hypot(p[0] - stara[0], p[2] - stara[2]) * 60); stara = p; if (p[1] < 0.19) plus('pod murawą'); }
    dodaj('największa prędkość piłki', naj);
    const a = f.akcje.find((q) => q.typ === 'interwencja');
    if (!a || a.wys === undefined) continue;
    P.zapomnij();
    let blisko = 99;
    for (let t = Math.max(0, a.t - 1.2); t <= Math.min(f.dlugosc, a.t + 0.5); t += 1 / 60) {
      const p = interpoluj(f, t, l);
      P.ustaw(a.kto, l[a.kto * 2]!, l[a.kto * 2 + 1]!, 1 / 60, trwajacaAkcja(f, t, a.kto), t, p[0], p[2]);
      const [x, y, z] = P.dlonie(a.kto);
      const d = Math.hypot(x - p[0], y - p[1] - 0.14, z - p[2]);
      if (process.argv[3] && opis.wynik === 'obrona' && Math.abs(t - a.t) < 1 / 120) console.log(a.lapie ? 'łapie' : 'rzut', 'kat', a.kat!.toFixed(2), 'wys', a.wys.toFixed(2), 'stopy', l[a.kto * 2 + 1]!.toFixed(2), 'dłonie', x.toFixed(2), y.toFixed(2), z.toFixed(2), 'piłka', p.map((q) => q.toFixed(2)).join(' '), 'x', l[a.kto * 2]!.toFixed(2));
      if (opis.wynik === 'obrona' ? Math.abs(t - a.t) < 1 / 120 : true) blisko = Math.min(blisko, d);
    }
    if (opis.wynik === 'gol' || opis.wynik === 'obrona') { dodaj(`${opis.wynik} ${a.lapie ? 'łapie' : 'rzut'}: dłonie od piłki`, blisko); dodaj('wyjście z linii przy strzale', BOISKO.dlugosc / 2 - f.klatki[Math.round((a.t) * OS.klatekNaSekunde)]!.ludzie[a.kto * 2]! * k); }
  }
}
for (const [n, x] of Object.entries(D)) { x.sort((a, b) => a - b); const q = (p: number) => x[Math.floor((x.length - 1) * p)]!.toFixed(2); console.log(`${n}: ${x.length} razy, 5% ${q(0.05)}, mediana ${q(0.5)}, 95% ${q(0.95)}, najwięcej ${q(1)}`); }
console.log(licz);

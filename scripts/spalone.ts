/** Ile podań na obrazie trafia do zawodnika na spalonym i jak często gwiżdże go sędzia: `node scripts/spalone.ts [mecze]`. */
import { BOISKO, OS } from '../src/config/transmisja.ts';
import { interpoluj, kierunek, klatkiFazy, LUDZI, NA_DRUZYNE, nowaOs } from '../src/sim/match/os.ts';
import { krokMeczu, nowyMecz } from '../src/sim/match/silnik.ts';
import { klubTestowy, strona } from '../tests/pomoc/druzyny.ts';

const mecze = Number(process.argv[2] ?? 60);
let [podan, zle, goli, golePoZlym, odgwizdane, pewne, faz, czas] = [0, 0, 0, 0, 0, 0, 0, 0];
const oIle: number[] = [];
for (let i = 0; i < mecze; i++) {
  const st = nowyMecz(i, 8, strona(klubTestowy(i, 41), true), strona(klubTestowy(i + 500, 40, 8, {}, 2)));
  const os = nowaOs(i);
  while (!st.koniec) {
    const od = st.zdarzenia.length;
    const opis = krokMeczu(st)!;
    const zd = st.zdarzenia.slice(od);
    const f = klatkiFazy(os, st, opis, zd);
    const k = kierunek(opis.druzyna, opis.drugaPolowa);
    faz++; czas += f.dlugosc;
    let ostatnie = 0;
    for (const a of f.akcje) if (a.do !== undefined && a.typ !== 'aut' && Math.floor(a.kto / NA_DRUZYNE) === opis.druzyna) {
      const l = new Float32Array(LUDZI * 2);
      const p = interpoluj(f, Math.round(a.t * OS.klatekNaSekunde) / OS.klatekNaSekunde, l);
      const rywale = Array.from({ length: NA_DRUZYNE }, (_, j) => l[((1 - opis.druzyna) * NA_DRUZYNE + j) * 2]! * k).filter((x) => !Number.isNaN(x)).sort((x, y) => y - x);
      ostatnie = l[a.do * 2]! * k - Math.max(0, p[0] * k, rywale[1] ?? -BOISKO.dlugosc);
      podan++;
      if (ostatnie > 0.05) { zle++; oIle.push(ostatnie); }
    }
    const gwizdek = zd.some((z) => (z.typ as string) === 'spalony');
    if (gwizdek) { odgwizdane++; if (ostatnie > 0.3) pewne++; }
    if (opis.wynik === 'gol') { goli++; if (ostatnie > 0.05) golePoZlym++; }
  }
}
oIle.sort((a, b) => a - b);
console.log(`podania: ${podan}, w tym do zawodnika na spalonym ${zle} (${(100 * zle / podan).toFixed(1)}%), mediana ${(oIle[oIle.length >> 1] ?? 0).toFixed(1)} m`);
console.log(`gole: ${goli}, po ostatnim podaniu ze spalonego ${golePoZlym} (${(100 * golePoZlym / goli).toFixed(1)}%)`);
console.log(`odgwizdane: ${(odgwizdane / mecze).toFixed(1)} na mecz, na obrazie naprawdę spalony ${pewne} z ${odgwizdane}`);
console.log(`średnia faza ${(czas / faz).toFixed(2)} s`);

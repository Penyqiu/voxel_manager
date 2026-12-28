/** Start gry, czas kolejki w workerze i rozmiar zapisu, na zbudowanej grze: `node scripts/pomiar-gry.ts [adres]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';

type Okno = { __gra: typeof useGra };
const b = await chromium.launch({ channel: 'msedge' });
const adres = process.argv[2] ?? 'http://localhost:4199';
const starty: number[] = [];
for (let i = 0; i < 3; i++) {
  const c = await b.newContext();
  const p = await c.newPage();
  const t = performance.now();
  await p.goto(adres);
  await p.getByRole('button', { name: 'Nowa gra' }).waitFor();
  starty.push(performance.now() - t);
  await c.close();
}
const p = await b.newPage();
await p.goto(adres);
const w = await p.evaluate(async () => {
  const g = (window as unknown as Okno).__gra;
  await g.getState().zacznij('pomiar', { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } });
  const ms: number[] = [];
  while (g.getState().stan!.sezon.rok === 1998) {
    const s = structuredClone(g.getState().stan!);
    s.zdarzenie = null; s.oferty = []; s.ekrany = [];
    const kolejka = s.sezon.mecze.filter((m) => m.wynik).length;
    g.setState({ stan: s });
    g.getState().zrob({ typ: 'automatycznySklad' });
    await g.getState().bezOgladania();
    if (g.getState().stan!.sezon.mecze.filter((m) => m.wynik).length > kolejka) ms.push(g.getState().msKolejki);
  }
  return { ms: ms.sort((a, z) => a - z), bajty: JSON.stringify(g.getState().stan).length };
});
console.log(`start do menu: ${starty.map((x) => Math.round(x)).join(', ')} ms`);
console.log(`kolejka 40 meczów w workerze, ${w.ms.length} kolejek: mediana ${Math.round(w.ms[w.ms.length >> 1]!)} ms, najdłuższa ${Math.round(w.ms.at(-1)!)} ms`);
console.log(`zapis po 1 sezonie: ${(w.bajty / 1e6).toFixed(2)} MB`);
await b.close();

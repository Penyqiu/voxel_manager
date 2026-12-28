/** Zrzuty raportu, zdarzenia, oferty i ekranów przełomowych: `node scripts/zrzuty-przelomy.ts [adres]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { EkranPrzelomowy } from '../src/sim/model/typy.ts';

type Okno = { __gra: typeof useGra };
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.goto(process.argv[2] ?? 'http://localhost:5199');
const zdjecie = async (n: string) => { await p.waitForTimeout(250); await p.screenshot({ path: `zrzuty/p-${n}.png` }); };
await p.evaluate(async () => {
  const g = (window as unknown as Okno).__gra;
  await g.getState().zacznij('przelomy', { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } });
  for (let i = 0; i < 9; i++) {
    const s = structuredClone(g.getState().stan!);
    s.samouczek = 99; s.zdarzenie = null; s.oferty = [];
    g.setState({ stan: s });
    g.getState().zrob({ typ: 'automatycznySklad' });
    await g.getState().bezOgladania();
  }
  g.getState().przejdz('raport');
});
await zdjecie('raport');
await p.evaluate(() => {
  const g = (window as unknown as Okno).__gra;
  const s = structuredClone(g.getState().stan!);
  s.zdarzenie = { id: 'ulewa' };
  s.oferty = [{ id: 1, zawodnik: s.kluby[s.klubGracza - 1]!.kadra[3]!, klub: 25, kwota: 1400 }];
  g.setState({ stan: s, ekran: 'klub' });
});
await zdjecie('zdarzenie');
for (const e of ['liga', 'finanse', 'transfery'] as const) {
  await p.evaluate((x) => (window as unknown as Okno).__gra.getState().przejdz(x), e);
  await zdjecie(e);
}
const w = { rok: 1998, klub: 'Piorun Dolne Górki', miejsce: 1, punkty: 41 };
for (const e of [
  { typ: 'awans', poziom: 7, ...w }, { typ: 'spadek', poziom: 8, ...w, miejsce: 9, punkty: 12 }, { typ: 'mistrzostwo', poziom: 1, ...w },
  { typ: 'zwolnienie', rok: 1999, klub: w.klub, poziom: 8, propozycje: [2, 3, 4] },
  { typ: 'bankructwo', rok: 1999, klub: w.klub, poziom: 8, saldo: -4200 }, { typ: 'rozwiazanie', rok: 1999, klub: w.klub, poziom: 8, saldo: -4200 },
] as EkranPrzelomowy[]) {
  await p.evaluate((x) => { const g = (window as unknown as Okno).__gra; g.setState({ stan: { ...g.getState().stan!, ekrany: [x] } }); }, e);
  await zdjecie(e.typ);
}
console.log(bledy.length ? bledy.join('\n').slice(0, 1500) : 'Konsola czysta.');
await b.close();

/** Zrzuty wyboru karnego i kamery za strzelcem: `node scripts/zrzuty-karne.ts [adres] [szerokość] [wysokość]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import { testowaGra } from './automat.ts';

const [, , adres = 'http://localhost:4299', szer = '1440', wys = '900'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, oprawa: false })));
await p.goto(adres);
const s = testowaGra('karny');
Object.assign(s, { samouczek: 99, zdarzenie: null, oferty: [] });
s.sezon.tydzien = 3;
await p.evaluate(async (stan) => { const g = (window as unknown as { __gra: typeof useGra }).__gra; g.setState({ stan, ekran: 'klub', mecz: null }); await g.getState().dalej(); }, s);
await p.waitForSelector('canvas');
for (const typ of ['karny', 'obrona'] as const) {
  // Prosto do rzutu karnego: silnik dostaje karnego dla wybranej strony.
  await p.evaluate((typ) => {
    const t = (window as unknown as { __gra: typeof useGra }).__gra.getState().mecz!;
    t.zMomentami = false; t.zAkcjami = false; t.zSzatnia = false; t.powtorki = false;
    const ja = t.strona;
    for (let i = 0; i < 400; i++) t.tik(0.05);
    if (t.rzut) t.wybierzRzut(0);
    t.stan.nastepna = { typ: 'karny', druzyna: typ === 'karny' ? ja : ja === 0 ? 1 : 0, kontra: 0 };
    for (let i = 0; i < 4000 && !t.rzut; i++) t.tik(0.02);
  }, typ);
  await p.locator('.rzut').waitFor({ timeout: 5000 });
  await p.waitForTimeout(300);
  await p.screenshot({ path: `zrzuty/karne-${szer}-${typ}.png` });
  await p.locator('.bramka button').nth(typ === 'karny' ? 0 : 2).click();
  const klatki: Buffer[] = [];
  // Zdjęcie w chwili, gdy piłka leci.
  await p.waitForFunction(() => { const t = (window as unknown as { __gra: typeof useGra }).__gra.getState().mecz!; const w = t.widok(); const a = w.os?.akcje.find((x) => x.typ === 'strzal'); if (a && w.os?.zza && w.t >= a.t + 0.25) { t.pauza = true; return true; } return false; }, null, { polling: 'raf', timeout: 20_000 });
  await p.waitForTimeout(150);
  klatki.push(await p.screenshot({ path: `zrzuty/karne-${szer}-${typ}-lot.png` }));
  console.log(typ, await p.evaluate(() => { const t = (window as unknown as { __gra: typeof useGra }).__gra.getState().mecz!; const o = t.stan.ostatnia!; t.pauza = false; return JSON.stringify([o.wynik, o.rzut]); }));
}
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Konsola czysta.');

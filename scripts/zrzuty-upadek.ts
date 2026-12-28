/** Zrzuty kolejnych chwil fauli: podcięcie, lot, leżenie, wstawanie. `node scripts/zrzuty-upadek.ts [adres] [ile fauli]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';

type Okno = { __gra: typeof useGra };
const [, , ADRES = 'http://localhost:5199', ILE = '2'] = process.argv;
const CHWILE = [-0.1, 0.12, 0.3, 0.6, 1.2, 1.75];
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist', '--window-size=1460,1000'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ wazne: false, glosnosc: 0 })));
await p.goto(ADRES);
await p.evaluate(async () => {
  const g = (window as unknown as Okno).__gra;
  await g.getState().zacznij('upadek', { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } });
  const s = structuredClone(g.getState().stan!);
  s.sezon.tydzien = 3; s.samouczek = 99; s.zdarzenie = null; s.oferty = [];
  g.setState({ stan: s });
  await g.getState().dalej();
});
await p.waitForSelector('canvas');
for (let f = 0; f < Number(ILE); f++) {
  for (const [nr, chwila] of CHWILE.entries()) {
    const jest = await p.evaluate(async ([ch, pierwsza]) => {
      const t = (window as unknown as Okno).__gra.getState().mecz!;
      t.pauza = false;
      for (let i = 0; i < 6000 && !t.koniec; i++) {
        const w = t.widok();
        const a = w.os?.akcje.find((x) => x.typ === 'upadek');
        // Fazy bez faulu lecą szybciej, sam faul w zwykłym tempie.
        t.predkosc = a ? 1 : 4;
        if (a && w.t >= a.t + ch! && (!pierwsza || w.t < a.t)) { t.pauza = true; return true; }
        await new Promise(requestAnimationFrame);
      }
      return false;
    }, [chwila, nr === 0 ? 1 : 0]);
    if (!jest) break;
    await p.waitForTimeout(60);
    await p.screenshot({ path: `zrzuty/u${f}-${nr}.png`, clip: { x: 0, y: 60, width: 1040, height: 720 } });
  }
  await p.evaluate(async () => { const t = (window as unknown as Okno).__gra.getState().mecz!; t.pauza = false; const o = t.widok().os; while (t.widok().os === o) await new Promise(requestAnimationFrame); });
}
console.log(bledy.length ? bledy.join('\n').slice(0, 1500) : 'Konsola czysta.');
await b.close();

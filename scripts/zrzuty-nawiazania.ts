/** Zrzuty nawiązań i afery: `node scripts/zrzuty-nawiazania.ts [adres]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';

type Okno = { __gra: typeof useGra };
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.goto(process.argv[2] ?? 'http://localhost:4299');
await p.evaluate(async () => {
  await (window as unknown as Okno).__gra.getState().zacznij('nawiazania', { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } });
});
for (const [id, rok] of [['golibroda', 1998], ['sledztwo', 2000], ['pluskwa', 1999], ['kuzyn', 2003]] as const) {
  await p.evaluate(([i, r]) => {
    const g = (window as unknown as Okno).__gra;
    const s = structuredClone(g.getState().stan!);
    s.sezon.rok = r; s.sezon.tydzien = 5; s.samouczek = 99; s.oferty = []; s.zdarzenie = { id: i };
    s.afera.slady = i === 'sledztwo' ? 2 : 0;
    g.setState({ stan: s, ekran: 'klub', komunikat: null });
  }, [id, rok] as const);
  await p.waitForTimeout(150);
  await p.screenshot({ path: `zrzuty/nawiazania-${id}.png` });
}
await p.locator('.wybory button').first().click();
await p.evaluate(() => {
  const g = (window as unknown as Okno).__gra;
  const s = structuredClone(g.getState().stan!);
  s.sezon.kara = 3;
  g.setState({ stan: s, ekran: 'liga', komunikat: null });
});
await p.waitForTimeout(150);
await p.screenshot({ path: 'zrzuty/nawiazania-liga.png' });
console.log(bledy.length ? bledy.join('\n') : 'Konsola czysta.');
await b.close();

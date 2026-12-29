/** Tło menu głównego z własnego meczu 3D przy światłach: `node scripts/tlo-menu.ts [adres]`. Zapisuje `public/tlo.webp`. */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import { oprawaMeczu } from '../src/state/widokMeczu.ts';
import { testowaGra } from './automat.ts';

const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist', '--window-size=1940,1180'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ wazne: false, glosnosc: 0 })));
await p.goto(process.argv[2] ?? 'http://localhost:4299');
const s = testowaGra('tlo');
Object.assign(s, { samouczek: 99, zdarzenie: null, oferty: [] });
s.kluby[s.klubGracza - 1]!.stadion = 7;
for (let t = 3; t < 12; t++) {
  s.sezon.tydzien = t;
  const m = s.sezon.mecze.find((x) => x.kolejka === t - 2 && (x.dom === s.klubGracza || x.gosc === s.klubGracza))!;
  if (m.gosc === s.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom];
  if (oprawaMeczu(s, m).swiatlo === 'wieczor' && oprawaMeczu(s, m).pogoda !== 'mgla') break;
}
await p.evaluate(async (stan) => { const g = (window as unknown as { __gra: typeof useGra }).__gra; g.setState({ stan, ekran: 'klub', mecz: null }); await g.getState().dalej(); }, s);
await p.waitForSelector('canvas');
await p.addStyleTag({ content: '.mecz { display: block !important; } .ekran-meczu { height: 100vh; } .ekran-meczu > :not(canvas, :has(canvas)), .bok-meczu { display: none !important; }' });
await p.waitForTimeout(6000);
const png = (await p.screenshot()).toString('base64');
const webp = await p.evaluate(async (d) => {
  const o = new Image(); o.src = `data:image/png;base64,${d}`; await o.decode();
  const c = document.createElement('canvas'); c.width = 1600; c.height = 900;
  c.getContext('2d')!.drawImage(o, 0, 0, 1600, 900);
  return c.toDataURL('image/webp', 0.72).split(',')[1]!;
}, png);
writeFileSync('public/tlo.webp', Buffer.from(webp, 'base64'));
await b.close();

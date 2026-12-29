/** Szatnia w czterech standardach i ceremonie po sezonie: `node scripts/zrzuty-szatni.ts [adres] [szerokość] [wysokość]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { EkranPrzelomowy } from '../src/sim/model/typy.ts';
import { pelnaNazwa } from '../src/sim/stan.ts';
import { testowaGra } from './automat.ts';

type Okno = { __gra: typeof useGra };
const [, , adres = 'http://localhost:5199', szer = '1440', wys = '900'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0 })));
await p.goto(adres);
const s = testowaGra('szatnia');
Object.assign(s, { samouczek: 99, zdarzenie: null, oferty: [] });
const k = s.kluby[s.klubGracza - 1]!;
const klub = pelnaNazwa(k);
const pokaz = (ekrany: EkranPrzelomowy[] = []) => p.evaluate((stan) => (window as unknown as Okno).__gra.setState({ stan, ekran: 'sztab', mecz: null }), { ...structuredClone(s), ekrany });
const etapy = [
  [8, () => undefined], [6, () => { s.puchary = [{ rok: 1999, klub }]; s.gadzety[k.id] = [{ co: 'grill', zepsuty: false }, { co: 'glosnik', zepsuty: false }]; }],
  [4, () => { s.pucharyHali = [{ rok: 2001, klub }]; s.gadzety[k.id]!.push({ co: 'stol', zepsuty: false }, { co: 'ekspres', zepsuty: true }); s.wies.stopien = 3; }],
  [1, () => { s.pucharyEuropy = [{ rok: 2010, klub, typ: 'mistrzow' as never }]; s.kariera = [2004, 2007, 2010].map((rok) => ({ rok, klub, poziom: 1, miejsce: 1, punkty: 50, wydarzenie: 'mistrzostwo' })); s.gadzety[k.id]!.push({ co: 'autokar', zepsuty: false }); s.wies.stopien = 5; }],
] as const;
const w = { rok: 1998, klub, miejsce: 1, punkty: 41 };
for (const [poziom, zmiana] of etapy) {
  k.poziom = poziom;
  zmiana();
  await pokaz();
  await p.waitForSelector('.szatnia3d canvas');
  await p.waitForTimeout(900);
  await p.locator('.widok-szatni').screenshot({ path: `zrzuty/szatnia-${szer}-${poziom}.png` });
  await pokaz([poziom === 1 ? { typ: 'mistrzostwo', poziom: 1, ...w } : { typ: 'awans', poziom: 7, ...w }] as EkranPrzelomowy[]);
  await p.waitForSelector('.ceremonia canvas');
  for (const [i, ms] of [[0, 3500], [1, 13_000]] as const) if (!i || poziom === 1) { await p.waitForTimeout(ms); await p.screenshot({ path: `zrzuty/ceremonia-${szer}-${poziom}-${i}.png` }); }
}
console.log(bledy.length ? bledy.join('\n').slice(0, 1500) : 'Konsola czysta.');
await b.close();

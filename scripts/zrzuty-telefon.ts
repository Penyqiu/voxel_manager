/** Zrzuty wszystkich ekranów na telefonie i lista elementów wystających poza szerokość: `node scripts/zrzuty-telefon.ts [adres] [szerokość] [wysokość]`. */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { Ekran } from '../src/state/krok.ts';
import { rozsadny, testowaGra, zamknijEkrany } from './automat.ts';
import { nowyRng } from '../src/sim/rng/rng.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';

const [, , adres = 'http://localhost:4299', szer = '375', wys = '740'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const k = await b.newContext({ viewport: { width: +szer, height: +wys }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 });
const p = await k.newPage();
p.setDefaultTimeout(8000);
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = async (n: string, calosc = true) => {
  await p.waitForTimeout(150);
  const poza = await p.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const przewija = (x: Element): boolean => { for (let e: Element | null = x; e; e = e.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(e).overflowX)) return true; return false; };
    return [document.documentElement.scrollWidth > w ? `strona ma ${document.documentElement.scrollWidth} px` : '', ...[...document.querySelectorAll('body *')].filter((x) => x.getBoundingClientRect().right > w + 1 && !przewija(x)).slice(0, 4).map((x) => `${x.tagName}.${x.getAttribute('class')}`)].filter(Boolean);
  });
  if (poza.length) bledy.push(`${n}: ${poza.join(', ')}`);
  await p.screenshot({ path: `zrzuty/tel-${szer}-${n}.png`, fullPage: calosc });
};
await p.goto(adres);
await zdjecie('menu');
await p.getByRole('button', { name: 'Nowa gra' }).tap();
await zdjecie('nowa');
await p.getByRole('button', { name: 'Zacznij karierę' }).tap();
await p.waitForSelector('.powloka');
await zdjecie('start');
const s = testowaGra('telefon');
s.samouczek = 99;
for (let i = 0; i < 10; i++) { rozsadny(s, nowyRng(i)); zastosujAkcje(s, { typ: 'rozegrajKolejke' }); if (i < 9) zamknijEkrany(s, nowyRng(i)); }
const pokaz = (e: Ekran) => p.evaluate(([stan, ekran]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan, ekran, komunikat: null, mecz: null }); scrollTo(0, 0); }, [s, e] as const);
for (const e of ['klub', 'kadra', 'taktyka', 'trening', 'juniorzy', 'liga', 'transfery', 'finanse', 'stadion', 'sztab', 'trener', 'historia', 'raport', 'zapisy', 'ustawienia'] as const) { await pokaz(e); if (e === 'stadion') { await p.waitForSelector('canvas'); await p.waitForTimeout(500); } await zdjecie(e); }
await p.getByRole('button', { name: 'Więcej' }).tap();
await zdjecie('wiecej', false);
await p.getByRole('button', { name: 'Zwiń' }).tap();
s.zdarzenie = null; s.oferty = [];
await pokaz('klub');
await p.locator('.dalej button').tap();
await p.waitForSelector('canvas');
await p.waitForTimeout(900);
await zdjecie('mecz', false);
await p.getByRole('button', { name: 'Zmiany i taktyka' }).tap();
await zdjecie('mecz-trener', false);
// Plansze po pięć ekranów, żeby obejrzeć całość na kilku obrazkach.
const plansza = await b.newPage({ viewport: { width: 5 * 400, height: 1400 } });
const EKRANY = ['menu', 'nowa', 'start', 'klub', 'kadra', 'taktyka', 'trening', 'juniorzy', 'liga', 'transfery', 'finanse', 'stadion', 'sztab', 'trener', 'historia', 'raport', 'ustawienia', 'wiecej', 'mecz', 'mecz-trener'];
if (+szer < 500) for (let i = 0; i < EKRANY.length; i += 5) {
  const obrazy = EKRANY.slice(i, i + 5).map((n) => `<div style="width:390px;height:1400px;overflow:hidden"><img width="390" src="data:image/png;base64,${readFileSync(`zrzuty/tel-${szer}-${n}.png`).toString('base64')}"></div>`);
  await plansza.setContent(`<body style="margin:0;display:flex;gap:10px;background:#888">${obrazy.join('')}`);
  await plansza.screenshot({ path: `zrzuty/tel-plansza-${i / 5 + 1}.png` });
}
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Nic nie wystaje, konsola czysta.');

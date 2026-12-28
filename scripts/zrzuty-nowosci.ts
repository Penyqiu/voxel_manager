/** Zrzuty szatni, okrzyków, karnych, pucharu, juniorów i rozwoju trenera: `node scripts/zrzuty-nowosci.ts [adres]`. */
import { chromium, type Page } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';

declare global { interface Window { __gra: typeof useGra } }

const ADRES = process.argv[2] ?? 'http://localhost:5199';
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p: Page = await b.newPage({ viewport: { width: 1280, height: 800 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = (n: string) => p.screenshot({ path: `zrzuty/nowe-${n}.png` });
const menu = async (n: string) => { await p.locator('.menu-boczne').getByRole('button', { name: n }).click(); await p.waitForTimeout(150); };

await p.goto(ADRES);
await p.getByRole('button', { name: 'Nowa gra' }).click();
await p.getByText('Ustawienia zaawansowane').click();
await p.getByLabel('Seed świata').fill('nowosci');
await p.getByRole('button', { name: 'Zacznij karierę' }).click();
await p.waitForSelector('.powloka');
/** Tydzień pierwszej rundy pucharu z parą, w której po 90 minutach jest remis. */
await p.evaluate(() => {
  const s = structuredClone(window.__gra.getState().stan!);
  s.sezon.tydzien = 12; s.zdarzenie = null; s.oferty = []; s.samouczek = 99; s.trener.punkty = 1; s.trener.umiejetnosci = ['oko'];
  window.__gra.setState({ stan: s });
});
await zdjecie('klub');
for (const e of ['Kadra', 'Juniorzy', 'Trener']) { await menu(e); await zdjecie(e.toLowerCase()); }
await menu('Liga');
await p.getByRole('button', { name: 'Puchar gminny' }).click();
await zdjecie('puchar');
let karne = false;
for (let i = 0; i < 40 && !karne; i++) {
  await p.evaluate((nr) => { const s = structuredClone(window.__gra.getState().stan!); s.seed = `karne${nr}`; window.__gra.setState({ stan: s, mecz: null, ekran: 'klub' }); }, i);
  await p.evaluate(() => window.__gra.getState().dalej());
  karne = await p.evaluate(() => {
    const t = window.__gra.getState().mecz!;
    for (let j = 0; j < 9000 && !t.szatnia; j++) t.tik(1);
    return t.szatnia;
  });
  if (i === 0) { await p.waitForSelector('canvas'); await p.waitForTimeout(1500); await zdjecie('szatnia'); }
  karne = await p.evaluate(() => {
    const t = window.__gra.getState().mecz!;
    t.wyjdzZSzatni('ostra');
    t.zdecyduj({ okrzyk: 'naprzod' });
    t.powtorki = false;
    for (let j = 0; j < 20000 && !t.koniec && !t.karne; j++) t.tik(0.5);
    return t.karne !== null;
  });
}
console.log(karne ? 'Seria karnych znaleziona.' : 'Nie trafiła się seria karnych.');
await p.waitForSelector('canvas');
for (let i = 1; i <= 3; i++) { await p.waitForTimeout(2200); await zdjecie(`karne-${i}`); }
await p.getByRole('button', { name: 'Przewiń do końca' }).click();
await p.getByRole('button', { name: 'Zobacz raport' }).click();
await p.waitForSelector('.raport');
await zdjecie('raport');
console.log(bledy.length ? `Konsola:\n${bledy.join('\n')}` : 'Konsola czysta.');
await b.close();

/** Zrzuty ekranów z działającej gry: `node scripts/zrzuty.ts [adres]`. Trafiają do `zrzuty/`, poza repozytorium. */
import { chromium, type Page } from '@playwright/test';

const ADRES = process.argv[2] ?? 'http://localhost:5199';
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p: Page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = (n: string) => p.screenshot({ path: `zrzuty/${n}.png` });

await p.goto(ADRES);
await zdjecie('01-menu');
await p.getByRole('button', { name: 'Nowa gra' }).click();
await zdjecie('02-nowa');
await p.getByText('Ustawienia zaawansowane').click();
await p.getByLabel('Seed świata').fill('zrzuty');
await p.getByRole('button', { name: 'Zacznij karierę' }).click();
await p.waitForSelector('.powloka');
await zdjecie('03-klub');
let i = 4;
for (const e of ['Kadra', 'Taktyka', 'Trening', 'Juniorzy', 'Liga', 'Transfery', 'Finanse', 'Stadion', 'Trener', 'Historia', 'Zapisy', 'Ustawienia']) {
  await p.locator('.menu-boczne').getByRole('button', { name: e, exact: false }).first().click();
  await p.waitForTimeout(e === 'Stadion' ? 2500 : 150);
  await zdjecie(`${String(i++).padStart(2, '0')}-${e.toLowerCase()}`);
}
console.log(bledy.length ? `Konsola:\n${bledy.join('\n')}` : 'Konsola czysta.');
await b.close();

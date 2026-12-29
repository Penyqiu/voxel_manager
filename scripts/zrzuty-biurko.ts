/** Zrzuty wszystkich ekranów na komputerze i lista paneli, które się nie mieszczą: `node scripts/zrzuty-biurko.ts [adres] [szerokość] [wysokość]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { Ekran } from '../src/state/krok.ts';
import { rozsadny, testowaGra, zamknijEkrany } from './automat.ts';
import { nowyRng } from '../src/sim/rng/rng.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';

const [, , adres = 'http://localhost:4299', szer = '1440', wys = '900'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
p.setDefaultTimeout(8000);
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = async (n: string) => { await p.waitForTimeout(200); await p.screenshot({ path: `zrzuty/biurko-${n}.png` }); };
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0 })));
await p.goto(adres);
await zdjecie('menu');
await p.getByRole('button', { name: 'Nowa gra' }).click();
await zdjecie('nowa');
await p.getByRole('button', { name: 'Zacznij karierę' }).click();
await p.waitForSelector('.powloka');
await zdjecie('start');
const s = testowaGra('telefon');
s.samouczek = 99;
for (let i = 0; i < 10; i++) { rozsadny(s, nowyRng(i)); zastosujAkcje(s, { typ: 'rozegrajKolejke' }); if (i < 9) zamknijEkrany(s, nowyRng(i)); }
const pokaz = (e: Ekran) => p.evaluate(([stan, ekran]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan, ekran, komunikat: null, mecz: null }); scrollTo(0, 0); }, [s, e] as const);
for (const e of ['klub', 'kadra', 'taktyka', 'trening', 'juniorzy', 'liga', 'transfery', 'finanse', 'stadion', 'sztab', 'trener', 'historia', 'raport', 'zapisy', 'ustawienia'] as const) {
  await pokaz(e);
  if (e === 'stadion') { await p.waitForSelector('canvas'); await p.waitForTimeout(500); }
  await zdjecie(e);
  const zle = await p.evaluate(() => [...document.querySelectorAll('main .panel, main .tabela')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className));
  if (zle.length) bledy.push(`${e}: ${zle.join(', ')}`);
}
await pokaz('kadra');
await p.locator('td .link').nth(8).click();
await p.waitForTimeout(1500);
await zdjecie('karta');
await p.keyboard.press('Escape');
s.zdarzenie = null; s.oferty = [];
await pokaz('klub');
await p.locator('.dalej button').click();
await p.waitForSelector('canvas');
await p.waitForTimeout(1200);
await zdjecie('mecz');
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Wszystko się mieści, konsola czysta.');

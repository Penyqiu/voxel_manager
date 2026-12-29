/** Zrzuty szatni, wsi i turnieju w hali: `node scripts/zrzuty-okolicy.ts [adres] [szerokość] [wysokość]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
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
const zdjecie = async (n: string) => { await p.screenshot({ path: `zrzuty/okolica-${szer}-${n}.png` }); };
const miesci = async (n: string) => {
  const zle = await p.evaluate(() => [...document.querySelectorAll('main .panel, main .tabela')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className));
  if (zle.length || await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) bledy.push(`${n}: ${zle.join(', ') || 'strona'}`);
};
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, licznikFps: true })));
await p.goto(adres);
const s = testowaGra('okolica');
s.samouczek = 99;
const pokaz = async (x: StanGry, ekran: string) => { await p.evaluate(([stan, e]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan, ekran: e as 'klub', komunikat: null, mecz: null }); scrollTo(0, 0); }, [x, ekran] as const); await p.waitForTimeout(250); };
for (let i = 0; s.sezon.tydzien < 14; i++) { rozsadny(s, nowyRng(i)); zastosujAkcje(s, { typ: 'rozegrajKolejke' }); zamknijEkrany(s, nowyRng(i)); }
s.zdarzenie = null; s.oferty = []; s.ofertaPracy = null;
s.gadzety = { [s.klubGracza]: [{ co: 'grill', zepsuty: false }, { co: 'glosnik', zepsuty: true }] };
await pokaz(s, 'sztab'); await zdjecie('szatnia'); await miesci('szatnia');
await p.locator('.gadzety').scrollIntoViewIfNeeded(); await zdjecie('gadzety');
for (const [n, wies, tydzien] of [['0', { stopien: 0, gasnie: false }, 5], ['5', { stopien: 5, gasnie: false }, 5], ['5-gasnie', { stopien: 5, gasnie: true }, 20]] as const) {
  const x = structuredClone(s);
  x.wies = wies; x.sezon.tydzien = tydzien; x.zdarzenie = null;
  await pokaz(x, 'stadion'); await p.waitForSelector('canvas'); await p.waitForTimeout(700); await p.locator('.widok-stadionu').screenshot({ path: `zrzuty/okolica-${szer}-wies-${n}.png` });
  if (n === '5') {
    // Mecz u siebie, żeby wieś było widać z kamery telewizyjnej.
    for (const m of x.sezon.mecze) if (m.kolejka === tydzien - 2) { m.wynik = null; if (m.gosc === x.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom]; }
    await pokaz(x, 'klub'); await p.locator('.wies').scrollIntoViewIfNeeded(); await zdjecie('klub-wies'); await miesci('klub');
    await p.evaluate(() => (window as unknown as { __gra: typeof useGra }).__gra.getState().dalej());
    await p.waitForSelector('canvas'); await p.waitForTimeout(1500); await zdjecie('mecz-wies');
  }
}
s.hala = null; s.sezon.tydzien = 14;
await pokaz(s, 'klub'); await p.locator('.zaproszenie').scrollIntoViewIfNeeded(); await zdjecie('zaproszenie'); await miesci('zaproszenie');
await p.getByRole('button', { name: 'Zgłoś drużynę' }).click();
await p.waitForSelector('.hala'); await zdjecie('przygotowanie'); await miesci('przygotowanie');
await p.getByRole('button', { name: 'Gramy' }).click();
await p.waitForSelector('canvas'); await p.waitForTimeout(1200); await zdjecie('gra1'); await miesci('gra');
for (let i = 2; i < 5; i++) { await p.waitForTimeout(2600); await zdjecie(`gra${i}`); }
await p.getByRole('button', { name: 'Pomiń do końca' }).click();
for (let i = 0; i < 6; i++) { const g = p.getByRole('button', { name: 'Rozegraj bez oglądania' }); if (!(await g.count())) break; await g.click(); await p.waitForTimeout(150); }
await zdjecie('koniec'); await miesci('koniec');
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Wszystko się mieści, konsola czysta.');

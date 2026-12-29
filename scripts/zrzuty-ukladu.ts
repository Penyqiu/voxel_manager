/** Wszystkie ekrany w środku sezonu i liczba okienek na każdym: `node scripts/zrzuty-ukladu.ts [adres] [szerokość] [wysokość] [przedrostek]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
import { rozsadny, testowaGra, zamknijEkrany } from './automat.ts';
import { nowyRng } from '../src/sim/rng/rng.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';

const [, , adres = 'http://localhost:4299', szer = '1440', wys = '900', nazwa = 'uklad'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, animacje: false })));
await p.goto(adres);
const s = testowaGra('uklad');
s.samouczek = 99; s.odsloniete = true;
for (let i = 0; s.sezon.tydzien < 9; i++) { rozsadny(s, nowyRng(i)); zastosujAkcje(s, { typ: 'rozegrajKolejke' }); zamknijEkrany(s, nowyRng(i)); }
const pokaz = async (x: StanGry, ekran: string) => {
  await p.evaluate(([stan, e]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan, ekran: e as 'klub', komunikat: null, mecz: null }); scrollTo(0, 0); }, [x, ekran] as const);
  await p.waitForTimeout(450);
  const podstrony = p.locator('.podstrony button');
  for (let i = 0, ile = Math.max(1, await podstrony.count()); i < ile; i++) {
    let n = '';
    if (await podstrony.count()) { await podstrony.nth(i).click(); n = await podstrony.nth(i).innerText(); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(n === 'Szatnia' && ekran === 'sztab' ? 1500 : 150); }
    const w = await p.evaluate(() => ({ panele: document.querySelectorAll('main .panel').length, przyciski: [...document.querySelectorAll('main button')].filter((q) => (q as HTMLElement).offsetParent).length, wysokosc: document.documentElement.scrollHeight, slow: (document.querySelector('main') as HTMLElement).innerText.split(/\s+/).length, szeroko: document.documentElement.scrollWidth > innerWidth }));
    if (w.szeroko) bledy.push(`${ekran}: strona szersza niż ekran`);
    console.log(`${ekran}${n ? `/${n}` : ''}`.padEnd(28), `okienka ${w.panele}, przyciski ${w.przyciski}, wysokość ${w.wysokosc}, słowa ${w.slow}`);
    await p.screenshot({ path: `zrzuty/${nazwa}-${szer}-${ekran}${n ? `-${i}` : ''}.png`, fullPage: true });
  }
};
for (const e of ['klub', 'kadra', 'taktyka', 'trening', 'juniorzy', 'liga', 'transfery', 'finanse', 'stadion', 'sztab', 'trener', 'historia', 'raport']) await pokaz(s, e);
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Konsola czysta, nic nie wystaje.');

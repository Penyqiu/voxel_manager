/** Zrzuty wyborów, stołu, rezerw, organizacji, ławki i analizy: `node scripts/zrzuty-zarzadu.ts [adres] [szerokość] [wysokość]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { Ekran } from '../src/state/krok.ts';
import { przegrany } from '../src/sim/club/analiza.ts';
import { oglosWybory, wyborySezon } from '../src/sim/club/prezes.ts';
import { nowyRng } from '../src/sim/rng/rng.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
import { meczGracza } from '../src/sim/season/tydzien.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';
import { rozsadny, testowaGra, zamknijEkrany } from './automat.ts';

const [, , adres = 'http://localhost:4299', szer = '1440', wys = '900'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
p.setDefaultTimeout(8000);
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0 })));
await p.goto(adres);
await p.getByRole('button', { name: 'Nowa gra' }).click();
await p.getByRole('button', { name: 'Zacznij karierę' }).click();
await p.waitForSelector('.powloka');

const graj = (do_: (s: StanGry) => boolean, seed = 'zarzad'): StanGry => {
  const s = testowaGra(seed);
  s.samouczek = 99;
  for (let i = 0; i < 60; i++) {
    rozsadny(s, nowyRng(i));
    if (do_(s)) break;
    zastosujAkcje(s, { typ: 'rozegrajKolejke' });
    zamknijEkrany(s, nowyRng(i));
    s.zdarzenie = null; s.oferty = [];
    if (do_(s)) break;
  }
  s.gazeta = null;
  return s;
};
const pokaz = (s: StanGry, e: Ekran) => p.evaluate(([stan, ekran]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan, ekran, komunikat: null, mecz: null }); scrollTo(0, 0); }, [s, e] as const);
const zdjecie = async (n: string, cel?: string) => {
  if (cel) await p.locator(cel).first().evaluate((x) => x.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(250);
  await p.screenshot({ path: `zrzuty/zarzad-${szer}-${n}.png` });
  const zle = await p.evaluate(() => [...document.querySelectorAll('main .panel, main .tabela, .okno')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className));
  if (zle.length) bledy.push(`${n}: ${zle.join(', ')}`);
};

const wybory = testowaGra('zarzad');
wybory.samouczek = 99;
wybory.sezon.rok = wyborySezon(wybory.prezes);
oglosWybory(wybory);
wybory.ofertySponsorow = [];
await pokaz(wybory, 'klub');
await p.locator('.wybory-prezesa .wybory button').nth(1).click();
await zdjecie('wybory');

const lato = testowaGra('zarzad');
lato.samouczek = 99;
await pokaz(lato, 'transfery');
await p.locator('tr', { hasNotText: 'za darmo' }).getByRole('button', { name: 'Złóż ofertę' }).first().click();
await p.getByText('Usiądź do stołu').click();
await zdjecie('stol-start', '.stol');
await p.getByRole('button', { name: /uczciwą liczbę/ }).click();
await p.getByRole('button', { name: /worek ziemniaków/ }).click();
await zdjecie('stol', '.stol');
await p.keyboard.press('Escape');

const dom = graj((s) => s.sezon.tydzien > 6 && meczGracza(s)?.dom === s.klubGracza);
dom.zdarzenie = null; dom.oferty = [];
dom.organizacja = { catering: 2, ochrona: 0, atrakcja: 'orkiestra', ostatnia: 'orkiestra' };
await pokaz(dom, 'klub');
await zdjecie('prezes', '.prezes');
await p.locator('.organizacja summary').click();
await zdjecie('organizacja', '.organizacja');

const rez = graj((s) => s.sezon.tydzien > 9);
zastosujAkcje(rez, { typ: 'ustawRezerwy', aktywne: true, kto: 'mlodzi' });
if (!rez.rezerwy.objawienie) { const z = rez.akademia.pop(); if (z) rez.rezerwy.objawienie = { ...z, wiek: 20 }; }
await pokaz(rez, 'juniorzy');
await zdjecie('rezerwy', '.rezerwy');

const zle = graj((s) => !!przegrany(s) && !s.analiza, 'porazka');
await pokaz(zle, 'raport');
await zdjecie('analiza', '.analiza');
await p.locator('.analiza .wybory button').first().click();
await zdjecie('analiza-po', '.analiza');

await pokaz(dom, 'klub');
await p.locator('.dalej button').click();
await p.waitForSelector('canvas');
await p.getByRole('button', { name: 'Do gry' }).click();
await p.waitForTimeout(700);
await p.getByRole('button', { name: /^Protestuj/ }).click();
await p.waitForTimeout(2500);
await zdjecie('lawka');
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Wszystko się mieści, konsola czysta.');

/** Zrzuty decyzji na boisku: atak, podanie, strzał, obrona i relacja tekstowa: `node scripts/zrzuty-akcji.ts [adres] [szerokość] [wysokość] [seed] [poziom stadionu]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import { testowaGra } from './automat.ts';

type Okno = { __gra: typeof useGra };
const [, , adres = 'http://localhost:4299', szer = '1440', wys = '900', seed = 'akcja', stadion = '0'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const bledy: string[] = [];
await Promise.all((['atak', 'obrona', 'tekst'] as const).map(async (co) => {
  const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
  p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
  p.on('pageerror', (e) => bledy.push(e.message));
  await p.addInitScript((tekst) => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, oprawa: false, powtorki: false, ...(tekst && { grafika: 'tekst' }) })), co === 'tekst');
  await p.goto(adres);
  const s = testowaGra(seed);
  Object.assign(s, { samouczek: 99, zdarzenie: null, oferty: [] });
  s.sezon.tydzien = 3;
  for (const k of s.kluby) k.stadion = +stadion;
  await p.evaluate(async (stan) => { const g = (window as unknown as Okno).__gra; g.setState({ stan, ekran: 'klub', mecz: null }); await g.getState().dalej(); }, s);
  await p.locator('.mecz').waitFor();
  await p.waitForTimeout(800);
  await p.evaluate((strona) => {
    const t = (window as unknown as Okno).__gra.getState().mecz!;
    t.zMomentami = false; t.zSzatnia = false; t.zRzutami = false;
    for (let i = 0; i < 9000 && !t.koniec && t.akcja?.a.strona !== strona; i++) { if (t.akcja && !t.akcja.trwa) t.zagraj(null); t.tik(0.2); }
  }, co === 'obrona' ? 'obrona' : 'atak');
  const panel = p.locator('section.akcja');
  if (!(await panel.waitFor({ timeout: 8000 }).then(() => true, () => false))) return console.log(co, 'w tym meczu nie było takiej akcji');
  await p.waitForTimeout(2200);
  const zrzut = (nazwa: string) => p.screenshot({ path: `zrzuty/akcja-${szer}-${seed}-${co}-${nazwa}.png` });
  await zrzut('1');
  if (co === 'obrona') await panel.getByRole('button', { name: 'Krycie' }).click();
  else if (await panel.getByRole('button', { name: 'Podanie' }).count()) await panel.getByRole('button', { name: 'Podanie' }).click();
  await p.waitForTimeout(150);
  await zrzut('2');
  if (co !== 'obrona') {
    await panel.getByRole('button', { name: 'Podaj' }).click();
    await p.waitForTimeout(400);
    await zrzut('3');
    await p.waitForTimeout(3500);
    await zrzut('4');
  }
  if (await panel.getByRole('button', { name: co === 'obrona' ? 'Krycie' : 'Strzał', exact: true }).count()) {
    if (co !== 'obrona') { await panel.getByRole('button', { name: 'Strzał', exact: true }).click(); await panel.getByRole('button', { name: 'Podkręcona' }).click().catch(() => undefined); for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight'); await zrzut('5'); }
    await panel.locator('.wykonaj').click();
    for (let i = 6; i < 10; i++) { await p.waitForTimeout(450); await zrzut(String(i)); }
  }
  console.log(co, await p.evaluate(() => { const t = (window as unknown as Okno).__gra.getState().mecz!; const o = t.stan.ostatnia!; return JSON.stringify([o.wynik, o.akcja?.akcja.rodzaj, o.akcja?.ruchy]); }));
}));
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Konsola czysta.');

/** Krajobrazy, praca i nauka akcji za granicą: `node scripts/zrzuty-krajow.ts [adres] [szerokość] [wysokość] [kraj...]`. Podaje też klatki i wywołania rysowania; z `UHD=1` mierzy na zintegrowanej karcie. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import { KRAJE_ID, type StanGry } from '../src/sim/model/typy.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';
import { pogodaMeczu } from '../src/sim/club/finanse.ts';
import { testowaGra } from './automat.ts';

const [, , adres = 'http://localhost:4299', szer = '1440', wys = '900', ...ktore] = process.argv;
const b = await chromium.launch({ channel: 'msedge', headless: !process.env['UHD'], args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', ...(process.env['UHD'] ? ['--force_low_power_gpu', '--window-size=1920,1160'] : [])] });
const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
p.setDefaultTimeout(8000);
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = async (n: string) => {
  await p.screenshot({ path: `zrzuty/kraj-${szer}-${n}.png` });
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) bledy.push(`${n}: strona szersza niż ekran`);
};
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, licznikFps: true, oprawa: true, wazne: false, akcje: false, animacje: true })));
await p.goto(adres);
console.log(await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2')!; return g.getParameter(g.getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL) as string; }));
const pokaz = async (x: StanGry, ekran: string) => { await p.evaluate(([stan, e]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan, ekran: e as 'klub', komunikat: null, mecz: null }); scrollTo(0, 0); }, [x, ekran] as const); await p.waitForTimeout(300); };
const oferta = (kraj: (typeof KRAJE_ID)[number]) => {
  const s = testowaGra(`widok-${kraj}`);
  s.samouczek = 99; s.zdarzenie = null; s.renoma = 45;
  s.ekrany = [{ typ: 'propozycje', rok: 1998, klub: '', poziom: 8, oferty: [{ klub: 85, kraj, nazwa: 'Klub', poziom: 4, sila: 40, miejsce: 5, mnoznik: 1.2 }] }];
  return s;
};
for (const kraj of ktore.length ? KRAJE_ID.filter((k) => ktore.includes(k)) : KRAJE_ID) {
  const s = oferta(kraj);
  if (kraj === 'norwegia') { await pokaz(s, 'klub'); await p.locator('.propozycje button').first().click().catch(() => bledy.push('brak listy propozycji')); await zdjecie('negocjacje'); }
  zastosujAkcje(s, { typ: 'przyjmijPropozycje', nr: 0 });
  // Pierwszy słoneczny tydzień, żeby było widać góry.
  s.sezon.tydzien = [4, 5, 6, 7, 8, 9, 3].find((t) => pogodaMeczu(s, t, s.klubGracza) === 'slonce') ?? 5; s.zdarzenie = null; s.ekrany = []; s.odsloniete = true;
  for (const m of s.sezon.mecze) if (m.kolejka === s.sezon.tydzien - 2 && m.gosc === s.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom];
  if (kraj === 'norwegia') for (const e of ['klub', 'trener', 'liga']) { await pokaz(s, e); if (e === 'liga') await p.getByRole('radio', { name: 'Puchar Gofra' }).or(p.getByRole('button', { name: 'Puchar Gofra' })).first().click(); await zdjecie(e); }
  await pokaz(s, 'stadion'); await p.waitForSelector('canvas'); await p.waitForTimeout(700);
  await p.locator('.widok-stadionu').screenshot({ path: `zrzuty/kraj-${szer}-${kraj}-stadion.png` });
  await pokaz(s, 'klub');
  await p.evaluate(() => (window as unknown as { __gra: typeof useGra }).__gra.getState().dalej());
  await p.waitForSelector('canvas'); await p.waitForTimeout(1500); await zdjecie(`${kraj}-mecz`);
  if (kraj === 'norwegia') { await p.waitForTimeout(2400); await zdjecie(`${kraj}-sklady`); }
  if (process.env['UHD']) await p.waitForTimeout(2500);
  console.log(kraj, (await p.locator('.fps, .licznik, .licznik-fps').allTextContents()).join(' '));
}
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Konsola czysta, nic nie wystaje.');

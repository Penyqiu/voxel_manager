/** Zrzuty pór roku na boisku: śnieg, błoto, liście i transparenty: `node scripts/zrzuty-sezonu.ts [adres]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
import { pogodaMeczu } from '../src/sim/club/finanse.ts';
import { stanMurawy } from '../src/sim/season/warunki.ts';
import { testowaGra } from './automat.ts';

const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist', '--window-size=1460,1000'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ wazne: true, glosnosc: 0 })));
await p.goto(process.argv[2] ?? 'http://localhost:4299');

/** Szuka kariery, w której wybrany tydzień ma szukaną aurę. */
function scena(tydzien: number, stadion: number, pasuje: (s: StanGry) => boolean): StanGry {
  for (let i = 0; i < 400; i++) {
    const s = testowaGra(`aura${i}`);
    Object.assign(s, { samouczek: 99, zdarzenie: null, oferty: [] });
    s.sezon.tydzien = tydzien;
    const kolejka = tydzien < 12 ? tydzien - 2 : tydzien - 7;
    const moje = s.sezon.mecze.filter((x) => x.dom === s.klubGracza || x.gosc === s.klubGracza);
    const m = moje.find((x) => x.kolejka === kolejka)!;
    if (m.gosc === s.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom];
    for (const x of moje) if (x.kolejka < kolejka) x.wynik = x.dom === s.klubGracza ? [4, 0] : [0, 4];
    s.kluby[s.klubGracza - 1]!.stadion = stadion;
    if (pasuje(s)) return s;
  }
  throw new Error(`Nie ma takiej aury w tygodniu ${tydzien}.`);
}
const SCENY: [string, StanGry][] = [
  ['jesien', scena(8, 2, (s) => pogodaMeczu(s, 8, s.klubGracza) === 'slonce')],
  ['bloto', scena(10, 1, (s) => pogodaMeczu(s, 10, s.klubGracza) === 'deszcz' && stanMurawy(s, 10, s.klubGracza) === 'bloto')],
  ['snieg', scena(11, 0, (s) => stanMurawy(s, 11, s.klubGracza) === 'snieg')],
  ['snieg-duzy', scena(11, 6, (s) => pogodaMeczu(s, 11, s.klubGracza) === 'snieg')],
];
for (const [nazwa, s] of SCENY) {
  await p.evaluate(async (stan) => { const g = (window as unknown as { __gra: typeof useGra }).__gra; g.setState({ stan, ekran: 'klub', mecz: null }); await g.getState().dalej(); }, s);
  await p.waitForSelector('canvas');
  await p.waitForTimeout(900);
  await p.locator('canvas').screenshot({ path: `zrzuty/sezon-${nazwa}.png` });
}
await b.close();
console.log(bledy.length ? [...new Set(bledy)].join('\n') : 'Bez błędów w konsoli.');

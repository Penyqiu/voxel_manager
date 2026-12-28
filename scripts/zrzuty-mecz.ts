/** Zrzuty z meczów 3D na każdym poziomie stadionu: gol, powtórka i widok z góry. `node scripts/zrzuty-mecz.ts [adres] [poziom...]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';

const [, , ADRES = 'http://localhost:5199', ...reszta] = process.argv;
const poziomy = reszta.length ? reszta.map(Number) : [0, 1, 2, 3, 4, 5, 6, 7];
/** Tydzień sezonu dla poziomu: każdy zrzut ma inną porę roku i pogodę. */
const TYDZIEN = [3, 6, 9, 11, 17, 19, 22, 25];
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist', '--window-size=1460,1000'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ wazne: true, glosnosc: 0 })));
await p.goto(ADRES);
for (const poziom of poziomy) {
  await p.evaluate(async ([stadion, tydzien]) => {
    const g = (window as unknown as { __gra: typeof useGra }).__gra;
    await g.getState().zacznij(`gol${stadion}`, { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } });
    const s = structuredClone(g.getState().stan!);
    s.sezon.tydzien = tydzien!; s.samouczek = 99; s.zdarzenie = null;
    const kolejka = tydzien! < 12 ? tydzien! - 2 : tydzien! - 7;
    const m = s.sezon.mecze.find((x) => x.kolejka === kolejka && (x.dom === s.klubGracza || x.gosc === s.klubGracza))!;
    if (m.gosc === s.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom];
    const k = s.kluby[s.klubGracza - 1]!;
    k.stadion = stadion!; k.poziom = (8 - stadion!) as typeof k.poziom;
    if (stadion! < 7) k.budowa = { cel: stadion! + 1, zostalo: 3, razem: 8 };
    g.setState({ stan: s });
    await g.getState().dalej();
  }, [poziom, TYDZIEN[poziom]!]);
  await p.waitForSelector('canvas');
  await p.waitForTimeout(700);
  await p.screenshot({ path: `zrzuty/m${poziom}-1-start.png` });
  // Przewija do chwili tuż po golu, zatrzymuje, potem powtórka.
  const jest = await p.evaluate(async () => {
    const t = (window as unknown as { __gra: typeof useGra }).__gra.getState().mecz!;
    t.powtorki = true;
    for (let i = 0; i < 40000 && !t.koniec; i++) { if (t.zdarzenia.at(-1)?.typ === 'gol') break; t.tik(0.05); if (i % 4 === 0 && !t.przewija) await new Promise(requestAnimationFrame); }
    t.pauza = true;
    return !t.koniec;
  });
  await p.waitForTimeout(500);
  await p.screenshot({ path: `zrzuty/m${poziom}-2-gol.png` });
  if (!jest) { console.log(poziom, 'bez gola'); }
  else {
    await p.evaluate(async () => {
      const t = (window as unknown as { __gra: typeof useGra }).__gra.getState().mecz!;
      t.pauza = false;
      for (let i = 0; i < 400 && !t.trwaPowtorka; i++) { t.tik(0.05); await new Promise(requestAnimationFrame); }
    });
    await p.waitForTimeout(4200);
    await p.screenshot({ path: `zrzuty/m${poziom}-3-powtorka.png` });
  }
  await p.keyboard.press('k');
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `zrzuty/m${poziom}-4-gora.png` });
}
console.log(bledy.length ? bledy.join('\n').slice(0, 1500) : 'Konsola czysta.');
await b.close();

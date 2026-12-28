/** Zrzuty z meczu 3D: `node scripts/zrzuty-mecz.ts [adres] [poziom stadionu...]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';

const ADRES = process.argv[2] ?? 'http://localhost:5199';
const poziomy = process.argv.slice(3).map(Number);
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });

async function mecz(stadion: number): Promise<void> {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const bledy: string[] = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
  p.on('pageerror', (e) => bledy.push(e.message));
  await p.goto(ADRES);
  await p.evaluate(async (poziom) => {
    localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ licznikFps: true, wazne: false }));
    const g = (window as unknown as { __gra: typeof useGra }).__gra;
    await g.getState().zacznij(`mecz${poziom}`, { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } });
    for (let i = 0; i < 40; i++) {
      const s = structuredClone(g.getState().stan!);
      s.samouczek = 99; s.zdarzenie = null; s.oferty = [];
      s.kluby[s.klubGracza - 1]!.stadion = poziom;
      // Im wyższy poziom obiektu, tym późniejsza kolejka: widać różne pory roku.
      const k = s.sezon.tydzien - 2 - poziom;
      g.setState({ stan: s });
      const m = s.sezon.mecze.find((x) => x.kolejka === s.sezon.tydzien - 2 && x.dom === s.klubGracza);
      if (k > 0 && m) break;
      if (s.sezon.tydzien > 2) { g.getState().zrob({ typ: 'automatycznySklad' }); await g.getState().bezOgladania(); } else await g.getState().dalej();
    }
    g.getState().zrob({ typ: 'automatycznySklad' });
    await g.getState().dalej();
  }, stadion);
  await p.waitForSelector('canvas');
  await p.waitForTimeout(4500);
  await p.screenshot({ path: `zrzuty/mecz-${stadion}-tv.png` });
  await p.getByRole('button', { name: 'Z góry' }).click();
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `zrzuty/mecz-${stadion}-gora.png` });
  console.log(stadion, await p.locator('.fps').innerText().catch(() => 'brak pomiaru'), bledy.join(' | ').slice(0, 300));
  await p.close();
}
for (const s of poziomy.length ? poziomy : [0]) await mecz(s);
await b.close();

/** Zrzuty oprawy meczu: wejście drużyn, zachód, derby przy lampach, mróz, kałuże, gol i powtórki. `node scripts/zrzuty-oprawy.ts [adres] [szerokość] [wysokość]`. */
import { chromium, type Page } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import { testowaGra } from './automat.ts';
import { meczGracza } from '../src/sim/season/tydzien.ts';
import { oprawaMeczu } from '../src/state/widokMeczu.ts';
import type { StanGry } from '../src/sim/model/typy.ts';

const [, , adres = 'http://localhost:4299', szer = '1440', wys = '900', tylko = ''] = process.argv;
type Okno = { __gra: typeof useGra };
const bledy: string[] = [];

/** Szuka tygodnia i ziarna, w których mecz u siebie ma żądaną oprawę. */
function szukaj(stadion: number, warunek: (o: ReturnType<typeof oprawaMeczu>) => boolean, tygodnie: readonly number[]): StanGry {
  for (let i = 0; i < 60; i++) {
    const s = testowaGra(`oprawa-${i}`);
    Object.assign(s, { samouczek: 99, zdarzenie: null, oferty: [] });
    s.kluby[s.klubGracza - 1]!.stadion = stadion;
    s.wies = { stopien: 5, gasnie: false };
    for (const t of tygodnie) {
      s.sezon.tydzien = t;
      const m = meczGracza(s);
      if (m && m.dom === s.klubGracza && warunek(oprawaMeczu(s, m))) return s;
    }
  }
  throw new Error('Nie ma takiego meczu.');
}
const WSZYSTKIE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 15, 16, 17, 18, 19, 20, 21, 22];
const SCENY: Record<string, () => StanGry> = {
  zachod: () => szukaj(2, (o) => o.swiatlo === 'zachod', WSZYSTKIE),
  derby: () => szukaj(6, (o) => o.swiatlo === 'wieczor' && o.derby, WSZYSTKIE),
  mroz: () => szukaj(3, (o) => o.pogoda === 'snieg', WSZYSTKIE),
  kaluze: () => szukaj(1, (o) => o.murawa === 'bloto' && o.swiatlo === 'dzien', WSZYSTKIE),
  mgla: () => szukaj(2, (o) => o.pogoda === 'mgla' && o.swiatlo === 'dzien', WSZYSTKIE),
};
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const doGola = (p: Page) => p.waitForFunction(() => { const t = (window as unknown as Okno).__gra.getState().mecz!; if (t.wejscie) t.pomin(); const w = t.widok(); const a = w.os?.akcje.find((x) => x.typ === 'radosc' && x.strona !== undefined); if (a && !w.powtorka && w.t > a.t + 1.3) { t.pauza = true; return true; } if (!a) for (let i = 0; i < 25 && !t.koniec; i++) { const o = t.widok().os; if (o?.akcje.some((x) => x.typ === 'radosc' && x.strona !== undefined)) break; t.tik(0.1); } return t.koniec; }, null, { polling: 'raf', timeout: 40_000 });
async function scena(nazwa: string, s: StanGry): Promise<void> {
  const p = await b.newPage({ viewport: { width: +szer, height: +wys } });
  p.on('console', (m) => { if (m.type() === 'error') bledy.push(`${nazwa}: ${m.text()}`); });
  p.on('pageerror', (e) => bledy.push(`${nazwa}: ${e.message}`));
  await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, licznikFps: true, rzuty: false })));
  await p.goto(adres);
  await p.evaluate(async (stan) => { const g = (window as unknown as Okno).__gra; g.setState({ stan, ekran: 'klub', mecz: null }); await g.getState().dalej(); g.getState().mecz!.zMomentami = false; g.getState().mecz!.zSzatnia = false; }, s);
  await p.waitForSelector('.mecz canvas');
  const foto = (n: string) => p.screenshot({ path: `zrzuty/oprawa-${nazwa}-${n}.png` });
  await p.waitForTimeout(5200);
  await foto('wejscie');
  await p.evaluate(() => (window as unknown as Okno).__gra.getState().mecz!.pomin());
  await p.waitForTimeout(1800);
  await foto('gra');
  await doGola(p);
  await p.waitForTimeout(500);
  await foto('gol');
  await p.evaluate(() => { const t = (window as unknown as Okno).__gra.getState().mecz!; t.pauza = false; });
  await p.waitForFunction(() => { const t = (window as unknown as Okno).__gra.getState().mecz!; return t.koniec || (t.trwaPowtorka && t.widok().t > 1); }, null, { timeout: 15_000 });
  await p.waitForTimeout(1500);
  await foto('powtorka');
  await p.close();
}
await Promise.all(Object.entries(SCENY).filter(([n]) => !tylko || tylko.split(',').includes(n)).map(([n, f]) => scena(n, f())));
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Konsola czysta.');

/** Pomiar płynności i pamięci meczu 3D, hali, szatni i ceremonii: `node scripts/wydajnosc.ts [adres] [zintegrowana|dedykowana] [stadion...]`. Ze zmienną `SNIEG=1` mierzy zaśnieżone boisko, na którym jest najwięcej brył, a z `POGODA=mgla` najwięcej przezroczystych plam. Wieś wokół boiska jest zawsze pełna. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import { pogodaMeczu } from '../src/sim/club/finanse.ts';
import { testowaGra } from './automat.ts';

const [, , ADRES = 'http://localhost:5199', KARTA = 'dedykowana', ...reszta] = process.argv;
const poziomy = reszta.length ? reszta.map(Number) : [0, 4, 7];
const POGODA = process.env['SNIEG'] === '1' ? 'snieg' : process.env['POGODA'];
const sniezny = (stadion: number): string => {
  for (let i = 0; ; i++) { const s = testowaGra(`fps${stadion}-${i}`); if (pogodaMeczu(s, 11, s.klubGracza) === POGODA) return s.seed; }
};
const b = await chromium.launch({
  channel: 'msedge', headless: false,
  args: ['--ignore-gpu-blocklist', '--window-size=1920,1160', '--window-position=0,0', KARTA === 'zintegrowana' ? '--force_low_power_gpu' : '--force_high_performance_gpu'],
});
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ licznikFps: true, wazne: false, glosnosc: 0, powtorki: true, oprawa: false })));
await p.goto(ADRES);
console.log(await p.evaluate(() => {
  const g = document.createElement('canvas').getContext('webgl2')!;
  return g.getParameter(g.getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL) as string;
}));
for (const poziom of poziomy) {
  await p.evaluate(async ([stadion, seed, tydzien]) => {
    const g = (window as unknown as { __gra: typeof useGra }).__gra;
    await g.getState().zacznij(seed, { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } });
    const s = structuredClone(g.getState().stan!);
    s.wies = { stopien: 5, gasnie: false };
    s.sezon.tydzien = tydzien; s.samouczek = 99; s.zdarzenie = null;
    // Pełna widownia i mecz u siebie: najcięższy przypadek dla danego poziomu.
    const m = s.sezon.mecze.find((x) => x.kolejka === tydzien - 2 && (x.dom === s.klubGracza || x.gosc === s.klubGracza))!;
    if (m.gosc === s.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom];
    const k = s.kluby[s.klubGracza - 1]!;
    k.stadion = stadion; k.poziom = (8 - stadion) as typeof k.poziom; k.cenaBiletu = 1; k.budowa = null;
    g.setState({ stan: s });
    await g.getState().dalej();
  }, [poziom, POGODA ? sniezny(poziom) : `fps${poziom}`, POGODA ? 11 : 3] as const);
  await p.waitForSelector('canvas');
  await p.waitForTimeout(1500);
  await mierz(`stadion ${poziom}`, `fps-${poziom}`);
}
// Na końcu turniej w hali.
await p.evaluate(() => {
  const g = (window as unknown as { __gra: typeof useGra }).__gra;
  const s = structuredClone(g.getState().stan!);
  s.sezon.tydzien = 14; s.zdarzenie = null; s.ekrany = [];
  g.setState({ stan: s, mecz: null, ekran: 'klub' });
});
await p.getByRole('button', { name: 'Zgłoś drużynę' }).click();
await p.getByRole('button', { name: 'Gramy' }).click();
await p.waitForSelector('.pokaz-hali canvas');
await p.waitForTimeout(1500);
await mierz('hala', 'fps-hala');
// Szatnia z najwyższej ligi i ceremonia w pełnej wsi.
for (const [nazwa, ekrany] of [['szatnia', []], ['ceremonia', [{ typ: 'awans', rok: 1998, klub: '', poziom: 7, miejsce: 1, punkty: 41 }]]] as const) {
  await p.evaluate((e) => {
    const g = (window as unknown as { __gra: typeof useGra }).__gra;
    const s = structuredClone(g.getState().stan!);
    s.kluby[s.klubGracza - 1]!.poziom = 1; s.ekrany = [...e]; s.zdarzenie = null;
    s.gadzety[s.klubGracza] = (['grill', 'glosnik', 'ekspres', 'stol', 'autokar'] as const).map((co) => ({ co, zepsuty: false }));
    g.setState({ stan: s, mecz: null, ekran: 'sztab' });
  }, ekrany);
  await p.waitForSelector(`${nazwa === 'szatnia' ? '.szatnia3d' : '.ceremonia'} canvas`);
  await p.waitForTimeout(1000);
  await mierz(nazwa, `fps-${nazwa}`);
}
await b.close();

async function mierz(nazwa: string, plik: string): Promise<void> {
  const w = await p.evaluate(() => new Promise<{ fps: number; p99: number; opis: string }>((ok) => {
    const t: number[] = [];
    let o = performance.now();
    const f = (n: number) => {
      t.push(n - o);
      o = n;
      if (t.length < 420) return requestAnimationFrame(f);
      const s = t.slice(20).sort((a, b) => a - b);
      ok({ fps: 1000 / (s.reduce((a, b) => a + b, 0) / s.length), p99: s[Math.floor(s.length * 0.99)]!, opis: document.querySelector('.fps')?.textContent ?? '' });
    };
    requestAnimationFrame(f);
  }));
  console.log(`${nazwa}: średnio ${w.fps.toFixed(1)} FPS, 99. percentyl klatki ${w.p99.toFixed(1)} ms; ${w.opis}`);
  await p.screenshot({ path: `zrzuty/${plik}.png` });
}

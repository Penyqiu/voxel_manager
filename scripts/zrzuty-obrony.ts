/** Zrzuty strzałów: tuż przed kontaktem, w chwili kontaktu i po nim. `node scripts/zrzuty-obrony.ts [adres] [ile] [gol|obrona|pudlo]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';

type Okno = { __gra: typeof useGra };
const [, , ADRES = 'http://localhost:4299', ILE = '3', TYP = 'obrona'] = process.argv;
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist', '--window-size=1460,1000'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ wazne: false, glosnosc: 0, decyzje: false })));
await p.goto(ADRES);
await p.evaluate(async () => {
  const g = (window as unknown as Okno).__gra;
  await g.getState().zacznij('obrony', { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } });
  const s = structuredClone(g.getState().stan!);
  s.sezon.tydzien = 3; s.samouczek = 99; s.zdarzenie = null; s.oferty = [];
  g.setState({ stan: s });
  await g.getState().dalej();
});
await p.waitForSelector('canvas');
for (let f = 0; f < Number(ILE); f++) {
  for (const [nr, ch] of [-0.25, 0.02, 0.5].entries()) {
    const jest = await p.evaluate(async ([chwila, pierwsza, typ]) => {
      const t = (window as unknown as Okno).__gra.getState().mecz!;
      // Nikt nie odpowiada na pytania, więc mecz ma ich nie zadawać.
      Object.assign(t, { zMomentami: false, zAkcjami: false, zSzatnia: false, pauza: false });
      for (let i = 0; i < 5000 && !t.koniec; i++) {
        const w = t.widok();
        const z = w.os?.znaczniki.find((x) => x.zdarzenie.typ === typ);
        const a = z && w.os!.akcje.find((x) => x.typ === 'interwencja');
        t.predkosc = a ? 1 : 4;
        if (a && w.t >= a.t + Number(chwila) && (!pierwsza || w.t < a.t)) { t.pauza = true; return true; }
        await new Promise(requestAnimationFrame);
      }
      return false;
    }, [ch, nr === 0 ? 1 : 0, TYP] as const);
    if (!jest) break;
    await p.waitForTimeout(50);
    await p.screenshot({ path: `zrzuty/obrona-${TYP}-${f}-${nr}.png`, clip: { x: 0, y: 60, width: 1040, height: 720 } });
  }
  await p.evaluate(async () => { const t = (window as unknown as Okno).__gra.getState().mecz!; t.pauza = false; const o = t.widok().os; for (let i = 0; i < 900 && t.widok().os === o; i++) await new Promise(requestAnimationFrame); });
}
console.log(bledy.length ? bledy.join('\n').slice(0, 1500) : 'Konsola czysta.');
await b.close();

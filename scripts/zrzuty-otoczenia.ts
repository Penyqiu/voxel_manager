/** Zrzuty trudności, portfela, sztabu, trenera rywala, gazety, kroniki i rożnych: `node scripts/zrzuty-otoczenia.ts [adres]`. */
import { chromium, type Page } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';

declare global { interface Window { __gra: typeof useGra } }

const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p: Page = await b.newPage({ viewport: { width: 1280, height: 800 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = (n: string, calosc = false) => p.screenshot({ path: `zrzuty/otoczenie-${n}.png`, fullPage: calosc });
const menu = async (n: string) => { await p.locator('.menu-boczne').getByRole('button', { name: n }).click(); await p.waitForTimeout(150); };

await p.goto(process.argv[2] ?? 'http://localhost:4299');
await p.getByRole('button', { name: 'Nowa gra' }).click();
await zdjecie('nowa', true);
await p.getByText('Ustawienia zaawansowane').click();
await p.getByLabel('Seed świata').fill('otoczenie');
await p.getByRole('button', { name: 'Zacznij karierę' }).click();
await p.waitForSelector('.powloka');
await p.evaluate(() => {
  const s = structuredClone(window.__gra.getState().stan!);
  s.sezon.tydzien = 3; s.oferty = []; s.samouczek = 99; s.portfel.gotowka = 3100; s.portfel.zakupy = ['garnitur'];
  s.zdarzenie = { id: 'siostrzeniec' }; s.kibice.ulubieniec = s.kluby[s.klubGracza - 1]!.kadra[4]!;
  window.__gra.setState({ stan: s });
  scrollTo(0, 0);
});
await zdjecie('zadanie');
await p.locator('section[aria-label="Zdarzenie"] .wybory button').first().click();
await p.evaluate(() => window.__gra.setState({ komunikat: null }));
await p.getByRole('button', { name: /^Wyślij kogoś/ }).click();
await zdjecie('klub', true);
await menu('Sztab i kibice');
await p.getByRole('button', { name: 'Zatrudnij' }).first().click();
await zdjecie('sztab', true);
await menu('Trener');
await zdjecie('trener', true);
await menu('Taktyka');
await zdjecie('taktyka', true);
await menu('Klub');
await p.getByRole('button', { name: 'Rozegraj bez oglądania' }).click();
await p.waitForSelector('.gazeta');
await zdjecie('gazeta', true);
await menu('Historia');
await zdjecie('historia', true);
/** Krótko rozegrany rożny w 3D: zdjęcia co chwilę od gwizdka. */
await p.evaluate(() => {
  const s = structuredClone(window.__gra.getState().stan!);
  s.zdarzenie = null; s.oferty = []; s.kluby[s.klubGracza - 1]!.taktyka.wariantRoznego = 'krotki';
  window.__gra.setState({ stan: s, ekran: 'klub', komunikat: null });
  window.__gra.getState().zrob({ typ: 'automatycznySklad' });
  return window.__gra.getState().dalej();
});
await p.waitForSelector('canvas', { timeout: 10_000 });
const [POL, BOK] = [50, 31];
for (const [i, chwila] of [-0.3, 0.8, 1.8].entries()) {
  const jest = await p.evaluate(async ([ch, pol, bok]) => {
    const t = window.__gra.getState().mecz!;
    t.pauza = false;
    t.waznyTryb = false;
    for (let j = 0; j < 60000 && !t.koniec; j++) {
      if (t.szatnia) t.wyjdzZSzatni('spokojna');
      const w = t.widok();
      const pierwsze = w.os?.akcje.find((x) => x.typ === 'podanie');
      const k = pierwsze && w.os!.klatki[Math.round((pierwsze.t / w.os!.dlugosc) * (w.os!.klatki.length - 1))]!.pilka;
      const rog = !!k && Math.abs(k[0]) > pol! && Math.abs(k[2]) > bok!;
      if (rog && w.t >= pierwsze!.t + ch!) { t.pauza = true; return true; }
      // Do rożnego przewijamy, a sam rożny leci w zwykłym tempie, żeby kamera i ludzie nadążyli.
      if (rog) await new Promise(requestAnimationFrame); else t.tik(0.05);
    }
    return false;
  }, [chwila, POL, BOK]);
  if (!jest) { console.log('Brak rożnego.'); break; }
  await p.waitForTimeout(80);
  await zdjecie(`rozny-${i + 1}`);
}
console.log(bledy.length ? `Konsola:\n${bledy.join('\n')}` : 'Konsola czysta.');
await b.close();

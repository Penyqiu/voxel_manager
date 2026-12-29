/** Zrzuty wyglądu meczu: pogody, stadiony, pole karne i ekran przed meczem. `node scripts/zrzuty-wygladu.ts [adres] [nazwa...]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import { kolejkaTygodnia } from '../src/sim/stan.ts';
import { oprawaMeczu } from '../src/state/widokMeczu.ts';
import { testowaGra } from './automat.ts';

type Okno = { __gra: typeof useGra };
const [, , ADRES = 'http://localhost:4299', ...tylko] = process.argv;
interface Ujecie { stadion: number; tydzien: number; murawa?: string; pogoda?: string; swiatlo?: string; chwila: 'pole' | 'srodek' | 'gol' | 'plansza'; mobil?: boolean; rok?: number }
const UJECIA: Record<string, Ujecie> = {
  wies: { stadion: 0, tydzien: 3, pogoda: 'slonce', chwila: 'pole' }, srodek: { stadion: 0, tydzien: 3, pogoda: 'slonce', chwila: 'srodek' }, bloto: { stadion: 1, tydzien: 10, murawa: 'bloto', chwila: 'pole' },
  snieg: { stadion: 1, tydzien: 10, murawa: 'snieg', chwila: 'srodek' }, duzy: { stadion: 7, tydzien: 5, pogoda: 'slonce', swiatlo: 'dzien', chwila: 'gol' }, wieczor: { stadion: 7, tydzien: 5, swiatlo: 'wieczor', chwila: 'pole' },
  plansza: { stadion: 0, tydzien: 3, chwila: 'plansza' }, telefon: { stadion: 0, tydzien: 3, chwila: 'plansza', mobil: true },
  epoka1998: { stadion: 3, tydzien: 5, pogoda: 'slonce', chwila: 'pole', rok: 1998 }, epoka2006: { stadion: 5, tydzien: 5, pogoda: 'slonce', chwila: 'pole', rok: 2006 },
  epoka2015: { stadion: 5, tydzien: 5, pogoda: 'slonce', chwila: 'pole', rok: 2015 }, epoka2024: { stadion: 7, tydzien: 5, swiatlo: 'wieczor', chwila: 'pole', rok: 2024 },
};
/** Szuka świata, w którym nasz domowy mecz ma żądaną pogodę, murawę i światło. */
function swiat(u: Ujecie, od: number) {
  for (let i = od * 10; i < 200; i++) {
    const s = testowaGra(`wyglad${i}`);
    if (u.rok) s.sezon.rok = u.rok;
    s.samouczek = 99; s.zdarzenie = null; s.oferty = [];
    const k = s.kluby[s.klubGracza - 1]!;
    k.stadion = u.stadion; k.poziom = (u.stadion > 4 ? 2 : 8) as typeof k.poziom; k.cenaBiletu = u.stadion > 4 ? 1 : k.cenaBiletu;
    for (let t = u.tydzien; t < u.tydzien + 8; t++) {
      const kolejka = kolejkaTygodnia(t);
      const m = kolejka ? s.sezon.mecze.find((x) => x.kolejka === kolejka && !x.puchar && (x.dom === s.klubGracza || x.gosc === s.klubGracza)) : undefined;
      if (!m) continue;
      s.sezon.tydzien = t;
      if (m.gosc === s.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom];
      const o = oprawaMeczu(s, m);
      if ((!u.murawa || o.murawa === u.murawa) && (!u.swiatlo || o.swiatlo === u.swiatlo) && (!u.pogoda || o.pogoda === u.pogoda)) return s;
    }
  }
  throw new Error('Nie ma takiego meczu.');
}
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist', '--window-size=1460,1000'] });
for (const nazwa of tylko.length ? tylko : Object.keys(UJECIA)) {
  const u = UJECIA[nazwa]!;
  // Gospodarze nie w każdym meczu strzelają, więc bramka ma kilka prób w innych światach.
  for (let proba = 0, gotowe = false; !gotowe && proba < 5; proba++) {
  const p = await b.newPage({ viewport: u.mobil ? { width: 375, height: 760 } : { width: 1440, height: 900 } });
  const bledy: string[] = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
  p.on('pageerror', (e) => bledy.push(e.message));
  await p.addInitScript((plansza) => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ wazne: false, glosnosc: 0, oprawa: plansza })), u.chwila === 'plansza');
  await p.goto(ADRES);
  await p.evaluate(async (s) => { const g = (window as unknown as Okno).__gra; await g.getState().zacznij('x', { nazwa: 'Piorun', miejscowosc: 'Dolne Górki', barwy: { koszulka: '#1f6b3a', dodatek: '#ffffff', spodenki: '#ffffff', wzor: 'pasy' } }); g.setState({ stan: s, ekran: 'klub' }); await g.getState().dalej(); }, swiat(u, proba));
  await p.waitForSelector('.ekran-meczu canvas', { timeout: 8000 }).catch(async () => console.log(nazwa, 'brak meczu:', (await p.locator('body').innerText()).slice(0, 200)));
  if (u.chwila === 'plansza') { await p.waitForTimeout(1500); gotowe = true; } else gotowe = await p.evaluate(async (chwila) => {
    const t = (window as unknown as Okno).__gra.getState().mecz!;
    Object.assign(t, { zMomentami: false, zAkcjami: false, zSzatnia: false, zRzutami: false, predkosc: 4 });
    // Pierwsze pół godziny mija bez obrazu, resztę widać w zwykłym tempie.
    for (let i = 0; i < 9000 && t.sekunda < 1500; i++) t.tik(0.5);
    if (chwila === 'gol') {
      // Zatrzymuje się tuż przed bramką gospodarzy, a samą bramkę widać już w zwykłym tempie.
      const przed = (): boolean => { const w = t.widok(); return !!w.os?.znaczniki.some((z) => z.zdarzenie.typ === 'gol' && z.zdarzenie.druzyna === 0 && w.t < z.t); };
      for (let i = 0; i < 60_000 && !t.koniec && !przed(); i++) t.tik(0.1);
      t.predkosc = 1;
    }
    const start = performance.now();
    while (performance.now() - start < 25_000 && !t.koniec) {
      const w = t.widok();
      const x = Math.abs(w.pilka[0]);
      if (t.sekunda > 1500 && w.os && w.t > 1.2) {
        if (chwila === 'pole' ? x > 38 && x < 50 && w.t > 2 : chwila === 'srodek' ? x < 15 : t.wynik[0] > 0 && w.os.znaczniki.some((z) => z.zdarzenie.typ === 'gol' && z.zdarzenie.druzyna === 0 && w.t > z.t + 1.1)) { t.pauza = true; return true; }
      }
      await new Promise(requestAnimationFrame);
    }
    return false;
  }, u.chwila);
  await p.screenshot({ path: `zrzuty/wyglad-${nazwa}.png` });
  console.log(nazwa, bledy.length ? bledy.join('\n').slice(0, 900) : 'konsola czysta', gotowe ? '' : '(bez szukanej chwili)');
  await p.close();
  }
}
await b.close();

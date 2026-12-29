/** Ekrany, na których coś czeka na gracza: `node scripts/zrzuty-zadan.ts [adres]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import { rozsadny, testowaGra, zamknijEkrany } from './automat.ts';
import { nowyRng } from '../src/sim/rng/rng.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';

const [, , adres = 'http://localhost:4299'] = process.argv;
const s = testowaGra('uklad');
s.samouczek = 99; s.odsloniete = true;
for (let i = 0; s.sezon.tydzien < 9; i++) { rozsadny(s, nowyRng(i)); zastosujAkcje(s, { typ: 'rozegrajKolejke' }); zamknijEkrany(s, nowyRng(i)); }
const k = s.kluby.find((x) => x.id === s.klubGracza)!;
s.trener.punkty = 1; s.zdarzenie = { id: 'spoznialski', zawodnik: k.kadra[2]!, drugi: k.kadra[3]! } as never; k.saldo = -2500;
s.oferty = [{ id: 1, zawodnik: k.taktyka.sklad[9]!, klub: s.kluby.find((x) => x.poziom === 7)!.id, kwota: 900 }];
s.zawodnicy[k.taktyka.sklad[3]!]!.kontuzja = 3;
if (s.raport) { s.raport.wynik = s.raport.dom === k.id ? [0, 2] : [2, 0]; s.analiza = null; }
const b = await chromium.launch({ channel: 'msedge' });
const bledy: string[] = [];
await Promise.all([[1440, 900], [375, 812]].map(async ([width, height]) => {
  const p = await b.newPage({ viewport: { width: width!, height: height! } });
  p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
  p.on('pageerror', (e) => bledy.push(e.message));
  await p.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, animacje: false })));
  await p.goto(adres);
  for (const ekran of ['klub', 'transfery', 'raport', 'taktyka', 'trener'] as const) {
    await p.evaluate(([stan, e]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan, ekran: e, komunikat: null, mecz: null }); scrollTo(0, 0); }, [s, ekran] as const);
    await p.waitForTimeout(400);
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) bledy.push(`${ekran} ${width}: strona szersza niż ekran`);
    await p.screenshot({ path: `zrzuty/zadania-${width}-${ekran}.png`, fullPage: ekran === 'klub' });
  }
}));
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Konsola czysta, nic nie wystaje.');

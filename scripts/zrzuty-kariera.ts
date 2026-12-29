/** Zrzuty pucharów zagranicznych, chwil meczowych, ofert pracy, odwetu, wypożyczeń i wyzwań: `node scripts/zrzuty-kariera.ts [adres]`. */
import { chromium, type Page } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
import { testowaGra } from './automat.ts';
import { klubyLigi, ksieguj, mojKlub } from '../src/sim/stan.ts';
import { zacznijEurope } from '../src/sim/season/europa.ts';
import { rozzlosc } from '../src/sim/club/odwet.ts';
import { klubNaOgranie } from '../src/sim/club/wypozyczenia.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';

declare global { interface Window { __gra: typeof useGra } }

const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p: Page = await b.newPage({ viewport: { width: 1280, height: 800 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = (n: string, calosc = false) => p.screenshot({ path: `zrzuty/kariera-${n}.png`, fullPage: calosc });
const menu = async (n: string) => { await p.locator('.menu-boczne').getByRole('button', { name: n }).click(); await p.waitForTimeout(150); };
const wstaw = (s: StanGry, ekran: 'klub' | 'transfery' = 'klub') => p.evaluate(([stan, e]) => {
  window.__gra.setState({ stan, ekran: e, komunikat: null, mecz: null });
  scrollTo(0, 0);
}, [s, ekran] as const);
const spokoj = (s: StanGry): StanGry => { s.samouczek = 99; s.zdarzenie = null; s.oferty = []; return s; };

await p.goto(process.argv[2] ?? 'http://localhost:4299');
await p.getByRole('button', { name: 'Nowa gra' }).click();
await p.getByRole('button', { name: 'Komornik u bram' }).click();
await zdjecie('nowa', true);
await p.getByRole('button', { name: 'Zacznij karierę' }).click();
await p.waitForSelector('.powloka');
await zdjecie('wyzwanie', true);

// Klub w B-klasie: telefon od prezesa, odwet, podbieranie i wypożyczenia.
const s = spokoj(testowaGra('kariera'));
s.sezon.tydzien = 1;
s.ofertaPracy = { klub: klubyLigi(s, 7)[2]!.id, mnoznik: 1.3 };
s.renoma = 45;
await wstaw(s);
await zdjecie('praca', true);
s.ofertaPracy = null;
s.sezon.tydzien = 3;
const rywal = s.sezon.mecze.find((m) => m.kolejka === 1 && (m.dom === s.klubGracza || m.gosc === s.klubGracza))!;
rozzlosc(s, rywal.dom === s.klubGracza ? rywal.gosc : rywal.dom, 3, 'gazeta');
await wstaw(s);
await zdjecie('odwet', true);
s.sezon.tydzien = 1;
const zly = klubyLigi(s, 7)[1]!;
s.oferty = [{ id: 1, zawodnik: mojKlub(s).kadra[6]!, klub: zly.id, kwota: 900, odwet: true }];
await wstaw(s, 'transfery');
await p.getByRole('button', { name: /^Sprzedaj za/ }).click();
await p.getByRole('button', { name: /^20%/ }).click();
await zdjecie('klauzula');
s.oferty = [];
await wstaw(s, 'transfery');
await p.locator('tr', { hasText: 'B-klasa' }).getByRole('button', { name: 'Złóż ofertę' }).first().click();
await zdjecie('oferta');
await p.keyboard.press('Escape');
const junior = s.akademia[0]!;
if (klubNaOgranie(s, junior)) zastosujAkcje(s, { typ: 'oddajNaOgranie', zawodnik: junior.id });
await wstaw(s);
await menu('Kadra');
await zdjecie('kadra', true);
await p.locator('td .link').nth(5).click();
await zdjecie('karta');
await p.keyboard.press('Escape');
await menu('Taktyka');
await p.getByRole('button', { name: 'Dobierz zadania za mnie' }).click();
await zdjecie('zadania', true);
await menu('Juniorzy');
await zdjecie('juniorzy', true);
await menu('Trener');
await zdjecie('trener');

// Kluczowa chwila w 3D: czekamy, aż gra sama stanie.
s.sezon.tydzien = 3;
await wstaw(spokoj(s));
await p.evaluate(() => { window.__gra.getState().zrob({ typ: 'automatycznySklad' }); return window.__gra.getState().dalej(); });
await p.waitForSelector('canvas', { timeout: 10_000 });
for (let i = 0; i < 2; i++) {
  await p.evaluate(() => { const t = window.__gra.getState().mecz!; for (let j = 0; j < 60000 && !t.moment && !t.koniec; j++) { if (t.szatnia) t.wyjdzZSzatni('spokojna'); t.tik(0.05); } });
  await p.waitForSelector('.chwila');
  await p.waitForTimeout(400);
  await zdjecie(`chwila-${i + 1}`);
  await p.locator('.chwila .wybory button').nth(1).click();
}
await p.waitForTimeout(300);
await zdjecie('po-chwili');

// Bramkarz w polu karnym rywala: szukamy meczu, w którym to się zdarza.
const szturm = await p.evaluate(async () => {
  const g = window.__gra;
  const wzor = structuredClone(g.getState().stan!);
  for (let i = 0; i < 400; i++) {
    const st = structuredClone(wzor);
    st.seed = `szturm${i}`;
    g.setState({ stan: st, ekran: 'klub', mecz: null });
    await g.getState().dalej();
    const t = g.getState().mecz!;
    for (let j = 0; j < 60000 && !t.koniec; j++) {
      if (t.szatnia) t.wyjdzZSzatni(null);
      if (t.moment?.typ === 'bramkarz') { t.waznyTryb = false; t.wybierzWMomencie(1); return true; }
      if (t.moment) t.wybierzWMomencie(0);
      if (t.rzut) t.wybierzRzut(0);
      t.pomin();
      t.tik(4);
    }
  }
  return false;
});
if (szturm) for (let i = 0; i < 3; i++) { await p.waitForTimeout(i ? 2500 : 4500); await zdjecie(`bramkarz-${i + 1}`); } else console.log('Nie znaleziono szturmu bramkarza.');

// Ekstraklasa i puchar zagraniczny.
const e = spokoj(testowaGra('europa'));
e.klubGracza = klubyLigi(e, 1)[0]!.id;
e.relacje = []; e.podOpieka = []; e.transakcje = [];
mojKlub(e).saldo = 0;
ksieguj(e, mojKlub(e), 9e6, 'saldo', 'Start');
zacznijEurope(e, 'mistrzow');
e.sezon.tydzien = 4;
await wstaw(e);
await p.evaluate(() => window.__gra.getState().zrob({ typ: 'automatycznySklad' }));
await zdjecie('europa-klub', true);
await p.getByRole('button', { name: 'Rozegraj bez oglądania' }).click();
await p.waitForSelector('.wynik-meczu');
await zdjecie('europa-raport', true);
await menu('Liga');
await p.getByRole('button', { name: 'Europa', exact: true }).click();
await zdjecie('europa-tabela', true);
for (const ekran of [
  { typ: 'europa', rywal: 'Walc Sznycel', wynik: '2:1', rozgrywki: 'mistrzow' },
  { typ: 'scenariusz', scenariusz: 'bankrut', udany: true },
  { typ: 'scenariusz', scenariusz: 'kara', udany: false },
] as const) {
  e.ekrany = [{ rok: 1998, klub: 'Piorun Dolne Górki', poziom: 1, ...ekran }];
  await wstaw(e);
  await zdjecie(`ekran-${ekran.typ}-${'udany' in ekran ? ekran.udany : 1}`);
}
console.log(bledy.length ? `Konsola:\n${bledy.join('\n')}` : 'Konsola czysta.');
await b.close();

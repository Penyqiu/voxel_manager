/** Zrzuty odprawy, sponsorów, kapitana, nauki i wypraw: `node scripts/zrzuty-warsztat.ts [adres]`. */
import { chromium } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
import { testowaGra } from './automat.ts';
import { mojaKadra, mojKlub } from '../src/sim/stan.ts';
import { hierarchia } from '../src/sim/club/kapitan.ts';
import { moznaNauczyc } from '../src/sim/club/nauka.ts';
import { zapamietajMecz } from '../src/sim/season/odprawa.ts';
import { zastosujAkcje } from '../src/state/akcje.ts';

declare global { interface Window { __gra: typeof useGra } }

const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const bledy: string[] = [];
p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text()); });
p.on('pageerror', (e) => bledy.push(e.message));
const zdjecie = (n: string, calosc = true) => p.screenshot({ path: `zrzuty/warsztat-${n}.png`, fullPage: calosc });
const pokaz = async (s: StanGry, ekran: 'klub' | 'kadra' | 'trening' | 'sztab' | 'finanse') => {
  await p.evaluate(([stan, e]) => { window.__gra.setState({ stan, ekran: e, komunikat: null, mecz: null }); scrollTo(0, 0); }, [s, ekran] as const);
  await p.waitForTimeout(150);
};
await p.goto(process.argv[2] ?? 'http://localhost:4299');
await p.waitForTimeout(400);
await zdjecie('menu', false);
await p.getByRole('button', { name: 'Nowa gra' }).click();
await zdjecie('nowa');
await p.getByRole('button', { name: 'Zacznij karierę' }).click();
await p.waitForSelector('.powloka');
await zdjecie('klub-start');

const s = testowaGra('warsztat');
s.samouczek = 99; s.zdarzenie = null; s.oferty = [];
await pokaz(s, 'klub');
await zdjecie('sponsorzy');
zastosujAkcje(s, { typ: 'podpiszSponsora', oferta: 2 });
zastosujAkcje(s, { typ: 'mianujKapitana', zawodnik: hierarchia(s)[1]!.z.id });
mojKlub(s).saldo = 9000;
const uczen = mojaKadra(s).find((z) => moznaNauczyc(z).zadania.length)!;
zastosujAkcje(s, { typ: 'zacznijNauke', zawodnik: uczen.id, cel: { zadanie: moznaNauczyc(uczen).zadania[0]! } });
for (let i = 0; i < 5; i++) zapamietajMecz(s, mojKlub(s).taktyka);
s.sezon.tydzien = 3;
await pokaz(s, 'klub'); await zdjecie('odprawa');
await pokaz(s, 'kadra'); await zdjecie('kadra');
await p.locator('td .link').nth(5).click(); await zdjecie('karta', false); await p.keyboard.press('Escape');
await pokaz(s, 'trening'); await zdjecie('trening');
zastosujAkcje(s, { typ: 'wyslijSkauta', region: 'miasto' });
await pokaz(s, 'sztab'); await zdjecie('sztab');
await pokaz(s, 'finanse'); await zdjecie('finanse');
await b.close();
console.log(bledy.length ? bledy.join('\n') : 'Bez błędów w konsoli.');

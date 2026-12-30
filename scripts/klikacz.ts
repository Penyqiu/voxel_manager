/**
 * Klika po całej grze jak ktoś bez planu i zbiera wyjątki, dziwne napisy i to, co wystaje poza ekran.
 * `node scripts/klikacz.ts [adres] [kliknięć na stan] [stany] [niska]`. Z `niska` pomija ekrany i klika w meczu 3D. Strona musi być już zbudowana i podana przez `vite preview`.
 */
import { chromium, type Page } from '@playwright/test';
import type { useGra } from '../src/state/gra.ts';
import type { StanGry } from '../src/sim/model/typy.ts';
import { los, nowyRng, szansa, wybierz } from '../src/sim/rng/rng.ts';
import { mojKlub } from '../src/sim/stan.ts';
import { kariera, losowy, PRZYJMUJE, rozsadny } from './automat.ts';

const [, , adres = 'http://localhost:4299', ile = '25', tylko = '', grafika = 'tekst'] = process.argv;
/** Stany z różnych miejsc kariery: pierwszy tydzień, środek sezonu, zima, awans, zagranica i Europa. */
const stany = new Map<string, StanGry>();
const dodaj = (nazwa: string, s: StanGry) => { if (!stany.has(nazwa)) { const x = structuredClone(s); x.samouczek = 99; x.odsloniete = true; stany.set(nazwa, x); } };
kariera({ seed: 'klik-a', sezony: 2, gracz: losowy, losowo: true, poTygodniu: (s) => { dodaj(`losowy-${s.sezon.tydzien}`, s); if (s.ekrany.length) dodaj(`przelom-${s.ekrany[0]!.typ}`, s); } });
for (const n of [...stany.keys()]) if (n.startsWith('losowy') && !['losowy-1', 'losowy-7', 'losowy-13', 'losowy-20'].includes(n)) stany.delete(n);
PRZYJMUJE.praca = true;
for (const seed of ['polowanie3', 'polowanie5']) kariera({ seed, sezony: 9, gracz: (s, r) => {
  s.renoma = Math.max(s.renoma, 70);
  if (mojKlub(s).zagranica && s.sezon.tydzien === 6) dodaj('zagranica-jesien', s);
  if (mojKlub(s).zagranica && s.sezon.tydzien === 14) dodaj('zagranica-zima', s);
  if (s.europa && s.sezon.tydzien === 5) dodaj('europa', s);
  if (s.ofertaPracy) dodaj('telefon', s);
  if (s.sezon.rok > 6 && s.sezon.tydzien === 23) dodaj('koniec-sezonu', s);
  if (s.hala || s.sezon.tydzien === 12) dodaj('hala', s);
  rozsadny(s, r);
}, poTygodniu: (s) => { for (const e of s.ekrany) dodaj(`przelom-${e.typ}`, { ...s, ekrany: [e] }); } });
console.log(`Stany (${stany.size}): ${[...stany.keys()].join(', ')}`);

const EKRANY = ['klub', 'kadra', 'taktyka', 'trening', 'raport', 'liga', 'transfery', 'finanse', 'stadion', 'historia', 'juniorzy', 'trener', 'sztab', 'hala', 'zapisy', 'ustawienia'] as const;
const bledy = new Map<string, string>();
/** Ile razy kliknięto który napis, żeby było widać, że klikacz naprawdę chodzi po grze. */
const klikniete = new Map<string, number>();
let [tygodni, meczow, klatek] = [0, 0, 0];
const b = await chromium.launch({ channel: 'msedge' });

async function ogladaj(p: Page, gdzie: string): Promise<void> {
  const w = await p.evaluate(() => {
    const tekst = document.body.innerText;
    const zly = tekst.match(/.{0,50}(undefined|NaN|\[object|Infinity|\{\w+\}).{0,30}/)?.[0];
    return { zly, szeroko: document.documentElement.scrollWidth > innerWidth + 1, pusto: tekst.trim().length < 20 };
  });
  if (w.zly) bledy.set(`napis ${w.zly}`, gdzie);
  if (w.szeroko) bledy.set(`szerzej niż ekran: ${gdzie.split(' ').slice(1, 3).join(' ')}`, gdzie);
  if (w.pusto) bledy.set(`pusty ekran: ${gdzie.split(' ')[1]}`, gdzie);
}

async function przeklikaj(nazwa: string, stan: StanGry, width: number, height: number): Promise<void> {
  const p = await b.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(1500);
  let gdzie = nazwa;
  p.on('console', (m) => { if (m.type() === 'error') bledy.set(m.text().slice(0, 300), gdzie); });
  p.on('pageerror', (e) => bledy.set(`${e.message} ${e.stack?.split('\n')[1] ?? ''}`, gdzie));
  await p.addInitScript((g) => localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, animacje: g !== 'tekst', grafika: g })), grafika);
  await p.goto(adres);
  const wstaw = (e: string) => p.evaluate(([s, x]) => { (window as unknown as { __gra: typeof useGra }).__gra.setState({ stan: s, ekran: x as 'klub', komunikat: null, mecz: null, liczy: false }); }, [stan, e] as const);
  if (grafika === 'tekst') for (const e of EKRANY) {
    gdzie = `${nazwa} ${e} ${width}`;
    await wstaw(e);
    await p.waitForTimeout(60);
    await ogladaj(p, gdzie);
    const n = await p.locator('.podstrony button').count();
    for (let i = 1; i < n; i++) { await p.locator('.podstrony button').nth(i).click().catch(() => {}); await ogladaj(p, `${gdzie} podstrona ${i}`); }
  }
  // Po obejrzeniu wszystkiego klika na oślep, także przez kolejne tygodnie.
  const r = nowyRng(nazwa.length * 31 + width);
  await wstaw('klub');
  const slad: string[] = [];
  let mecz = false;
  for (let i = 0; i < Number(ile); i++) {
    // W trybie 3D liczy się mecz, więc wszystko po drodze do niego znika.
    if (grafika !== 'tekst' && !mecz && i % 3 === 0) await p.evaluate(() => {
      const g = (window as unknown as { __gra: typeof useGra }).__gra;
      const s = structuredClone(g.getState().stan);
      if (!s) return;
      Object.assign(s, { zdarzenie: null, oferty: [], ekrany: s.koniecGry ? s.ekrany : [] });
      g.setState({ stan: s });
      return g.getState().dalej();
    }).catch(() => {});
    if (grafika !== 'tekst' && await p.locator('canvas').count()) {
      klatek++;
      // Celowanie przeciąganiem, klawisze i obrót telefonu w trakcie gry.
      if (szansa(r, 0.3)) { const x = () => 40 + Math.floor(los(r) * (width - 80)); await p.mouse.move(x(), height * 0.6); await p.mouse.down(); await p.mouse.move(x(), height * (0.2 + los(r) * 0.6), { steps: 3 }); await p.mouse.up(); }
      if (szansa(r, 0.15)) await p.keyboard.press(wybierz(r, ['Escape', 'Space', 'Enter', '1', '2', 'ArrowLeft', 'Tab']));
      if (szansa(r, 0.05)) await p.setViewportSize(szansa(r, 0.5) ? { width: height, height: width } : { width, height });
      await p.waitForTimeout(200);
    }
    const cele = await p.evaluate(() => {
      const okno = [...document.querySelectorAll('dialog[open], [role=dialog]')].at(-1) ?? document;
      return [...okno.querySelectorAll<HTMLElement>('button, select, summary, input')].flatMap((x, nr) => { x.dataset['klik'] = String(nr); return (x as HTMLButtonElement).disabled || !x.offsetParent ? [] : [{ nr, tekst: (x.innerText || x.getAttribute('aria-label') || x.tagName).slice(0, 40).replaceAll('\n', ' '), typ: x.tagName, glowny: x.classList.contains('glowny') }]; });
    }).catch(() => []);
    const dobre = cele.filter((c) => !/Pobierz|Eksport|Pełny ekran|Wczytaj|Usuń|Importuj|INPUT/.test(c.tekst));
    // Przewinięcie do końca psuje zabawę, więc trafia się rzadko.
    if (mecz && szansa(r, 0.9)) for (let j = dobre.length; j--;) if (/końca|Pomiń mecz/.test(dobre[j]!.tekst)) dobre.splice(j, 1);
    if (!dobre.length) { if (await p.locator('canvas').count() === 0) await wstaw('klub'); continue; }
    // Główny przycisk ekranu częściej, bo inaczej prawie nigdy nie dochodzi do meczu ani do następnego tygodnia.
    const glowne = dobre.filter((x) => x.glowny);
    const c = wybierz(r, glowne.length && szansa(r, grafika === 'tekst' ? 0.4 : 0.7) ? glowne : dobre);
    const wMeczu = await p.evaluate(() => (window as unknown as { __gra: typeof useGra }).__gra.getState().mecz !== null);
    if (wMeczu && !mecz) meczow++;
    mecz = wMeczu;
    slad.push(c.tekst);
    klikniete.set(c.tekst, (klikniete.get(c.tekst) ?? 0) + 1);
    gdzie = `${nazwa} ${await p.evaluate(() => (window as unknown as { __gra: typeof useGra }).__gra.getState().ekran)} ${width} ślad: ${slad.slice(-4).join(' > ')}`;
    if (c.typ === 'SELECT') await p.locator(`[data-klik="${c.nr}"]`).first().selectOption({ index: 0 }).catch(() => {});
    else await p.evaluate((nr) => document.querySelector<HTMLElement>(`[data-klik="${nr}"]`)?.click(), c.nr);
    await p.waitForTimeout(40);
    await ogladaj(p, gdzie);
    if (i % 15 === 14 && await p.evaluate(() => (window as unknown as { __gra: typeof useGra }).__gra.getState().stan === null)) await wstaw('klub');
  }
  tygodni += await p.evaluate((t) => { const s = (window as unknown as { __gra: typeof useGra }).__gra.getState().stan; return s ? Math.max(0, s.sezon.rok * 26 + s.sezon.tydzien - t) : 0; }, stan.sezon.rok * 26 + stan.sezon.tydzien);
  await p.close();
}

const praca = [...stany].filter(([n]) => new RegExp(tylko).test(n)).flatMap(([n, s]) => [[n, s, 1440, 900], [n, s, 375, 812]] as const);
await Promise.all(Array.from({ length: 5 }, async () => { for (let x = praca.shift(); x; x = praca.shift()) await przeklikaj(x[0], x[1], x[2], x[3]).catch((e: Error) => bledy.set(`klikacz: ${e.message.slice(0, 200)}`, String(x![0]))); }));
await b.close();
console.log(`Kliknięć ${[...klikniete.values()].reduce((a, x) => a + x, 0)}, różnych przycisków ${klikniete.size}, minęło tygodni ${tygodni}, otwartych meczów ${meczow}, kroków w 3D ${klatek}`);
console.log(`Błędów: ${bledy.size}`);
for (const [co, gdzie] of bledy) console.log(`- ${co}\n    ${gdzie}`);

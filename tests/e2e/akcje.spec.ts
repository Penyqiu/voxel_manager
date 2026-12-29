import { dalej, expect, nowaGra, test, zalatw, zmien } from './pomoc.ts';

type Strona = Parameters<typeof nowaGra>[0];
/** Wchodzi w mecz i zatrzymuje się na pierwszej akcji w ataku albo w obronie. */
const doAkcji = async (page: Strona, seed: string, strona: 'atak' | 'obrona', ustawienia: object = {}) => {
  await nowaGra(page, seed, { oprawa: false, powtorki: false, ...ustawienia });
  await zmien(page, (s) => { s.sezon.tydzien = 3; s.zdarzenie = null; s.oferty = []; s.samouczek = 99; });
  await zalatw(page);
  await dalej(page).click();
  await expect(page.locator('.mecz')).toBeVisible();
  const jest = await page.evaluate((co) => {
    const t = window.__gra.getState().mecz!;
    t.zMomentami = false; t.zRzutami = false; t.zSzatnia = false;
    for (let i = 0; i < 9000 && !t.koniec && t.akcja?.a.strona !== co; i++) { if (t.akcja && !t.akcja.trwa) t.zagraj(null); t.tik(0.2); }
    return t.akcja !== null;
  }, strona);
  expect(jest).toBe(true);
  await expect(page.getByLabel('Akcja na boisku')).toBeVisible();
};
const ruchy = (page: Strona) => page.evaluate(() => window.__gra.getState().mecz!.decyzje.filter((d) => d.akcja?.length).map((d) => d.akcja!.map((r) => r.typ)));

test('akcja w ataku: przeciągnięcie ustawia strzał, a czas stoi do kopnięcia', async ({ page }) => {
  await doAkcji(page, 'akcja-a', 'atak');
  const panel = page.getByLabel('Akcja na boisku');
  await expect(panel.getByRole('button', { name: 'Strzał' })).toBeFocused();
  const plansza = page.locator('.celowanie svg');
  await expect(plansza).toBeVisible();
  await page.waitForTimeout(1200);
  const faza = await page.evaluate(() => window.__gra.getState().mecz!.stan.faza);
  const pole = (await plansza.boundingBox())!;
  const tor = async () => (await page.locator('.tor').last().getAttribute('points'))!.split(' ').map((x) => x.split(',').map(Number));
  const przed = await tor();
  // Od piłki w stronę lewego słupka: czubek strzałki ma iść za palcem.
  const [px, py] = przed[0]!;
  const [gx, gy] = przed.at(-1)!;
  await page.mouse.move(pole.x + px!, pole.y + py!);
  await page.mouse.down();
  await page.mouse.move(pole.x + gx! - 40, pole.y + gy!, { steps: 6 });
  await page.mouse.up();
  const po = await tor();
  expect(po.at(-1)![0]!).toBeLessThan(gx! - 15);
  const suwak = panel.getByRole('slider');
  const moc = Number(await suwak.inputValue());
  await panel.getByRole('button', { name: 'Górą' }).click();
  await page.keyboard.press('ArrowUp');
  expect(Number(await suwak.inputValue())).toBeGreaterThan(moc);
  expect(await page.evaluate(() => window.__gra.getState().mecz!.stan.faza)).toBe(faza);
  await panel.getByRole('button', { name: 'Strzelaj' }).click();
  await expect(panel).toHaveCount(0);
  expect((await ruchy(page)).at(-1)).toEqual(['strzal']);
  const o = await page.evaluate(() => window.__gra.getState().mecz!.stan.ostatnia!);
  expect(o.akcja!.ruchy[0]).toMatchObject({ typ: 'strzal', uderzenie: 'gora' });
  expect(['gol', 'obrona', 'pudlo', 'blok']).toContain(o.wynik);
});

test('w obronie wybieramy krycie, a wybór można oddać zawodnikom', async ({ page }) => {
  await doAkcji(page, 'akcja-b', 'obrona');
  const panel = page.getByLabel('Akcja na boisku');
  for (const n of ['Wślizg', 'Krycie', 'Bramkarz']) await expect(panel.getByRole('button', { name: n })).toBeVisible();
  await panel.getByRole('button', { name: 'Krycie' }).click();
  await panel.getByRole('button', { name: 'Zasłoń' }).click();
  await expect(panel).toHaveCount(0);
  expect((await ruchy(page)).at(-1)).toEqual(['krycie']);
  await page.getByRole('button', { name: 'Przewiń do końca' }).click();
  await expect(page.getByRole('button', { name: 'Zobacz raport' })).toBeVisible();
});

test('w relacji tekstowej na telefonie akcja mieści się w oknie i da się ją rozegrać', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await doAkcji(page, 'akcja-c', 'atak', { grafika: 'tekst' });
  const panel = page.getByLabel('Akcja na boisku');
  await expect(page.locator('.celowanie.schemat svg')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  // Wszystkie przyciski naraz, bo panel może się przerysować między pomiarami.
  const brzegi = await panel.getByRole('button').evaluateAll((b) => b.map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.right] as const; }));
  expect(brzegi.length).toBeGreaterThan(1);
  for (const [lewy, prawy] of brzegi) { expect(lewy).toBeGreaterThanOrEqual(0); expect(prawy).toBeLessThanOrEqual(376); }
  await panel.getByRole('button', { name: 'Podanie' }).click();
  await panel.getByRole('button', { name: 'Podaj' }).click();
  const dalejTrwa = await page.evaluate(() => window.__gra.getState().mecz!.akcja?.ruchy.length ?? 0);
  if (dalejTrwa) await panel.getByRole('button', { name: 'Zostaw zawodnikom' }).click();
  await expect.poll(() => ruchy(page)).toEqual([['podanie']]);
});

test('wyłączone decyzje na boisku nie zatrzymują meczu', async ({ page }) => {
  await nowaGra(page, 'akcja-d', { akcje: false, oprawa: false });
  await zmien(page, (s) => { s.sezon.tydzien = 3; s.zdarzenie = null; s.oferty = []; s.samouczek = 99; });
  await zalatw(page);
  await dalej(page).click();
  await expect(page.locator('.mecz')).toBeVisible();
  const byla = await page.evaluate(() => { const t = window.__gra.getState().mecz!; t.zMomentami = false; t.zRzutami = false; t.zSzatnia = false; let b = false; for (let i = 0; i < 9000 && !t.koniec; i++) { t.tik(1); b ||= t.akcja !== null; } return [b, t.koniec]; });
  expect(byla).toEqual([false, true]);
});

test('gdy obraz 3D zniknie w trakcie akcji, celuje się dalej na schemacie', async ({ page, dozwolone }) => {
  // Biblioteka 3D wypisuje to przy sprzątaniu po utraconym obrazie.
  dozwolone.push(/WEBGL_lose_context/, /Context Lost/i);
  await doAkcji(page, 'akcja-a', 'atak');
  await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('.mecz canvas')!; (c.getContext('webgl2')!.getExtension('WEBGL_lose_context'))!.loseContext(); });
  await expect(page.locator('.celowanie.schemat .tor').last()).toBeVisible();
  await page.getByLabel('Akcja na boisku').getByRole('button', { name: 'Strzelaj' }).click();
  await expect(page.getByLabel('Akcja na boisku')).toHaveCount(0);
});

test('stracona piłka trafia do relacji jako zwykły wpis', async ({ page }) => {
  await doAkcji(page, 'akcja-c', 'atak');
  // Podanie daleko do tyłu, gdzie nikogo nie ma.
  expect(await page.evaluate(() => { const t = window.__gra.getState().mecz!; t.zagraj({ typ: 'podanie', kat: Math.PI, moc: 1 }); return t.stan.ostatnia!.wynik; })).toBe('strataAtak');
  // Wpis o zagraniu stoi w relacji jak każdy inny, a nie jak panel wyboru.
  const wpis = page.locator('.mecz li.akcja').first();
  await expect(wpis).toBeVisible({ timeout: 15_000 });
  expect(await wpis.evaluate((e) => getComputedStyle(e).position)).not.toBe('absolute');
  expect(await wpis.evaluate((e) => getComputedStyle(e).display)).toBe(await page.locator('.mecz ol li:not(.akcja)').first().evaluate((e) => getComputedStyle(e).display));
});

test('nauka pierwszej akcji prowadzi przez trzy kroki i nie wraca po rozegraniu', async ({ page }) => {
  await doAkcji(page, 'akcja-a', 'atak');
  const nauka = page.getByLabel('Nauka akcji');
  await expect(nauka).toContainText('Czas stoi');
  const panel = page.getByLabel('Akcja na boisku');
  await panel.getByRole('button', { name: 'Strzał' }).click();
  await expect(nauka).toContainText('Wyceluj');
  await nauka.getByRole('button', { name: 'Dalej' }).click();
  await expect(nauka).toContainText('Zagraj');
  // Karteczka nie zasłania żadnego przycisku pulpitu.
  await panel.getByRole('button', { name: 'Strzelaj' }).click();
  await expect(panel).toHaveCount(0);
  const u = await page.evaluate(() => JSON.parse(localStorage.getItem('b-klasa-ustawienia')!) as { umieAtak: boolean; umieObrone: boolean });
  expect(u).toMatchObject({ umieAtak: true });
  expect(u.umieObrone ?? false).toBe(false);
});

test('nauka akcji mieści się na telefonie i da się ją pominąć', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await doAkcji(page, 'akcja-b', 'obrona');
  const nauka = page.getByLabel('Nauka akcji');
  await expect(nauka).toContainText('Teraz bronimy');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'zrzuty/nauka-375.png' });
  await nauka.getByRole('button', { name: 'Pomiń naukę' }).click();
  await expect(nauka).toHaveCount(0);
  await expect(page.getByLabel('Akcja na boisku')).toBeVisible();
});

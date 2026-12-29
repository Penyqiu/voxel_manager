import { dalej, expect, nowaGra, odpowiadajWChwilach, stan, test, zalatw, zmien } from './pomoc.ts';

const doMeczu = async (page: Parameters<typeof nowaGra>[0]) => {
  await zmien(page, (s) => { s.sezon.tydzien = 3; s.zdarzenie = null; s.oferty = []; s.samouczek = 99; });
  await zalatw(page);
  await dalej(page).click();
  await expect(page.locator('.mecz')).toBeVisible();
};

test('zmiana i korekta taktyki działają, a wynik na ekranie trafia do ligi', async ({ page }) => {
  await nowaGra(page, 'mecz-a');
  await doMeczu(page);
  await expect(page.locator('canvas')).toBeVisible();
  // Ten test liczy decyzje, więc chwile meczowe rozstrzyga asystent. Mają osobny test niżej.
  await page.evaluate(() => { window.__gra.getState().mecz!.zMomentami = false; window.__gra.getState().mecz!.zRzutami = false; window.__gra.getState().mecz!.zAkcjami = false; });
  await page.keyboard.press('4');
  await page.waitForFunction(() => window.__gra.getState().mecz!.sekunda > 1200, null, { timeout: 60_000 });
  const przed = await page.evaluate(() => window.__gra.getState().mecz!.zdarzenia.map((z) => `${z.sekunda}${z.typ}`));
  await page.getByRole('button', { name: 'Zmiany i taktyka' }).click();
  await expect(page.getByText('PAUZA')).toBeVisible();
  await page.getByRole('list', { name: 'Na boisku' }).getByRole('button').nth(8).click();
  await page.getByRole('list', { name: 'Ławka' }).getByRole('button').nth(2).click();
  await expect(page.getByText(/^Czeka:/)).toBeVisible();
  await page.locator('.trener').getByRole('button', { name: 'wysoki' }).click();
  await page.getByRole('button', { name: 'Zmień taktykę i graj dalej' }).click();
  await page.getByRole('button', { name: 'Przewiń do końca' }).click();
  const m = await page.evaluate(() => { const t = window.__gra.getState().mecz!; return { wynik: t.wynik, zdarzenia: t.zdarzenia.map((z) => `${z.sekunda}${z.typ}`), decyzji: t.decyzje.length }; });
  expect(m.decyzji).toBe(2);
  expect(m.zdarzenia.slice(0, przed.length)).toEqual(przed);
  await expect(page.getByTestId('wynik')).toHaveText(m.wynik.join(':'));
  await page.getByRole('button', { name: 'Zobacz raport' }).click();
  await expect(page.locator('.wielki-wynik strong')).toHaveText(m.wynik.join(':'));
  const s = await stan(page);
  expect(s.sezon.mecze.find((x) => x.id === s.raport!.meczId)!.wynik).toEqual(m.wynik);
  expect(s.raport!.przyczyny.length).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.przyczyny li')).toHaveCount(s.raport!.przyczyny.length + (s.raport!.odprawa ? 1 : 0));
});

test('bez WebGL mecz idzie jako relacja tekstowa', async ({ page }) => {
  await page.addInitScript(() => {
    const stare = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, typ: string, ...r: unknown[]) {
      return typ.startsWith('webgl') ? null : (stare as (...a: unknown[]) => unknown).call(this, typ, ...r);
    } as typeof stare;
  });
  await odpowiadajWChwilach(page);
  await nowaGra(page, 'bez-webgl', { predkosc: 4 });
  await doMeczu(page);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.getByText('RELACJA TEKSTOWA')).toBeVisible();
  await page.getByRole('button', { name: /^Okrzyki/ }).click();
  await page.getByRole('button', { name: 'Do przodu!' }).click();
  await expect(page.getByText('Okrzyki: zostało 2')).toBeVisible();
  // Przerwa czeka na decyzję trenera i nie mija sama.
  const szatnia = page.getByLabel('Rozmowa w szatni');
  await expect(szatnia).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(700);
  await expect(szatnia).toBeVisible();
  await szatnia.getByRole('button', { name: 'Żartem' }).click();
  await expect(szatnia).toHaveCount(0);
  await expect(page.getByText(/Rozmowa podniosła na duchu/)).toBeVisible();
  await page.getByRole('button', { name: 'Zobacz raport' }).click({ timeout: 90_000 });
  await expect(page.getByRole('heading', { name: /Dlaczego|Skąd ten remis/ })).toBeVisible();
  await page.locator('.menu-boczne').getByRole('button', { name: 'Stadion' }).click();
  await expect(page.getByText('Widok 3D jest wyłączony')).toBeVisible();
});

test('dwadzieścia wejść i wyjść z meczu nie zostawia pamięci', async ({ page, context }) => {
  await nowaGra(page, 'pamiec');
  await zmien(page, (s) => { s.sezon.tydzien = 3; s.zdarzenie = null; s.oferty = []; s.samouczek = 99; });
  const cdp = await context.newCDPSession(page);
  const sterta = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6; };
  const pomiary: number[] = [];
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => window.__gra.getState().dalej());
    await expect(page.locator('canvas')).toBeVisible();
    await page.waitForTimeout(150);
    await page.evaluate(() => window.__gra.setState({ mecz: null, ekran: 'klub' }));
    await expect(page.locator('canvas')).toHaveCount(0);
    if (i === 4 || i === 19) pomiary.push(await sterta());
  }
  console.log(`sterta po 5 i po 20 wejściach: ${pomiary.map((x) => x.toFixed(1)).join(' i ')} MB`);
  expect(pomiary[1]! - pomiary[0]!).toBeLessThan(6);
});

test('w kluczowej chwili mecz staje, a wybór trafia do relacji i do wyniku', async ({ page }) => {
  await nowaGra(page, 'chwile');
  await doMeczu(page);
  const panel = page.getByLabel('Decyzja trenera');
  await page.evaluate(() => { const t = window.__gra.getState().mecz!; t.zAkcjami = false; for (let i = 0; i < 9000 && !t.moment; i++) { if (t.szatnia) t.wyjdzZSzatni('spokojna'); if (t.rzut) t.wybierzRzut(0); t.tik(1); } });
  await expect(panel).toBeVisible();
  const faza = await page.evaluate(() => window.__gra.getState().mecz!.stan.faza);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__gra.getState().mecz!.stan.faza)).toBe(faza);
  await panel.locator('.wybory button').nth(1).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole('button', { name: 'Przewiń do końca' }).click();
  const m = await page.evaluate(() => { const t = window.__gra.getState().mecz!; return { wynik: t.wynik, chwile: t.zdarzenia.filter((z) => z.typ === 'moment').map((z) => z.moment!.wybor) }; });
  expect(m.chwile[0]).toBe(1);
  await expect(page.locator('.relacja li.moment').first()).toContainText('DECYZJA');
  await page.getByRole('button', { name: 'Zobacz raport' }).click();
  await expect(page.locator('.wielki-wynik strong')).toHaveText(m.wynik.join(':'));
});

test('przy karnym mecz staje, a wybór z klawiatury trafia do wyniku', async ({ page }) => {
  await nowaGra(page, 'karny');
  await doMeczu(page);
  const panel = page.getByLabel('Wybór rzutu');
  await page.evaluate(() => {
    const t = window.__gra.getState().mecz!;
    t.zMomentami = false; t.zAkcjami = false;
    // Rywal dostaje karnego, a potem my: oba razy gra ma zapytać.
    t.stan.nastepna = { typ: 'karny', druzyna: t.strona === 0 ? 1 : 0, kontra: 0 };
    for (let i = 0; i < 900 && !t.rzut; i++) t.tik(0.5);
  });
  await expect(panel.getByText('W którą stronę rzuca się bramkarz?')).toBeVisible();
  const faza = await page.evaluate(() => window.__gra.getState().mecz!.stan.faza);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__gra.getState().mecz!.stan.faza)).toBe(faza);
  await panel.getByRole('button', { name: 'Prawo' }).click();
  await expect(panel).toHaveCount(0);
  expect(await page.evaluate(() => window.__gra.getState().mecz!.stan.ostatnia!.rzut!.bramkarz)).toBe(2);
  await page.evaluate(() => {
    const t = window.__gra.getState().mecz!;
    t.stan.nastepna = { typ: 'karny', druzyna: t.strona, kontra: 0 };
    for (let i = 0; i < 900 && !t.rzut; i++) t.tik(0.5);
  });
  await expect(panel.getByText('Rzut karny. Gdzie uderzyć?')).toBeVisible();
  await panel.getByRole('button', { name: 'Podcinka' }).press('Enter');
  await panel.getByRole('button', { name: 'Środek' }).press('Enter');
  await expect(panel).toHaveCount(0);
  const o = await page.evaluate(() => { const t = window.__gra.getState().mecz!; return { rzut: t.stan.ostatnia!.rzut, kody: t.decyzje.map((d) => d.rzut) }; });
  expect(o.rzut).toMatchObject({ miejsce: 1, sposob: 2 });
  expect(o.kody).toEqual([3, 6]);
  // Trzeci karny: tym razem wybór wprost na bramce na obrazie.
  await page.evaluate(() => {
    const t = window.__gra.getState().mecz!;
    t.stan.nastepna = { typ: 'karny', druzyna: t.strona, kontra: 0 };
    for (let i = 0; i < 900 && !t.rzut; i++) t.tik(0.5);
  });
  await expect(panel).toBeVisible();
  await page.locator('.na-bramce polygon').nth(2).click();
  await expect(panel).toHaveCount(0);
  expect(await page.evaluate(() => window.__gra.getState().mecz!.stan.ostatnia!.rzut!.miejsce)).toBe(2);
});

test('mecz pucharowy pokazuje rundę, a wynik i karne trafiają do raportu', async ({ page }) => {
  await nowaGra(page, 'puchar');
  await zmien(page, (s) => { s.sezon.tydzien = 12; s.zdarzenie = null; s.oferty = []; s.samouczek = 99; });
  await zalatw(page);
  await page.locator('.menu-boczne').getByRole('button', { name: 'Klub' }).click();
  await expect(page.getByText('Puchar gminny, 1/8 finału').first()).toBeVisible();
  await dalej(page).click();
  await expect(page.locator('.mecz')).toBeVisible();
  const w = await page.evaluate(() => {
    const t = window.__gra.getState().mecz!;
    t.zAkcjami = false;
    for (let i = 0; i < 9000 && !t.szatnia; i++) { if (t.moment) t.wybierzWMomencie(0); if (t.rzut) t.wybierzRzut(0); t.tik(1); }
    t.wyjdzZSzatni('ostra');
    t.doKonca();
    return { wynik: t.wynik, karne: t.karne };
  });
  await page.getByRole('button', { name: 'Zobacz raport' }).click();
  await expect(page.locator('.raport').getByText('PUCHAR GMINNY', { exact: true })).toBeVisible();
  const s = await stan(page);
  expect({ wynik: s.raport!.wynik, karne: s.raport!.karne ?? null }).toEqual(w);
  expect(s.puchar!.runda).toBe(2);
  await page.locator('.menu-boczne').getByRole('button', { name: 'Liga' }).click();
  await page.getByRole('button', { name: 'Puchar gminny' }).click();
  await expect(page.getByText('ĆWIERĆFINAŁ')).toBeVisible();
});

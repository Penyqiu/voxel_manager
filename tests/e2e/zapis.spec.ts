import { readFileSync } from 'node:fs';
import { dalej, expect, nowaGra, stan, test, zalatw, zmien } from './pomoc.ts';

test('po odświeżeniu strony stan jest identyczny', async ({ page }) => {
  await nowaGra(page, 'zapis-a');
  await zalatw(page);
  await dalej(page).click();
  await page.waitForFunction(() => window.__gra.getState().stan!.sezon.tydzien === 1);
  await page.waitForTimeout(400);
  const przed = await stan(page);
  await page.reload();
  await page.getByRole('button', { name: /Kontynuuj/ }).click();
  await expect(page.locator('.powloka')).toBeVisible();
  expect(await stan(page)).toEqual(przed);
});

test('zamknięcie gry w trakcie meczu wraca do chwili przed meczem', async ({ page }) => {
  await nowaGra(page, 'zapis-b');
  await zmien(page, (s) => { s.sezon.tydzien = 3; s.zdarzenie = null; s.oferty = []; s.samouczek = 99; });
  const przed = await stan(page);
  await dalej(page).click();
  await expect(page.locator('.mecz')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /Kontynuuj/ }).click();
  await expect(dalej(page)).toContainText('Zagraj mecz');
  expect(await stan(page)).toEqual(przed);
});

test('miejsca zapisu, eksport, import i uszkodzony plik', async ({ page }) => {
  await nowaGra(page, 'zapis-c');
  const przed = await stan(page);
  await page.getByRole('button', { name: 'Zapisy' }).click();
  await page.locator('.zapis').nth(1).getByRole('button', { name: 'Zapisz tutaj' }).click();
  await expect(page.getByText('Gra zapisana.')).toBeVisible();
  const [plik] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Eksportuj do pliku' }).click()]);
  const tekst = readFileSync(await plik.path(), 'utf8');
  const wejscie = page.locator('input[type=file]');
  const wgraj = (t: string) => wejscie.setInputFiles({ name: 'gra.json', mimeType: 'application/json', buffer: Buffer.from(t) });
  // Trzy rodzaje uszkodzeń: urwany plik, zły kształt, niespójne dane. Gra zostaje przy swoim stanie.
  const popsuty = JSON.parse(tekst);
  popsuty.kluby[0].kadra[0] = 999999;
  for (const zly of [tekst.slice(0, 5000), '{"wersja":1}', JSON.stringify(popsuty), JSON.stringify({ ...JSON.parse(tekst), wersja: 99 })]) {
    await wgraj(zly);
    await expect(page.locator('.komunikat.zly')).toBeVisible();
    await page.locator('.komunikat.zly').click();
    expect(await stan(page)).toEqual(przed);
  }
  await zmien(page, (s) => { s.wiadomosci = []; });
  await wgraj(tekst);
  await expect(page.locator('nav [aria-current=page]')).toHaveText(/^Klub/);
  expect(await stan(page)).toEqual(przed);
});

test('zepsuty autozapis proponuje poprzedni', async ({ page }) => {
  await nowaGra(page, 'zapis-d');
  await zalatw(page);
  await dalej(page).click();
  await page.waitForFunction(() => window.__gra.getState().stan!.sezon.tydzien === 1);
  await page.waitForTimeout(400);
  await page.evaluate(() => new Promise<void>((ok) => {
    const o = indexedDB.open('b-klasa');
    o.onsuccess = () => {
      const m = o.result.transaction('zapisy', 'readwrite').objectStore('zapisy');
      const g = m.get('auto');
      g.onsuccess = () => { m.put({ ...g.result, dane: '{"popsute' }, 'auto').onsuccess = () => { o.result.close(); ok(); }; };
    };
  }));
  await page.reload();
  await page.getByRole('button', { name: /Kontynuuj/ }).click();
  await expect(page.locator('.komunikat.zly')).toContainText('poprzedni autozapis');
  await page.getByRole('button', { name: 'Wczytaj lub importuj' }).click();
  await page.locator('.zapis', { hasText: 'Poprzedni autozapis' }).getByRole('button', { name: 'Wczytaj' }).click();
  await expect(page.locator('.powloka')).toBeVisible();
});

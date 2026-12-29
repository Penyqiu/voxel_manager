import { expect, nowaGra, odpowiadajWChwilach, podstrona, stan, test, zmien } from './pomoc.ts';

test('nowy gracz kończy pierwszą kolejkę, idąc tylko za samouczkiem', async ({ page }) => {
  await odpowiadajWChwilach(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await page.getByRole('button', { name: 'Zacznij karierę' }).click();
  const samouczek = page.getByLabel('Samouczek');
  await expect(samouczek).toBeVisible();
  // Klikamy wyłącznie to, co wskazuje samouczek, oraz decyzje, które gra sama podsuwa.
  for (let i = 0; i < 40 && !(await stan(page)).raport; i++) {
    const rozumiem = samouczek.getByRole('button', { name: 'Rozumiem' });
    const wybor = page.locator('section[aria-label="Zdarzenie"] .wybory button');
    const oferta = page.getByRole('button', { name: 'Odrzuć ofertę' });
    if (await page.locator('.mecz').count()) {
      await page.getByRole('button', { name: 'x4' }).click();
      await page.getByLabel('Rozmowa w szatni').getByRole('button', { name: 'Spokojnie' }).click({ timeout: 90_000 });
      await page.getByRole('button', { name: 'Zobacz raport' }).click({ timeout: 90_000 });
      await expect(page.getByRole('heading', { name: /^Dlaczego (wygraliśmy|przegraliśmy)|Skąd ten remis/ })).toBeVisible();
    } else if (await wybor.count()) await wybor.first().click();
    else if (await oferta.count()) await oferta.first().click();
    else if (await rozumiem.count()) await rozumiem.click();
    else await page.locator('.wskazany button, button.wskazany').first().click();
    // Ekran meczu doczytuje się osobno, więc czekamy, aż naprawdę się pokaże.
    await page.waitForFunction(() => { const g = window.__gra.getState(); return !g.liczy && (!g.mecz || document.querySelector('.mecz') !== null); });
  }
  const s = await stan(page);
  expect(s.sezon.mecze.filter((m) => m.kolejka === 1 && m.wynik)).toHaveLength(40);
  await expect(samouczek).toContainText('Dlaczego taki wynik?');
  await samouczek.getByRole('button', { name: 'Rozumiem' }).click();
  await expect(samouczek).toHaveCount(0);
});

test('samouczek pokazuje wyjście, gdy zawodnik ze składu nie może grać', async ({ page }) => {
  await nowaGra(page, 'nieobecny');
  await zmien(page, (s) => {
    s.samouczek = 5; s.sezon.tydzien = 3; s.zdarzenie = null; s.oferty = [];
    s.zawodnicy[s.kluby[s.klubGracza - 1]!.taktyka.sklad[4]!]!.nieobecny = 2;
  });
  const wskazany = page.locator('.wskazany button, button.wskazany');
  await wskazany.click();
  await expect(wskazany).toHaveText('Wybierz skład za mnie');
  await wskazany.click();
  await expect(wskazany).toContainText('Zagraj mecz');
});

test('nowa kariera zaczyna od pięciu ekranów, a gracz może odsłonić resztę', async ({ page }) => {
  await nowaGra(page, 'odslony', {}, false);
  const menu = page.getByRole('navigation', { name: 'Ekrany klubu' });
  for (const n of ['Klub', 'Kadra', 'Taktyka', 'Trening', 'Liga']) await expect(menu.getByRole('button', { name: new RegExp(`^${n}`) })).toBeVisible();
  for (const n of ['Transfery', 'Stadion', 'Historia']) await expect(menu.getByRole('button', { name: n })).toHaveCount(0);
  await menu.getByRole('button', { name: 'Taktyka' }).click();
  await expect(page.locator('.podstrony')).toHaveCount(0);
  await zmien(page, (s) => { s.sezon.tydzien = 3; });
  await expect(menu.getByRole('button', { name: 'Finanse' })).toContainText('nowe');
  await menu.getByRole('button', { name: 'Pokaż wszystko' }).click();
  await expect(menu.getByRole('button', { name: 'Historia' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Pokaż wszystko' })).toHaveCount(0);
  await podstrona(page, 'Stałe fragmenty');
  await expect(page.getByRole('heading', { name: 'Stałe fragmenty' })).toBeVisible();
});

test('w pierwszym tygodniu ekran klubu jest krótki, a reszta dochodzi z czasem', async ({ page }) => {
  await nowaGra(page, 'lekko', {}, false);
  await zmien(page, (s) => { s.samouczek = 99; s.zdarzenie = null; });
  await page.evaluate(() => window.__gra.getState().przejdz('klub'));
  const panele = page.locator('main .panel');
  await expect(page.getByText('Cel:', { exact: false }).first()).toBeVisible();
  await expect(page.locator('.podstrony')).toHaveCount(0);
  await page.screenshot({ path: 'zrzuty/pierwszy-tydzien.png', fullPage: true });
  for (const n of ['Obóz przygotowawczy', 'Kto będzie na koszulkach?']) await expect(page.getByText(n)).toHaveCount(0);
  await zmien(page, (s) => { s.odsloniete = true; });
  await expect(page.getByText('Kto będzie na koszulkach?').first()).toBeVisible();
  // Reszta czeka na podstronach, więc po odsłonięciu wszystkiego okienek nadal jest mało, a treść jest o dotknięcie dalej.
  await expect(page.locator('.podstrony button')).toHaveText(['Liga', 'Zarząd', 'Rywale', 'Wieś']);
  expect(await panele.count()).toBeLessThanOrEqual(6);
});

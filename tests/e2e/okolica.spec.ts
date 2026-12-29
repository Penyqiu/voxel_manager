import { dalej, expect, nowaGra, podstrona, stan, test, zmien } from './pomoc.ts';

const miesciSie = (page: Parameters<typeof stan>[0]) => page.evaluate(() => ({
  nad: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  poza: [...document.querySelectorAll('main .panel, main .tabela')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className),
}));

test('zakupy do szatni: jeden na miesiąc i naprawa', async ({ page }) => {
  await nowaGra(page, 'szatnia-zakupy');
  await zmien(page, (s) => { s.samouczek = 99; });
  await page.locator('.menu-boczne').getByRole('button', { name: 'Sztab i kibice' }).click();
  await podstrona(page, 'Szatnia');
  const g = page.locator('.gadzety');
  await g.locator('li', { hasText: 'Klubowy grill' }).getByRole('button', { name: /Kup za/ }).click();
  await expect(g.locator('li', { hasText: 'Klubowy grill' })).toContainText('Działa');
  await expect(g.locator('li', { hasText: 'Autokar' }).getByRole('button')).toBeDisabled();
  await zmien(page, (s) => { s.gadzety[s.klubGracza]![0]!.zepsuty = true; });
  await g.getByRole('button', { name: /Napraw za/ }).click();
  expect((await stan(page)).gadzety[(await stan(page)).klubGracza]).toEqual([{ co: 'grill', zepsuty: false }]);
  await page.locator('.menu-boczne').getByRole('button', { name: /^Klub/ }).click();
  await podstrona(page, 'Wieś');
  await expect(page.locator('.wies li')).toHaveCount(5);
});

for (const [nazwa, width, height] of [['komputer', 1280, 800], ['telefon', 375, 740]] as const) {
  test(`turniej w hali od zgłoszenia do końca, ${nazwa}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await nowaGra(page, 'hala-e2e', { grafika: 'niska' });
    await zmien(page, (s) => { s.samouczek = 99; s.sezon.tydzien = 14; s.zdarzenie = null; s.oferty = []; });
    const liga = JSON.stringify((await stan(page)).sezon.mecze);
    await page.getByRole('button', { name: 'Zgłoś drużynę' }).click();
    await expect(page.locator('.hala')).toBeVisible();
    expect(await miesciSie(page)).toEqual({ nad: 0, poza: [] });
    // Zmiana jednego z czterech zawodników i stylu.
    const pole = page.getByRole('group', { name: 'Zawodnicy w polu' }).getByRole('button');
    await pole.nth(0).click();
    await expect(page.getByRole('button', { name: 'Gramy' })).toBeDisabled();
    await pole.nth(6).click();
    await page.getByRole('button', { name: /^Kontra od bandy/ }).click();
    await page.getByRole('button', { name: 'Gramy' }).click();
    await expect(page.locator('.pokaz-hali canvas')).toBeVisible();
    await expect(page.getByTestId('wynik-hali')).toHaveText('0:0');
    expect(await miesciSie(page)).toEqual({ nad: 0, poza: [] });
    await page.getByRole('button', { name: '4×' }).click();
    await expect(page.locator('.relacja-hali li').nth(1)).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Pomiń do końca' }).click();
    const s = await stan(page);
    const m = s.hala!.mecze[s.hala!.ostatni!.mecz]!;
    await expect(page.locator('.hala .afisz b').first()).toContainText(`${m.wynik![0]}:${m.wynik![1]}`);
    const bez = page.getByRole('button', { name: 'Rozegraj bez oglądania' });
    for (let i = 2; await bez.count(); i++) { expect(i).toBeLessThan(6); await bez.click(); await expect.poll(async () => { const h = (await stan(page)).hala!; return h.stan === 'koniec' || h.runda >= i + 1; }).toBe(true); }
    expect((await stan(page)).hala!.stan).toBe('koniec');
    expect(await miesciSie(page)).toEqual({ nad: 0, poza: [] });
    expect(JSON.stringify((await stan(page)).sezon.mecze)).toBe(liga);
    await page.getByRole('button', { name: 'Wróć do klubu' }).click();
    await expect(dalej(page)).toBeVisible();
  });
}

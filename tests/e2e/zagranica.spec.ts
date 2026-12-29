import { expect, nowaGra, stan, test, zmien } from './pomoc.ts';

for (const [nazwa, width, height] of [['komputer', 1280, 800], ['telefon', 375, 812]] as const) {
  test(`propozycje po sezonie, wyjazd za granicę i skrót tygodnia: ${nazwa}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await nowaGra(page, 'emigracja');
    const szeroko = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const pokaz = () => zmien(page, (s) => {
      s.samouczek = 99;
      s.ekrany = [{ typ: 'propozycje', rok: 1998, klub: 'Próba', poziom: 8, oferty: [
        { klub: 65, nazwa: s.kluby[64]!.nazwa, poziom: 7, sila: 46.1, miejsce: 4, mnoznik: 1.3 },
        { klub: 83, kraj: 'szkocja', nazwa: 'Tartan Kiltmore', poziom: 4, sila: 63.2, miejsce: 6, mnoznik: 1.5 },
      ] }];
    });
    await pokaz();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Telefon się urywa');
    await expect(page.getByRole('button', { name: 'Podpisz umowę' })).toBeDisabled();
    expect(await szeroko()).toBe(0);
    await page.getByRole('button', { name: 'Zostaję w klubie' }).click();
    await expect(page.locator('.powloka')).toBeVisible();
    expect((await stan(page)).kluby).toHaveLength(80);

    await pokaz();
    await page.locator('.wybory button').nth(1).click();
    await expect(page.getByText('Tego nie da się cofnąć')).toBeVisible();
    // Rozmowa o warunkach: skromna prośba przechodzi, a umowa ją zapisuje.
    const warunki = page.getByLabel('Warunki pracy');
    await zmien(page, (s) => { s.renoma = 90; });
    await expect(warunki.getByRole('button', { name: 'Poproś o te warunki' })).toBeDisabled();
    await warunki.locator('.wiersz-ust').nth(0).getByRole('button').nth(1).click();
    await warunki.locator('.wiersz-ust').nth(1).getByRole('button').nth(1).click();
    expect(await szeroko()).toBe(0);
    await warunki.getByRole('button', { name: 'Poproś o te warunki' }).click();
    await expect(page.getByText('Umowa stoi')).toBeVisible();
    await page.getByRole('button', { name: 'Podpisz umowę' }).click();
    await expect(page.locator('.powloka')).toBeVisible();
    expect((await stan(page)).klubGracza).toBe(83);
    expect((await stan(page)).portfel.mnoznik).toBeCloseTo(1.65);
    await expect(page.locator('main').getByText('Liga Kraciasta').first()).toBeVisible();

    await zmien(page, (s) => { s.zdarzenie = null; s.oferty = []; });
    await page.evaluate(async () => { window.__gra.getState().zrob({ typ: 'automatycznySklad' }); await window.__gra.getState().dalej(); });
    await page.waitForFunction(() => { const g = window.__gra.getState(); return !g.liczy && g.stan!.sezon.tydzien === 1; });
    await page.locator('.skrzynka .lista button', { hasText: 'Co się zmieniło' }).click();
    const skrot = page.locator('.skrot-tygodnia');
    await expect(skrot).toContainText('Co się zmieniło');
    await expect(skrot.getByText('Umiejętności')).toBeVisible();
    expect(await szeroko()).toBe(0);

    await page.evaluate(() => window.__gra.getState().przejdz('liga'));
    await expect(page.locator('main').getByText('Tartan Kiltmore').first()).toBeVisible();
    await page.getByRole('button', { name: 'Puchar Kobzy' }).click();
    await expect(page.locator('main').getByText('RUNDA WSTĘPNA')).toBeVisible();
    expect(await szeroko()).toBe(0);
    await page.getByRole('button', { name: /^Zagranica/ }).click();
    await page.getByRole('button', { name: 'Włochy' }).click();
    await expect(page.locator('main').getByText('Liga Makaronowa').first()).toBeVisible();
    expect(await szeroko()).toBe(0);
    for (const ekran of ['transfery', 'historia', 'finanse', 'stadion', 'juniorzy', 'kadra'] as const) {
      await page.evaluate((e) => window.__gra.getState().przejdz(e), ekran);
      await expect(page.locator('.powloka main')).toBeVisible();
    }
    await page.evaluate(() => window.__gra.getState().przejdz('trener'));
    await expect(page.getByRole('heading', { name: 'Język szatni' })).toBeVisible();
    expect(await szeroko()).toBe(0);
    // Zapis z pracą za granicą wraca po odświeżeniu.
    expect(await page.evaluate(() => window.__gra.getState().zapiszW('1' as never))).toBe(true);
    expect(await page.evaluate(() => window.__gra.getState().wczytajZ('1' as never))).toBe(true);
    expect((await stan(page)).klubGracza).toBe(83);
  });
}

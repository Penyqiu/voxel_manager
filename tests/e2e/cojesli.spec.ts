import { expect, nowaGra, test, zmien } from './pomoc.ts';

for (const [nazwa, width, height] of [['komputer', 1280, 800], ['telefon', 375, 812]] as const) {
  test(`podgląd „co, jeśli” i nawiązania za granicą: ${nazwa}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await nowaGra(page, 'cojesli');
    const szeroko = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const zdjecie = (co: string) => page.screenshot({ path: info.outputPath(`${co}.png`), animations: 'disabled' });
    await zmien(page, (s) => { s.samouczek = 99; s.zdarzenie = null; s.oferty = []; s.kluby[s.klubGracza - 1]!.saldo = 5000; });

    await page.evaluate(() => window.__gra.getState().przejdz('stadion'));
    await page.getByRole('button', { name: /^Zbuduj za/ }).first().click();
    await expect(page.locator('.co-jesli')).toContainText('Prognoza na koniec sezonu');
    await expect(page.locator('.co-jesli')).toContainText('Większe wpływy z trybun');
    expect(await szeroko()).toBe(0);
    await zdjecie('stadion');
    await page.getByRole('button', { name: 'Anuluj' }).click();

    await page.evaluate(() => window.__gra.getState().przejdz('transfery'));
    await page.getByRole('button', { name: 'Złóż ofertę' }).first().click();
    const przed = await page.locator('.co-jesli').textContent();
    await page.getByLabel(/Premia za podpis/).fill('99999');
    await expect(page.locator('.co-jesli')).not.toHaveText(przed!);
    await expect(page.locator('.co-jesli.zle')).toContainText('pod kreską');
    expect(await szeroko()).toBe(0);
    await page.locator('.co-jesli').scrollIntoViewIfNeeded();
    await zdjecie('oferta');
    await page.keyboard.press('Escape');

    await page.evaluate(() => window.__gra.getState().przejdz('sztab'));
    await expect(page.getByText(/Prognoza na koniec sezonu po zatrudnieniu/).first()).toBeVisible();
    await zdjecie('sztab');

    // Wyjazd do Hiszpanii i jedno z tamtejszych wydarzeń.
    await zmien(page, (s) => { s.ekrany = [{ typ: 'propozycje', rok: 1998, klub: 'Próba', poziom: 8, oferty: [{ klub: 83, kraj: 'hiszpania', nazwa: 'Próba', poziom: 1, sila: 75, miejsce: 6, mnoznik: 1 }] }]; });
    await page.locator('.wybory button').first().click();
    await page.getByRole('button', { name: 'Podpisz umowę' }).click();
    await expect(page.locator('.powloka')).toBeVisible();
    await zmien(page, (s) => { s.zdarzenie = { id: 'hiszpania-wiatraki', zawodnik: s.kluby[82]!.kadra[3]! }; });
    await page.evaluate(() => window.__gra.getState().przejdz('klub'));
    await expect(page.getByRole('heading', { name: 'Rycerz i wiatraki' })).toBeVisible();
    expect(await szeroko()).toBe(0);
    await zdjecie('hiszpania');
  });
}

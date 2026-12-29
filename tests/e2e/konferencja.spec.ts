import { dalej, expect, nowaGra, stan, test, zalatw, zmien } from './pomoc.ts';

for (const [nazwa, width] of [['komputer', 1280], ['telefon', 375]] as const) {
  test(`konferencja przed meczem i cytat w gazecie po nim (${nazwa})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await nowaGra(page, `prasa-${width}`);
    await zmien(page, (s) => {
      s.sezon.tydzien = 3; s.zdarzenie = null; s.oferty = []; s.prosba = null; s.samouczek = 99;
      const m = s.sezon.mecze.find((x) => x.kolejka === 1 && (x.dom === s.klubGracza || x.gosc === s.klubGracza))!;
      s.konferencja = { mecz: m.id, okazja: 'inauguracja', pytania: ['i1', 'o2'], odpowiedzi: [] };
    });
    const panel = page.getByLabel('Konferencja prasowa');
    await page.locator('.skrzynka, .menu-boczne').first().waitFor();
    if (!(await panel.isVisible())) await page.getByRole('button', { name: /Konferencja prasowa/ }).first().click();
    await expect(panel).toContainText('Pytanie 1 z 2');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `zrzuty/konferencja-${width}.png` });
    await panel.getByRole('button', { name: /Zobaczycie już w pierwszym meczu/ }).click();
    await expect(panel).toContainText('Pytanie 2 z 2');
    await panel.getByRole('button', { name: /każde gardło/ }).click();
    await expect(panel).toHaveCount(0);
    expect((await stan(page)).konferencja!.odpowiedzi).toEqual([0, 2]);
    await zalatw(page);
    await dalej(page).click();
    await page.getByRole('button', { name: 'Przewiń do końca' }).click();
    await page.getByRole('button', { name: 'Zobacz raport' }).click();
    await expect(page.locator('.gazeta .echo-prasy')).toContainText('Zobaczycie już w pierwszym meczu');
    await page.locator('.gazeta').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `zrzuty/konferencja-${width}-po.png` });
  });
}

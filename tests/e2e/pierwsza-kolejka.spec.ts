import { expect, odpowiadajWChwilach, stan, test } from './pomoc.ts';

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

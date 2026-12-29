import { expect, nowaGra, test, zmien } from './pomoc.ts';

test.describe('telefon', () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

  test('mecz jest na górze, zwinięte części pamiętają wybór, a decyzja jest o jedno dotknięcie', async ({ page }) => {
    await nowaGra(page, 'uklad');
    await zmien(page, (s) => { s.samouczek = 99; s.sezon.tydzien = 3; s.zdarzenie = null; s.prosba = null; s.konferencja = null; s.wybory = null; s.oferty = []; });
    const mecz = (await page.locator('.mecz-tygodnia').boundingBox())!;
    const skrzynka = page.locator('.skrzynka');
    expect(mecz.y).toBeLessThan((await skrzynka.boundingBox())!.y);
    await expect(page.locator('.menu-boczne button', { hasText: 'Klub' }).locator('em')).toContainText('1');
    await page.getByRole('region', { name: 'Do zrobienia' }).getByRole('button', { name: /Kto będzie na koszulkach/ }).tap();
    await expect(skrzynka.getByRole('heading', { name: 'Kto będzie na koszulkach?' })).toBeInViewport();

    const plan = page.getByLabel('Plan na mecz');
    await expect(plan).toBeHidden();
    await page.locator('.odprawa summary').tap();
    await expect(plan).toBeVisible();
    const menu = page.locator('.menu-boczne');
    await menu.getByRole('button', { name: 'Liga' }).tap();
    await menu.getByRole('button', { name: /^Klub/ }).tap();
    await expect(plan).toBeVisible();
    await expect(page.locator('.wies li').first()).toBeHidden();
  });

  test('karty w kadrze pokazują wszystko bez przewijania w bok i dają się sortować', async ({ page }) => {
    await nowaGra(page, 'karty');
    await zmien(page, (s) => { s.samouczek = 99; });
    await page.locator('.menu-boczne').getByRole('button', { name: 'Kadra' }).tap();
    const karta = page.locator('.kadra tbody tr').first();
    for (const l of ['Kondycja', 'Morale', 'Trend', 'Ocena', 'Wartość']) {
      const b = (await karta.locator(`td[data-l="${l}"]`).boundingBox())!;
      expect(b.x + b.width, l).toBeLessThanOrEqual(375);
    }
    await page.getByLabel('Sortuj').selectOption('sila');
    const sily = (await page.locator('.kadra .k-sila').allInnerTexts()).map(Number);
    expect(sily).toEqual([...sily].sort((a, b) => b - a));
    await page.getByRole('button', { name: /^Malejąco/ }).tap();
    expect((await page.locator('.kadra .k-sila').allInnerTexts()).map(Number)).toEqual([...sily].reverse());
  });
});

test('skutki decyzji mają znaczki z kolorem i znakiem', async ({ page }) => {
  await nowaGra(page, 'znaczki');
  await zmien(page, (s) => { s.samouczek = 99; s.sezon.tydzien = 3; s.zdarzenie = null; s.prosba = { powod: 'wesele', zawodnik: s.kluby[s.klubGracza - 1]!.kadra[3]! }; });
  const p = page.getByLabel('Prośba o wolne');
  await expect(p.locator('.skutki .plus').first()).toBeVisible();
  await expect(p.locator('.skutki .minus').first()).toBeVisible();
  for (const t of await p.locator('.skutki .minus').allInnerTexts()) expect(t).not.toContain('+');
});

test('lista „Do zrobienia” pokazuje, co trzeba, a co można, i prowadzi na właściwy ekran', async ({ page }) => {
  await nowaGra(page, 'zadania');
  await zmien(page, (s) => {
    s.samouczek = 99; s.sezon.tydzien = 3; s.zdarzenie = null; s.prosba = null; s.konferencja = null; s.wybory = null; s.ofertySponsorow = []; s.trener.punkty = 1;
    const k = s.kluby[s.klubGracza - 1]!;
    s.oferty = [{ id: 7, zawodnik: k.kadra[5]!, klub: s.kluby.find((x) => x.poziom === 6)!.id, kwota: 1000 }];
  });
  const lista = page.getByRole('region', { name: 'Do zrobienia' });
  await expect(lista.locator('li').first()).toContainText('Musisz');
  await expect(lista.locator('li', { hasText: 'Wydaj 1 punkt nauki' })).toContainText('Możesz');
  await lista.getByRole('button', { name: /Odpowiedz na ofertę/ }).click();
  await page.getByRole('button', { name: 'Odrzuć ofertę' }).click();
  await expect(page.locator('.menu-boczne button', { hasText: 'Transfery' }).locator('em')).toHaveCount(0);
  await page.locator('.menu-boczne').getByRole('button', { name: 'Klub' }).click();
  await expect(lista).not.toContainText('Odpowiedz na ofertę');
  await zmien(page, (s) => { s.trener.punkty = 0; s.kluby[s.klubGracza - 1]!.taktyka.sklad.forEach((id) => { if (s.zawodnicy[id]) s.zawodnicy[id]!.kontuzja = 0; }); });
  await page.evaluate(() => window.__gra.getState().zrob({ typ: 'automatycznySklad' }));
  await expect(lista).toHaveCount(0);
});

import { expect, test } from '@playwright/test';
import { nowaGra, podstrona, stan, zmien } from './pomoc.ts';

for (const [nazwa, viewport] of [['1280 px', { width: 1280, height: 800 }], ['telefon', { width: 375, height: 740 }]] as const) {
  test(`prośba o wolne, wyjazd, asystent, szatnia i ceremonia działają z ekranów, ${nazwa}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await nowaGra(page, 'zycie');
    const miesciSie = async () => expect(await page.evaluate(() => [...document.querySelectorAll('main .panel, main .tabela, main.przelom, .przelom article')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className))).toEqual([]);
    const ekran = (e: 'klub' | 'taktyka' | 'sztab') => page.evaluate((x) => (window as unknown as { __gra: { setState(s: object): void } }).__gra.setState({ ekran: x }), e);
    // Tydzień wyjazdowego meczu, a w skrzynce prośba o wolne.
    await zmien(page, (s) => {
      s.samouczek = 99; s.zdarzenie = null; s.oferty = []; s.ofertySponsorow = []; s.kluby[s.klubGracza - 1]!.saldo = 5000;
      s.sezon.tydzien = 3;
      while (!s.sezon.mecze.some((x) => x.kolejka === s.sezon.tydzien - 2 && x.gosc === s.klubGracza)) s.sezon.tydzien++;
    });
    await page.evaluate(() => window.__gra.getState().zrob({ typ: 'automatycznySklad' }));
    await zmien(page, (s) => { s.prosba = { powod: 'wesele', zawodnik: s.kluby[s.klubGracza - 1]!.taktyka.sklad[4]! }; });
    const kto = (await stan(page)).prosba!.zawodnik;
    await expect(page.getByLabel('Prośba o wolne')).toBeVisible();
    await page.getByLabel('Prośba o wolne').getByRole('button', { name: /^Masz wolne/ }).click();
    const po = await stan(page);
    expect(po.prosba).toBeNull();
    expect(po.zawodnicy[kto]!.nieobecny).toBe(1);
    expect(po.kluby[po.klubGracza - 1]!.taktyka.sklad).not.toContain(kto);
    await page.locator('.wyjazd summary').click();
    await page.getByRole('button', { name: /^Prywatne auta|^Auta|auta/i }).first().click();
    expect((await stan(page)).transport).toBe('auta');
    await miesciSie();

    await ekran('sztab');
    await podstrona(page, 'Szatnia');
    await expect(page.locator('.widok-szatni canvas')).toBeVisible();
    await miesciSie();
    await podstrona(page, 'Sztab');
    await page.locator('li', { hasText: 'Asystent' }).getByRole('button', { name: 'Zatrudnij' }).click();
    await expect(page.locator('.asystent')).toBeVisible();
    await miesciSie();
    await zmien(page, (s) => {
      Object.assign(s.asystent, { mecze: 9, razem: 7, trafne: 5, dziennik: [{ wchodzi: 'Kowal', schodzi: 'Nowy', trafna: true, posluchana: true }, { wchodzi: 'Sołtys', schodzi: 'Wójt', trafna: false, posluchana: false }] });
      // Zmęczony skład i świeża ławka: asystent na pewno ma coś do powiedzenia.
      const k = s.kluby[s.klubGracza - 1]!;
      k.taktyka.sklad.slice(1).forEach((id) => { s.zawodnicy[id]!.kondycja = 45; });
    });
    await ekran('taktyka');
    await expect(page.locator('.rady li').first()).toBeVisible();
    await miesciSie();
    const sklad = (await stan(page)).kluby[po.klubGracza - 1]!.taktyka.sklad;
    await page.locator('.rady').getByRole('button', { name: 'Zrób tak' }).first().click();
    const nowy = await stan(page);
    expect(nowy.kluby[nowy.klubGracza - 1]!.taktyka.sklad.filter((x, i) => x !== sklad[i])).toHaveLength(1);

    await zmien(page, (s) => { s.ekrany = [{ typ: 'awans', rok: 1998, klub: 'Próba', poziom: 7, miejsce: 1, punkty: 41 }]; });
    await expect(page.locator('.ceremonia canvas')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Awans!' })).toBeVisible();
    await miesciSie();
    await page.getByRole('button', { name: 'Dalej' }).click();
    await expect(page.locator('.ceremonia')).toHaveCount(0);
  });
}

test('wybory w zdarzeniu mają nazwiska, a przy pełnej kadrze nikt nie dołączy', async ({ page }) => {
  await nowaGra(page, 'wybory', { grafika: 'tekst' });
  await zmien(page, (s) => {
    s.samouczek = 99; s.oferty = [];
    const k = s.kluby[s.klubGracza - 1]!;
    s.zdarzenie = { id: 'opaska', zawodnik: k.kadra[2]!, zawodnik2: k.kadra[3]! };
  });
  const panel = page.getByRole('region', { name: 'Zdarzenie' });
  const s = await stan(page);
  await expect(panel.locator('.wybory button').nth(1)).toContainText(`Opaskę przejmuje`);
  await expect(panel.locator('.wybory button').nth(1)).toContainText(s.zawodnicy[s.zdarzenie!.zawodnik2!]!.nazwisko);
  await expect(panel).not.toContainText('{');
  await zmien(page, (g) => {
    const k = g.kluby[g.klubGracza - 1]!;
    g.zdarzenie = { id: 'kuzyn' };
    for (const o of g.kluby) while (o.id !== k.id && o.kadra.length > 16 && k.kadra.length < 26) { const id = o.kadra.pop()!; g.zawodnicy[id]!.klubId = k.id; k.kadra.push(id); }
  });
  await panel.getByRole('button', { name: 'Podpisz w ciemno' }).click({ force: true });
  await expect(page.getByText('Kadra jest pełna (26)')).toBeVisible();
  expect((await stan(page)).zdarzenie).not.toBeNull();
  await panel.getByRole('button', { name: 'Najpierw trening' }).click();
  expect((await stan(page)).zdarzenie).toBeNull();
});

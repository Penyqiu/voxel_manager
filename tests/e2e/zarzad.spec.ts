import { expect, test } from '@playwright/test';
import { nowaGra, podstrona, stan, zmien } from './pomoc.ts';

for (const [nazwa, viewport] of [['1280 px', { width: 1280, height: 800 }], ['telefon', { width: 375, height: 740 }]] as const) {
  test(`wybory, stół, rezerwy, organizacja meczu i analiza działają z ekranów, ${nazwa}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await nowaGra(page, 'zarzad');
    const miesciSie = async () => expect(await page.evaluate(() => [...document.querySelectorAll('main .panel, main .tabela, .okno[open]')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className))).toEqual([]);
    const ekran = (e: 'klub' | 'juniorzy' | 'transfery' | 'raport') => page.evaluate((x) => (window as unknown as { __gra: { setState(s: object): void } }).__gra.setState({ ekran: x }), e);
    await zmien(page, (s) => {
      s.samouczek = 99; s.ofertySponsorow = []; s.kluby[s.klubGracza - 1]!.saldo = 5000;
      s.wybory = { kandydaci: [{ nazwa: s.prezes.nazwa, typ: s.prezes.typ }, { nazwa: 'Jan Próbny', typ: s.prezes.typ === 'skapy' ? 'wujek' : 'skapy' }, { nazwa: 'Adam Drugi', typ: s.prezes.typ === 'wizjoner' ? 'wujek' : 'wizjoner' }], poparcie: null };
    });
    await page.locator('.wybory-prezesa').getByRole('button', { name: /Jan Próbny/ }).click();
    expect((await stan(page)).wybory!.poparcie).toBe(1);
    await podstrona(page, 'Zarząd');
    await expect(page.locator('.prezes')).toContainText((await stan(page)).prezes.nazwa);
    await miesciSie();

    await ekran('transfery');
    const id = await page.evaluate(() => { const s = (window as unknown as { __gra: { getState(): { stan: Awaited<ReturnType<typeof stan>> } } }).__gra.getState().stan; return s.lista.findIndex((x) => s.zawodnicy[x]!.klubId !== null); });
    expect(id).toBeGreaterThanOrEqual(0);
    await page.locator('tr', { hasNotText: 'za darmo' }).getByRole('button', { name: 'Złóż ofertę' }).first().click();
    await page.getByText('Usiądź do stołu').click();
    await page.getByRole('button', { name: /uczciwą liczbę/ }).click();
    await expect(page.locator('.rozmowa li')).toHaveCount(1);
    await miesciSie();
    await page.getByRole('button', { name: /^Wstań od stołu/ }).click();
    await expect(page.locator('.ruchy')).toHaveCount(0);
    await page.keyboard.press('Escape');

    await ekran('juniorzy');
    await page.getByLabel(/Rezerwy grają co tydzień/).check();
    await page.getByRole('button', { name: 'Najlepsi z ławki' }).click();
    expect((await stan(page)).rezerwy).toMatchObject({ aktywne: true, kto: 'rezerwowi' });
    await expect(page.locator('.rezerwy tbody tr')).toHaveCount(8);
    await miesciSie();

    // Pierwszy mecz u siebie: ochrona i orkiestra, a po porażce diagnoza.
    await zmien(page, (s) => { s.wybory = null; s.zdarzenie = null; const m = s.sezon.mecze.find((x) => x.dom === s.klubGracza && x.kolejka === 1) ?? s.sezon.mecze.find((x) => x.kolejka === 1 && x.gosc === s.klubGracza)!; if (m.dom !== s.klubGracza) [m.dom, m.gosc] = [m.gosc, m.dom]; s.sezon.tydzien = 3; });
    await ekran('klub');
    await page.locator('.organizacja summary', { hasText: 'Organizacja meczu' }).click();
    await page.getByRole('button', { name: /^Firma z psem/ }).click();
    await page.getByRole('button', { name: /^Orkiestra dęta/ }).click();
    expect((await stan(page)).organizacja).toMatchObject({ ochrona: 2, atrakcja: 'orkiestra' });
    await miesciSie();
    await page.getByRole('button', { name: 'Rozegraj bez oglądania' }).click();
    await expect(page.locator('.przyczyny')).toBeVisible();
    expect((await stan(page)).organizacja).toMatchObject({ atrakcja: 'brak', ostatnia: 'orkiestra' });
    await zmien(page, (s) => { const r = s.raport!; const ja = r.dom === s.klubGracza ? 0 : 1; r.wynik = ja ? [3, 0] : [0, 3]; delete r.karne; s.analiza = null; });
    await page.locator('.analiza .wybory button').nth(2).click();
    expect((await stan(page)).analiza!.wybor).toBe('skutecznosc');
    await expect(page.locator('.analiza .rada')).toBeVisible();
    await miesciSie();
  });
}

test('rozmowa z sędzią w trakcie meczu trafia do relacji i do zapisu decyzji', async ({ page }) => {
  await nowaGra(page, 'lawka');
  await zmien(page, (s) => { s.samouczek = 99; s.zdarzenie = null; s.sezon.tydzien = 3; });
  await page.getByRole('button', { name: 'Zagraj mecz' }).click();
  await page.getByRole('button', { name: 'Do gry' }).click();
  await page.getByRole('button', { name: /^Sędzia i ławka/ }).click();
  await page.getByRole('button', { name: /^Uspokój swoich/ }).click();
  await expect(page.getByText('Sędzia i ławka: zostało 2')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Protestuj/ })).toBeDisabled();
  // Rozmowa działa od następnej fazy, a pierwsza może potrwać kilkanaście sekund.
  await expect(page.locator('.relacja')).toContainText('ŁAWKA', { timeout: 25_000 });
});

import { dalej, expect, nowaGra, odpowiadajWChwilach, poPodstronach, stan, test, zmien } from './pomoc.ts';

test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

const POD_KCIUKIEM = ['Klub', 'Kadra', 'Taktyka', 'Liga'];
const RESZTA = ['Trening', 'Juniorzy', 'Transfery', 'Finanse', 'Stadion', 'Sztab i kibice', 'Trener', 'Historia', 'Zapisy', 'Ustawienia'];

for (const tekst of ['normalny', 'najwiekszy']) {
  test(`telefon 375 px mieści każdy ekran, tekst ${tekst}`, async ({ page }) => {
    await nowaGra(page, 'telefon', { tekst });
    // Wysoka liga ma najdłuższe kwoty, a historia i juniorzy najszersze tabele.
    await zmien(page, (s) => {
      s.samouczek = 99;
      const k = s.kluby[s.klubGracza - 1]!;
      k.poziom = 2; k.saldo = 12345678;
      for (const id of k.kadra) s.zawodnicy[id]!.kontrakt = { pensja: 234567, doSezonu: 1999 };
      s.akademia = k.kadra.slice(0, 3).map((id) => ({ ...s.zawodnicy[id]!, id: id + 90000, klubId: null, wiek: 17 }));
      s.kariera = [{ rok: 1997, klub: 'Piorun Dolne Górki', poziom: 8, miejsce: 1, punkty: 41, wydarzenie: 'awans' }];
    });
    const menu = page.locator('.menu-boczne');
    for (const e of [...POD_KCIUKIEM, ...RESZTA]) {
      if (RESZTA.includes(e)) await menu.getByRole('button', { name: 'Więcej' }).tap();
      await menu.getByRole('button', { name: e === 'Klub' ? /^Klub/ : e }).first().tap();
      await expect(menu).not.toHaveClass(/otwarte/);
      expect(await page.evaluate(() => scrollY), e).toBe(0);
      await poPodstronach(page, async (podstrona) => {
        const w = await page.evaluate(() => {
          const nad = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          const poza = [...document.querySelectorAll('main .panel, main .tabela')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => `${x.className}: ${x.scrollWidth} > ${x.clientWidth}`);
          return { nad, poza };
        });
        expect(w, `${e} ${podstrona}`).toEqual({ nad: 0, poza: [] });
      });
    }
  });
}

test('na telefonie palcem da się zmienić skład, wyjechać na obóz i rozegrać mecz', async ({ page }) => {
  await odpowiadajWChwilach(page);
  await nowaGra(page, 'palcem', { predkosc: 4, grafika: 'niska' });
  await zmien(page, (s) => { s.samouczek = 99; s.zdarzenie = null; s.oferty = []; });
  const oboz = page.locator('.oboz');
  await oboz.getByRole('button', { name: /^Zgranie i ognisko/ }).tap();
  await oboz.getByRole('button', { name: 'Jedziemy' }).tap();
  expect((await stan(page)).oboz).toMatchObject({ miejsce: 'remiza', nacisk: 'ognisko', byl: false });

  await zmien(page, (s) => { s.sezon.tydzien = 3; });
  await page.locator('.menu-boczne').getByRole('button', { name: 'Taktyka' }).tap();
  const sklad = async () => { const s = await stan(page); return s.kluby[s.klubGracza - 1]!.taktyka.sklad; };
  const przed = await sklad();
  await page.locator('.boisko .gracz').nth(5).tap();
  await page.locator('.boisko .gracz').nth(6).tap();
  const po = await sklad();
  expect([po[5], po[6]]).toEqual([przed[6], przed[5]]);

  await dalej(page).tap();
  await expect(page.locator('.mecz canvas')).toBeVisible();
  const uklad = await page.evaluate(() => ({ nad: document.documentElement.scrollWidth - innerWidth, canvas: document.querySelector('canvas')!.getBoundingClientRect().height }));
  expect(uklad.nad).toBe(0);
  expect(uklad.canvas).toBeGreaterThan(180);
  await page.getByRole('button', { name: 'Zmiany i taktyka' }).tap();
  await page.locator('.trener').getByRole('button', { name: 'miękka' }).tap();
  await page.getByRole('button', { name: 'Zmień taktykę i graj dalej' }).tap();
  await page.getByRole('button', { name: 'Przewiń do końca' }).tap();
  await page.getByRole('button', { name: 'Zobacz raport' }).tap({ timeout: 60_000 });
  await expect(page.getByText(/^Sędzia: .+ Murawa: /)).toBeVisible();
});

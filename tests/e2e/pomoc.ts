import { expect, test as baza, type Page } from '@playwright/test';
import type { StanGry } from '../../src/sim/model/typy.ts';
import type { useGra } from '../../src/state/gra.ts';

declare global { interface Window { __gra: typeof useGra } }

/** Każdy test pilnuje, żeby konsola była czysta. Oczekiwane komunikaty test dopisuje do `dozwolone`. */
export const test = baza.extend<{ dozwolone: RegExp[] }>({
  dozwolone: [async ({ page }, use) => {
    const [bledy, dozwolone]: [string[], RegExp[]] = [[], []];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bledy.push(m.text()); });
    page.on('pageerror', (e) => bledy.push(e.message));
    await use(dozwolone);
    expect(bledy.filter((b) => !dozwolone.some((d) => d.test(b)))).toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function nowaGra(page: Page, seed: string, ustawienia: object = {}, odslonij = true): Promise<void> {
  await page.addInitScript((u) => { if (!localStorage.getItem('b-klasa-ustawienia')) localStorage.setItem('b-klasa-ustawienia', JSON.stringify({ glosnosc: 0, ...u })); }, ustawienia);
  await page.goto('/');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await page.getByText('Ustawienia zaawansowane').click();
  await page.getByLabel('Seed świata').fill(seed);
  await page.getByRole('button', { name: 'Zacznij karierę' }).click();
  await expect(page.locator('.powloka')).toBeVisible();
  if (odslonij) await zmien(page, (s) => { s.odsloniete = true; });
}
export const stan = (page: Page): Promise<StanGry> => page.evaluate(() => window.__gra.getState().stan!);

/** Podmienia stan gry: skraca drogę do sytuacji, która normalnie wymaga wielu sezonów. */
export const zmien = (page: Page, f: (s: StanGry) => void): Promise<void> =>
  page.evaluate((kod) => {
    const s = structuredClone(window.__gra.getState().stan!);
    (new Function('s', `(${kod})(s)`))(s);
    window.__gra.setState({ stan: s });
  }, f.toString());

/** W kluczowych chwilach gra stoi i pyta trenera. Test odpowiada za każdym razem ostrożnie, jak gracz, klikając w panel. */
export async function odpowiadajWChwilach(page: Page): Promise<void> {
  await page.addLocatorHandler(page.getByLabel('Decyzja trenera'), (panel) => panel.locator('.wybory button').first().click());
  await page.addLocatorHandler(page.getByLabel('Wybór rzutu'), (panel) => panel.locator('.bramka button').first().click());
  await page.addLocatorHandler(page.getByLabel('Akcja na boisku'), (panel) => panel.getByRole('button', { name: 'Zostaw zawodnikom' }).click());
}

export const dalej = (page: Page) => page.locator('.dalej button');

/** Otwiera podstronę bieżącego ekranu. */
export const podstrona = (page: Page, nazwa: string): Promise<void> => page.locator('.podstrony').getByRole('button', { name: nazwa }).click();

/** Wykonuje sprawdzenie na każdej podstronie bieżącego ekranu, a na ekranie bez podstron raz. */
export async function poPodstronach(page: Page, sprawdz: (nazwa: string) => Promise<void>): Promise<void> {
  const przyciski = page.locator('.podstrony button');
  const ile = await przyciski.count();
  if (!ile) return sprawdz('');
  for (let i = 0; i < ile; i++) { await przyciski.nth(i).click(); await sprawdz(await przyciski.nth(i).innerText()); }
}

/** Załatwia wszystko, co stoi między graczem a następnym tygodniem, tylko przez interfejs. */
export async function zalatw(page: Page): Promise<void> {
  for (let i = 0; i < 12; i++) {
    const z = page.locator('section[aria-label="Zdarzenie"] .wybory button');
    const o = page.getByRole('button', { name: 'Odrzuć ofertę' });
    const auto = page.getByRole('button', { name: 'Wybierz skład za mnie' });
    if (await z.count()) await z.first().click();
    else if (await o.count()) await o.first().click();
    else if (await page.locator('.blad-skladu').count()) await auto.click();
    else {
      const napis = await dalej(page).innerText();
      if (/Zagraj|Zakończ/.test(napis)) return;
      await dalej(page).click();
    }
  }
  throw new Error('Nie da się przejść dalej');
}

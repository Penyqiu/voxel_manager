import type { EkranPrzelomowy } from '../../src/sim/model/typy.ts';
import { dalej, expect, nowaGra, podstrona, poPodstronach, stan, test, zalatw, zmien } from './pomoc.ts';

const EKRANY = ['Klub', 'Kadra', 'Taktyka', 'Trening', 'Juniorzy', 'Liga', 'Transfery', 'Finanse', 'Stadion', 'Sztab i kibice', 'Trener', 'Historia', 'Zapisy', 'Ustawienia'];

for (const tekst of ['normalny', 'najwiekszy']) {
  test(`okno 1280 px mieści każdy ekran, tekst ${tekst}`, async ({ page }) => {
    await nowaGra(page, 'uklad', { tekst });
    await expect(page.locator('.menu-boczne .wiecej')).toBeHidden();
    // Najdłuższe treści: wysoka liga z kontraktami i dużymi kwotami.
    await zmien(page, (s) => {
      s.samouczek = 99;
      const k = s.kluby[s.klubGracza - 1]!;
      k.poziom = 2; k.saldo = 12345678;
      for (const id of k.kadra) s.zawodnicy[id]!.kontrakt = { pensja: 234567, doSezonu: 1999 };
    });
    for (const e of [...EKRANY, 'Puchar gminny', 'Europa']) {
      const wLidze = e === 'Puchar gminny' || e === 'Europa';
      if (wLidze) await page.locator('.menu-boczne').getByRole('button', { name: 'Liga' }).click();
      await page.locator(wLidze ? 'main' : '.menu-boczne').getByRole('button', { name: e }).first().click();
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

test('każdy ekran przełomowy da się przeczytać i zamknąć', async ({ page }) => {
  await nowaGra(page, 'przelomy');
  const w = { rok: 1998, klub: 'Piorun Dolne Górki', miejsce: 1, punkty: 41 };
  const pokaz = (e: EkranPrzelomowy, koniec: 'bankructwo' | 'rozwiazanie' | null = null) => page.evaluate(([x, k]) => {
    const g = window.__gra.getState();
    window.__gra.setState({ stan: { ...g.stan!, ekrany: [x], koniecGry: k } });
  }, [e, koniec] as const);
  for (const [e, tytul] of [
    [{ typ: 'awans', poziom: 7, ...w }, 'Awans!'], [{ typ: 'spadek', poziom: 8, ...w }, 'Spadek'], [{ typ: 'mistrzostwo', poziom: 1, ...w }, 'Mistrz Polski!'],
    [{ typ: 'puchar', rok: 1998, klub: w.klub, poziom: 8, rywal: 'Orkan Wólka', wynik: '1:1, karne 4:3' }, 'Puchar jest nasz!'],
    [{ typ: 'europa', rok: 1998, klub: w.klub, poziom: 1, rywal: 'Walc Sznycel', wynik: '2:1', rozgrywki: 'mistrzow' }, 'Europa klęczy!'],
    [{ typ: 'scenariusz', rok: 1998, klub: w.klub, poziom: 7, scenariusz: 'bankrut', udany: true }, 'Wyzwanie wygrane!'],
    [{ typ: 'scenariusz', rok: 1998, klub: w.klub, poziom: 7, scenariusz: 'kara', udany: false }, 'Wyzwanie przegrane'],
  ] as const) {
    await pokaz(e);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(tytul);
    await page.getByRole('button', { name: 'Dalej' }).click();
    await expect(page.locator('.powloka')).toBeVisible();
  }
  const s = await stan(page);
  const propozycje = s.kluby.filter((k) => k.id !== s.klubGracza && k.poziom === 8).slice(0, 3).map((k) => k.id);
  await pokaz({ typ: 'zwolnienie', rok: 1999, klub: w.klub, poziom: 8, propozycje });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Zwolnienie');
  await expect(page.getByRole('button', { name: 'Podpisz umowę' })).toBeDisabled();
  await page.locator('.wybory button').nth(1).click();
  await page.getByRole('button', { name: 'Podpisz umowę' }).click();
  await expect(page.locator('.powloka')).toBeVisible();
  expect((await stan(page)).klubGracza).toBe(propozycje[1]);
  for (const [typ, tytul] of [['bankructwo', 'Bankructwo'], ['rozwiazanie', 'Klub rozwiązany']] as const) {
    await page.evaluate(() => window.__gra.getState().doMenu());
    await nowaGra(page, typ);
    await pokaz({ typ, rok: 1999, klub: w.klub, poziom: 8, saldo: -4200 }, typ);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(tytul);
    await page.getByRole('button', { name: 'Wróć do menu głównego' }).click();
    await expect(page.getByRole('heading', { name: 'B-KLASA' })).toBeVisible();
  }
});

test('pełny sezon przez interfejs: 18 kolejek, podsumowanie i nowy sezon', async ({ page }) => {
  await nowaGra(page, 'sezon');
  await zmien(page, (s) => { s.samouczek = 99; });
  for (let i = 0; i < 26; i++) {
    await zalatw(page);
    if (/Zagraj/.test(await dalej(page).innerText())) {
      await page.locator('.menu-boczne').getByRole('button', { name: 'Klub' }).click();
      await page.getByRole('button', { name: 'Rozegraj bez oglądania' }).click();
    } else await dalej(page).click();
    await page.waitForFunction((n) => { const s = window.__gra.getState(); return !s.liczy && (s.stan!.sezon.tydzien !== n || s.stan!.ekrany.length > 0); }, i);
    if (i === 24) expect((await stan(page)).sezon.mecze.filter((m) => m.wynik)).toHaveLength(17 * 40);
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Koniec sezonu');
  while (await page.locator('.przelom').count()) await page.getByRole('button', { name: /^(Dalej|Zostaję w klubie)/ }).click();
  const s = await stan(page);
  expect(s.sezon).toMatchObject({ rok: 1999, tydzien: 0 });
  expect(s.archiwum).toHaveLength(1);
  await page.locator('.menu-boczne').getByRole('button', { name: 'Historia' }).click();
  await expect(page.locator('.dane').first()).toContainText('1998/99');
});

test('grę da się prowadzić samą klawiaturą', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', '{"glosnosc":0}'));
  await page.goto('/');
  const do_ = async (nazwa: string | RegExp) => {
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press('Tab');
      const t = await page.evaluate(() => { const e = document.activeElement as HTMLElement | null; return e && e !== document.body ? `${e.getAttribute('aria-label') ?? ''} ${e.innerText}`.trim() : ''; });
      if (typeof nazwa === 'string' ? t.includes(nazwa) : nazwa.test(t)) return;
    }
    throw new Error(`Tabulator nie dociera do: ${nazwa}`);
  };
  await do_('Nowa gra');
  await page.keyboard.press('Enter');
  await do_('Zacznij karierę');
  await page.keyboard.press('Enter');
  await expect(page.locator('.powloka')).toBeVisible();
  await do_('Taktyka');
  await page.keyboard.press('Enter');
  const przed = (await stan(page)).kluby[(await stan(page)).klubGracza - 1]!.taktyka.sklad;
  await do_(/^obrońca:/);
  await page.keyboard.press('Enter');
  await do_(/^pomocnik:/);
  await page.keyboard.press('Enter');
  const po = (await stan(page)).kluby[(await stan(page)).klubGracza - 1]!.taktyka.sklad;
  expect(po).not.toEqual(przed);
  expect([...po].sort()).toEqual([...przed].sort());
});

test('szatnia, juniorzy i rozwój trenera działają z ekranów', async ({ page }) => {
  await nowaGra(page, 'nowosci');
  await zmien(page, (s) => { s.samouczek = 99; s.trener.punkty = 1; });
  const menu = (n: string) => page.locator('.menu-boczne').getByRole('button', { name: n }).click();
  await menu('Kadra');
  await podstrona(page, 'Szatnia');
  await page.getByRole('button', { name: /^Pogódź/ }).first().click();
  await expect(page.getByText('Rozmowa w tym tygodniu już była.')).toBeVisible();
  await menu('Juniorzy');
  await page.getByRole('checkbox').first().check();
  expect((await stan(page)).podOpieka).toHaveLength(1);
  await page.getByRole('button', { name: 'Do kadry' }).first().click();
  await page.getByRole('button', { name: /^Sprzedaj za/ }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sprzedaj', exact: true }).click();
  expect((await stan(page)).akademia).toHaveLength(1);
  await menu('Trener');
  await page.getByRole('button', { name: /^Wychowawca/ }).click();
  await expect(page.getByText('Już to umiesz')).toHaveCount(1);
  expect((await stan(page)).trener).toEqual({ punkty: 0, umiejetnosci: ['wychowawca'] });
});

test('wyzwanie, wypożyczenia, udział w sprzedaży i zmiana pracy działają z ekranów', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', '{"glosnosc":0}'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await page.getByRole('button', { name: 'Minus dziewięć' }).click();
  await expect(page.getByText('W tabeli minus dziewięć punktów')).toBeVisible();
  await page.getByText('Ustawienia zaawansowane').click();
  await page.getByLabel('Seed świata').fill('kariera');
  await page.getByRole('button', { name: 'Zacznij karierę' }).click();
  await expect(page.getByRole('heading', { name: 'Wyzwanie: Minus dziewięć' })).toBeVisible();
  await zmien(page, (s) => { s.samouczek = 99; s.zdarzenie = null; s.oferty = []; });
  const menu = (n: string) => page.locator('.menu-boczne').getByRole('button', { name: n }).click();

  await menu('Juniorzy');
  const naOgranie = page.getByRole('button', { name: 'Na ogranie' });
  const ilu = await naOgranie.count();
  await naOgranie.first().click();
  await expect(naOgranie).toHaveCount(ilu - 1);
  await menu('Kadra');
  await podstrona(page, 'Na wypożyczeniu');
  await expect(page.getByRole('heading', { name: 'Na wypożyczeniu' })).toBeVisible();

  await zmien(page, (s) => {
    const kupiec = s.kluby.find((k) => k.poziom === 6)!;
    kupiec.saldo = 1e6;
    s.oferty = [{ id: 7, zawodnik: s.kluby[s.klubGracza - 1]!.kadra[5]!, klub: kupiec.id, kwota: 1000 }];
  });
  await menu('Transfery');
  await page.getByRole('button', { name: /^Sprzedaj za/ }).click();
  await page.getByRole('button', { name: /^20% za/ }).click();
  await page.getByRole('button', { name: 'Sprzedaj', exact: true }).click();
  const po = await stan(page);
  expect(po.transakcje.at(-1)).toMatchObject({ kategoria: 'transfer', kwota: 850 });
  expect(Object.values(po.zawodnicy).filter((z) => z.klauzula?.klub === po.klubGracza)).toHaveLength(1);

  const nowy = po.kluby.find((k) => k.poziom === 6)!;
  await zmien(page, (s) => { s.ofertaPracy = { klub: s.kluby.find((k) => k.poziom === 6)!.id, mnoznik: 1.2 }; });
  await menu('Klub');
  await page.getByRole('button', { name: /^Przyjmij pracę/ }).click();
  await page.getByRole('button', { name: 'Odchodzę' }).click();
  await expect(page.locator('.tablica strong')).toHaveText(`${nowy.nazwa} ${nowy.miejscowosc}`);
  const s = await stan(page);
  expect(s.klubGracza).toBe(nowy.id);
  expect(s.dawneKluby).toEqual([po.klubGracza]);
  await menu('Trener');
  await expect(page.getByText(/^Dawne kluby:/)).toBeVisible();
});

test('poziom trudności, portfel, sztab, podgląd rywala, stałe fragmenty i gazeta działają z ekranów', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('b-klasa-ustawienia', '{"glosnosc":0}'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await page.getByRole('button', { name: 'Twardy' }).click();
  await expect(page.getByText('Na koncie 1500 zł')).toBeVisible();
  await page.getByText('Ustawienia zaawansowane').click();
  await page.getByLabel('Seed świata').fill('otoczenie');
  await page.getByRole('button', { name: 'Zacznij karierę' }).click();
  await expect(page.locator('.powloka')).toBeVisible();
  await zmien(page, (s) => { s.samouczek = 99; s.odsloniete = true; s.sezon.tydzien = 3; s.zdarzenie = null; s.oferty = []; s.portfel.gotowka = 5000; });
  expect((await stan(page)).trudnosc).toBe('twardy');
  const menu = (n: string) => page.locator('.menu-boczne').getByRole('button', { name: n }).click();

  await page.locator('.trener-rywala summary').click();
  await page.getByRole('button', { name: /^Wyślij kogoś na podgląd/ }).click();
  await expect(page.locator('.trener-rywala .rada')).toBeVisible();

  await menu('Sztab i kibice');
  await page.getByRole('button', { name: 'Zatrudnij' }).first().click();
  await page.getByRole('button', { name: 'Zatrudnij' }).first().click();
  await expect(page.getByText('Klub stać najwyżej na 2 osoby w sztabie.')).toHaveCount(2);
  expect((await stan(page)).sztab).toHaveLength(2);

  await menu('Trener');
  await podstrona(page, 'Prywatny portfel');
  await page.getByRole('button', { name: /^Mały fiat/ }).click();
  await page.getByRole('button', { name: /^Postaw drużynie grilla/ }).click();
  await page.getByLabel('Wpłać do kasy klubu').fill('1000');
  await page.getByRole('button', { name: 'Wpłać', exact: true }).click();
  const s = await stan(page);
  expect(s.portfel.zakupy).toEqual(['maluch']);
  expect(s.transakcje.at(-1)).toMatchObject({ kategoria: 'trener', kwota: 1000 });

  await menu('Taktyka');
  await podstrona(page, 'Stałe fragmenty');
  await page.getByRole('button', { name: 'Krótko' }).click();
  await page.getByRole('button', { name: 'Wrzutka' }).click();
  expect((await stan(page)).kluby[s.klubGracza - 1]!.taktyka).toMatchObject({ wariantRoznego: 'krotki', wariantWolnego: 'wrzutka' });
  await podstrona(page, 'Zadania');
  await page.getByRole('button', { name: 'Dobierz zadania za mnie' }).click();
  await page.getByLabel(/Rozgrywający/).selectOption({ index: 1 });
  const pierwszy = +(await page.getByLabel(/Rozgrywający/).inputValue());
  expect((await stan(page)).kluby[s.klubGracza - 1]!.taktyka.zadania).toMatchObject({ rozgrywajacy: pierwszy });
  // Ten sam pomocnik z drugim zadaniem oddaje pierwsze.
  await page.getByLabel(/Schodzi do środka/).selectOption(String(pierwszy));
  await expect(page.getByLabel(/Rozgrywający/)).toHaveValue('0');

  await menu('Klub');
  await page.getByRole('button', { name: 'Rozegraj bez oglądania' }).click();
  await expect(page.locator('.gazeta')).toBeVisible();
  await page.locator('.gazeta .wybory button').first().click();
  await expect(page.locator('.gazeta')).toHaveCount(0);
  await menu('Historia');
  await podstrona(page, 'Osiągnięcia');
  await expect(page.getByRole('heading', { name: 'Osiągnięcia' })).toBeVisible();
});

test('sponsor, odprawa, kapitan, nauka i wyprawa działają z ekranów', async ({ page }) => {
  await nowaGra(page, 'warsztat');
  await zmien(page, (s) => { s.samouczek = 99; s.kluby[s.klubGracza - 1]!.saldo = 5000; });
  const menu = (n: string) => page.locator('.menu-boczne').getByRole('button', { name: n }).click();
  await page.locator('.sponsorzy .wybory button').nth(1).click();
  await expect(page.locator('.sponsorzy')).toHaveCount(0);
  expect((await stan(page)).umowaSponsora?.typ).toBe('wyniki');
  await menu('Kadra');
  await podstrona(page, 'Szatnia');
  await page.getByRole('button', { name: /^Daj opaskę/ }).first().click();
  await expect(page.locator('.hierarchia .z-opaska')).toHaveCount(1);
  expect((await stan(page)).kapitan).toBeGreaterThan(0);
  await podstrona(page, 'Zawodnicy');
  await page.locator('td .link').nth(6).click();
  await page.getByRole('button', { name: 'Zacznij naukę' }).click();
  await expect(page.getByRole('button', { name: 'Przerwij naukę' })).toBeVisible();
  await page.keyboard.press('Escape');
  await menu('Trening');
  await expect(page.locator('.nauka li')).toHaveCount(1);
  await menu('Sztab i kibice');
  await podstrona(page, 'Wyprawy');
  await page.locator('.wyprawy').getByRole('button', { name: 'Wyślij' }).first().click();
  expect((await stan(page)).wyprawa?.region).toBe('wsie');
  await zmien(page, (s) => { s.sezon.tydzien = 3; s.zdarzenie = null; });
  await menu('Klub');
  await page.locator('.odprawa summary').click();
  await page.getByRole('button', { name: /^Czekamy na kontrę/ }).click();
  expect((await stan(page)).odprawa).toBe('kontra');
  await page.getByRole('button', { name: 'Rozegraj bez oglądania' }).click();
  await expect(page.locator('.przyczyny')).toContainText('Odprawa „Czekamy na kontrę”');
});

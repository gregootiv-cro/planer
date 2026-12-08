import { expect, test, type Page } from '@playwright/test';
import { naGlavniEkran, otvori, povuciDolje, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  await page.goto('./');
  await zapocni(page, { tekuci: '800', gotovina: '50' }); // Slobodno 850 €
  await otvori(page, 'Financije');
});

async function upisi(page: Page, tipke: string) {
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });
  for (const t of tipke) await brziUnos.getByRole('button', { name: t === ',' ? 'Zarez' : t, exact: true }).tap();
}

test('unos Troška od 2,50 € u Izlasci kroz +', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });

  await upisi(page, '2,50');
  await expect(brziUnos.getByLabel('Iznos')).toHaveText('2,50 €');
  await brziUnos.getByRole('radio', { name: 'Izlasci' }).tap();
  await brziUnos.getByRole('button', { name: 'Spremi' }).tap();

  await expect(brziUnos).toBeHidden();
  const troskovi = page.getByRole('list', { name: 'Današnje Stavke' });
  await expect(troskovi.getByRole('listitem')).toHaveText(['10:00Izlasci−2,50 €']);
  await expect(page.getByText('potrošeno 2,50 €')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('847,50 €');
});

test('Novčanik je Tekući, a može se promijeniti; Trošak ostaje nakon ponovnog otvaranja', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });
  await expect(brziUnos.getByRole('radio', { name: 'Tekući' })).toBeChecked();

  await upisi(page, '12');
  await brziUnos.getByRole('radio', { name: 'Hrana' }).tap();
  await brziUnos.getByRole('radio', { name: 'Gotovina' }).tap();
  await brziUnos.getByRole('button', { name: 'Spremi' }).tap();
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('838 €');

  await page.reload();
  await otvori(page, 'Financije');
  await expect(page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('listitem')).toHaveText([
    '10:00Hrana−12 €',
  ]);
});

test('Spremi čeka iznos i Kategoriju; dodir izvan ne zatvara; povlačenje dolje zatvara bez spremanja', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });
  const spremi = brziUnos.getByRole('button', { name: 'Spremi' });

  await expect(spremi).toBeDisabled();
  await upisi(page, '5');
  await expect(spremi).toBeDisabled();
  await brziUnos.getByRole('radio', { name: 'Auto' }).tap();
  await expect(spremi).toBeEnabled();

  await page.mouse.click(200, 20); // dodir iznad lista
  await expect(brziUnos.getByLabel('Iznos')).toHaveText('5 €');

  await expect(brziUnos.getByRole('button', { name: 'Odustani' })).toHaveCount(0);
  await povuciDolje(page, 40); // kratko povlačenje ne zatvara
  await expect(brziUnos.getByLabel('Iznos')).toHaveText('5 €');
  await povuciDolje(page);
  await expect(brziUnos).toBeHidden();
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('850 €');
});

test('+ je samo u otvorenim Financijama', async ({ page }) => {
  await naGlavniEkran(page);
  await expect(page.getByRole('button', { name: 'Dodaj u Financije' })).toHaveCount(0);
  await otvori(page, 'Planovi');
  await expect(page.getByRole('button', { name: 'Dodaj u Financije' })).toHaveCount(0);
});

test('Trošak u Hrana s Opisom „Ručak s kolegama“ vidi se na vremenskoj crti', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });
  await upisi(page, '14,50');
  await brziUnos.getByRole('radio', { name: 'Hrana' }).tap();
  await brziUnos.getByLabel('Opis', { exact: true }).fill('Ručak s kolegama');
  await brziUnos.getByRole('button', { name: 'Spremi' }).tap();

  const stavka = page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('listitem');
  await expect(stavka).toHaveText(['10:00HranaRučak s kolegama−14,50 €']);
});

test('dodir na Trošak na vremenskoj crti: dopiši Opis i Spremi', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await upisi(page, '14,50');
  await page.getByRole('dialog', { name: 'Novi Trošak' }).getByRole('radio', { name: 'Hrana' }).tap();
  await page.getByRole('button', { name: 'Spremi' }).tap();

  const troskovi = page.getByRole('list', { name: 'Današnje Stavke' });
  await troskovi.getByRole('button', { name: /Hrana/ }).tap();

  const uredi = page.getByRole('dialog', { name: 'Uredi Trošak' });
  await expect(uredi.getByLabel('Iznos')).toHaveText('14,50 €');
  await expect(uredi.getByRole('radio', { name: 'Hrana' })).toHaveAttribute('aria-checked', 'true');
  await expect(uredi.getByRole('radio', { name: 'Tekući' })).toHaveAttribute('aria-checked', 'true');

  await uredi.getByLabel('Opis', { exact: true }).fill('Ručak s kolegama');
  await uredi.getByRole('radio', { name: 'Gotovina' }).tap();
  await uredi.getByRole('button', { name: 'Spremi' }).tap();

  await expect(uredi).toBeHidden();
  await expect(troskovi.getByRole('listitem')).toHaveText(['10:00HranaRučak s kolegama−14,50 €']);
  // Novac se vratio na Tekući i skinuo s Gotovine; Slobodno je isto.
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('835,50 €');
});

test('pri uređivanju prva tipka zamjenjuje stari iznos, a ⌫ ga briše znak po znak', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await upisi(page, '14,50');
  await page.getByRole('dialog', { name: 'Novi Trošak' }).getByRole('radio', { name: 'Hrana' }).tap();
  await page.getByRole('button', { name: 'Spremi' }).tap();

  const troskovi = page.getByRole('list', { name: 'Današnje Stavke' });
  await troskovi.getByRole('button', { name: /Hrana/ }).tap();
  const uredi = page.getByRole('dialog', { name: 'Uredi Trošak' });
  await uredi.getByRole('button', { name: '2', exact: true }).tap();
  await uredi.getByRole('button', { name: '0', exact: true }).tap();
  await expect(uredi.getByLabel('Iznos')).toHaveText('20 €');
  await uredi.getByRole('button', { name: 'Spremi' }).tap();
  await expect(troskovi.getByRole('listitem')).toHaveText(['10:00Hrana−20 €']);

  await troskovi.getByRole('button', { name: /Hrana/ }).tap();
  await uredi.getByRole('button', { name: 'Obriši zadnji znak' }).tap();
  await expect(uredi.getByLabel('Iznos')).toHaveText('2 €');
});

test.describe('brisanje Troška', () => {
  test.beforeEach(async ({ page }) => {
    await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
    await upisi(page, '14,50');
    const novi = page.getByRole('dialog', { name: 'Novi Trošak' });
    await novi.getByRole('radio', { name: 'Hrana' }).tap();
    await novi.getByLabel('Opis', { exact: true }).fill('Ručak s kolegama');
    await novi.getByRole('button', { name: 'Spremi' }).tap();
    await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('835,50 €');
    await page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('button', { name: /Hrana/ }).tap();
  });

  test('obriši Trošak, Poništi ga vraća', async ({ page }) => {
    const uredi = page.getByRole('dialog', { name: 'Uredi Trošak' });
    await uredi.getByRole('button', { name: 'Obriši Trošak' }).tap();
    await uredi.getByRole('button', { name: 'Da, obriši' }).tap();

    await expect(uredi).toBeHidden();
    await expect(page.getByRole('list', { name: 'Današnje Stavke' })).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('850 €');

    await page.getByRole('status').getByRole('button', { name: 'Poništi' }).tap();
    await expect(page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('listitem')).toHaveText([
      '10:00HranaRučak s kolegama−14,50 €',
    ]);
    await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('835,50 €');
  });

  test('Poništi ostaje i kad se u međuvremenu otvori brzi unos', async ({ page }) => {
    const uredi = page.getByRole('dialog', { name: 'Uredi Trošak' });
    await uredi.getByRole('button', { name: 'Obriši Trošak' }).tap();
    await uredi.getByRole('button', { name: 'Da, obriši' }).tap();

    await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
    await povuciDolje(page);
    await page.getByRole('status').getByRole('button', { name: 'Poništi' }).tap();
    await expect(page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('listitem')).toHaveCount(1);
  });

  test('brisanje traži potvrdu; odustajanje ništa ne mijenja', async ({ page }) => {
    const uredi = page.getByRole('dialog', { name: 'Uredi Trošak' });
    await uredi.getByRole('button', { name: 'Obriši Trošak' }).tap();
    await uredi.getByRole('button', { name: 'Ne briši' }).tap();
    await expect(uredi.getByRole('button', { name: 'Da, obriši' })).toHaveCount(0);

    await povuciDolje(page);
    await expect(page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('listitem')).toHaveCount(1);
    await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('835,50 €');
  });

  test('novi Trošak nema gumb za brisanje', async ({ page }) => {
    await povuciDolje(page);
    await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
    await expect(
      page.getByRole('dialog', { name: 'Novi Trošak' }).getByRole('button', { name: 'Obriši Trošak' }),
    ).toHaveCount(0);
  });
});

import { expect, test, type Page } from '@playwright/test';
import { zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  await page.goto('./');
  await zapocni(page, { tekuci: '800', gotovina: '50' }); // Slobodno 850 €
  await page.getByRole('tablist', { name: 'Plan ili Novac' }).getByRole('tab', { name: 'Novac' }).tap();
});

async function upisi(page: Page, tipke: string) {
  const unos = page.getByRole('dialog', { name: 'Novi Trošak' });
  for (const t of tipke) await unos.getByRole('button', { name: t === ',' ? 'Zarez' : t, exact: true }).tap();
}

test('unos Troška od 2,50 € u Izlasci kroz +', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj Trošak' }).tap();
  const unos = page.getByRole('dialog', { name: 'Novi Trošak' });

  await upisi(page, '2,50');
  await expect(unos.getByLabel('Iznos')).toHaveText('2,50 €');
  await unos.getByRole('radio', { name: 'Izlasci' }).tap();
  await unos.getByRole('button', { name: 'Spremi' }).tap();

  await expect(unos).toBeHidden();
  const troskovi = page.getByRole('list', { name: 'Današnji Troškovi' });
  await expect(troskovi.getByRole('listitem')).toHaveText(['10:00Izlasci−2,50 €']);
  await expect(page.getByText('potrošeno 2,50 €')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('847,50 €');
});

test('Novčanik je Tekući, a može se promijeniti; Trošak ostaje nakon ponovnog otvaranja', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj Trošak' }).tap();
  const unos = page.getByRole('dialog', { name: 'Novi Trošak' });
  await expect(unos.getByRole('radio', { name: 'Tekući' })).toBeChecked();

  await upisi(page, '12');
  await unos.getByRole('radio', { name: 'Hrana' }).tap();
  await unos.getByRole('radio', { name: 'Gotovina' }).tap();
  await unos.getByRole('button', { name: 'Spremi' }).tap();
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('838 €');

  await page.reload();
  await page.getByRole('tablist', { name: 'Plan ili Novac' }).getByRole('tab', { name: 'Novac' }).tap();
  await expect(page.getByRole('list', { name: 'Današnji Troškovi' }).getByRole('listitem')).toHaveText(['10:00Hrana−12 €']);
});

test('Spremi čeka iznos i Kategoriju; Odustani ništa ne sprema', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj Trošak' }).tap();
  const unos = page.getByRole('dialog', { name: 'Novi Trošak' });
  const spremi = unos.getByRole('button', { name: 'Spremi' });

  await expect(spremi).toBeDisabled();
  await upisi(page, '5');
  await expect(spremi).toBeDisabled();
  await unos.getByRole('radio', { name: 'Auto' }).tap();
  await expect(spremi).toBeEnabled();

  await unos.getByRole('button', { name: 'Odustani' }).tap();
  await expect(unos).toBeHidden();
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('850 €');
});

test('+ za Trošak je samo u Novcu', async ({ page }) => {
  await page.getByRole('tablist', { name: 'Plan ili Novac' }).getByRole('tab', { name: 'Plan' }).tap();
  await expect(page.getByRole('button', { name: 'Dodaj Trošak' })).toHaveCount(0);
});

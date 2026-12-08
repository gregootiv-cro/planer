import { expect, test } from '@playwright/test';
import { otvori, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-07T18:00:00'));
  await page.goto('./');
  await zapocni(page);
  await otvori(page, 'Financije');
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
});

test('dodaj Kategoriju kroz „+ Nova“ i upiši Trošak u nju', async ({ page }) => {
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });
  await brziUnos.getByRole('button', { name: '+ Nova' }).tap();
  await brziUnos.getByLabel('Naziv nove Kategorije').fill('Hobi');
  await brziUnos.getByRole('radiogroup', { name: 'Boja' }).getByRole('radio').nth(2).tap();
  await brziUnos.getByRole('button', { name: 'Dodaj Kategoriju' }).tap();

  const kategorije = brziUnos.getByRole('radiogroup', { name: 'Kategorija' });
  await expect(kategorije.getByRole('radio', { name: 'Hobi' })).toHaveAttribute('aria-checked', 'true');

  await brziUnos.getByRole('button', { name: '9', exact: true }).tap();
  await brziUnos.getByRole('button', { name: 'Spremi' }).tap();
  await expect(page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('listitem')).toHaveText(['18:00Hobi−9 €']);

  // Nova Kategorija ostaje i nakon ponovnog otvaranja aplikacije.
  await page.reload();
  await otvori(page, 'Financije');
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await expect(page.getByRole('radiogroup', { name: 'Kategorija' }).getByRole('radio', { name: 'Hobi' })).toBeVisible();
});

test('Kategorija s nazivom koji već postoji javlja poruku', async ({ page }) => {
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });
  await brziUnos.getByRole('button', { name: '+ Nova' }).tap();
  await brziUnos.getByLabel('Naziv nove Kategorije').fill('hrana');
  await brziUnos.getByRole('button', { name: 'Dodaj Kategoriju' }).tap();
  await expect(brziUnos.getByRole('alert')).toHaveText('Kategorija Hrana već postoji.');
});

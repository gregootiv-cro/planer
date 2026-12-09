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

test('preimenovana i obojena Kategorija zadržava svoje Stavke', async ({ page }) => {
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });
  await brziUnos.getByRole('radio', { name: 'Hrana' }).tap();
  await brziUnos.getByRole('button', { name: '7', exact: true }).tap();
  await brziUnos.getByRole('button', { name: 'Spremi' }).tap();
  await expect(brziUnos).toBeHidden();

  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await brziUnos.getByRole('button', { name: 'Uredi', exact: true }).tap();
  await brziUnos.getByRole('button', { name: 'Uredi Hrana' }).tap();
  await expect(brziUnos.getByLabel('Naziv Kategorije')).toHaveValue('Hrana');
  await brziUnos.getByLabel('Naziv Kategorije').fill('Namirnice');
  await brziUnos.getByRole('radiogroup', { name: 'Boja' }).getByRole('radio', { name: 'Zelena' }).tap();
  await brziUnos.getByRole('button', { name: 'Spremi Kategoriju' }).tap();
  await expect(brziUnos.getByRole('button', { name: 'Uredi Namirnice' })).toBeVisible();

  // Razno zadržava naziv
  await brziUnos.getByRole('button', { name: 'Uredi Razno' }).tap();
  await expect(brziUnos.getByLabel('Naziv Kategorije')).not.toBeEditable();
  await brziUnos.getByRole('button', { name: 'Odustani od uređivanja Kategorije' }).tap();

  await brziUnos.getByRole('button', { name: 'Gotovo' }).tap();
  await expect(
    brziUnos.getByRole('radiogroup', { name: 'Kategorija' }).getByRole('radio', { name: 'Namirnice' }),
  ).toBeVisible();
  await brziUnos.press('Escape');
  await expect(page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('listitem')).toHaveText([
    '18:00Namirnice−7 €',
  ]);
});

test('Kategorija se ne može preimenovati u naziv druge', async ({ page }) => {
  const brziUnos = page.getByRole('dialog', { name: 'Novi Trošak' });
  await brziUnos.getByRole('button', { name: 'Uredi', exact: true }).tap();
  await brziUnos.getByRole('button', { name: 'Uredi Hrana' }).tap();
  await brziUnos.getByLabel('Naziv Kategorije').fill('auto');
  await brziUnos.getByRole('button', { name: 'Spremi Kategoriju' }).tap();
  await expect(brziUnos.getByRole('alert')).toHaveText('Kategorija Auto već postoji.');
});

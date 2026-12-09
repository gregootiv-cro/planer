import { expect, test } from '@playwright/test';
import { otvori, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-09T10:00:00'));
  await page.goto('./');
  await zapocni(page);
  await otvori(page, 'Planovi');
});

test('Shopping lista: Dućani, Artikli, kvačica i Makni kupljeno; ostaje nakon ponovnog otvaranja', async ({ page }) => {
  const oblacic = page.getByRole('button', { name: /^Shopping lista/ });
  await expect(oblacic).toContainText('Ništa za kupiti.');
  await oblacic.tap();
  const lista = page.getByRole('dialog', { name: 'Shopping lista' });

  await lista.getByRole('textbox', { name: 'Novi Dućan' }).fill('Konzum');
  await lista.getByRole('button', { name: 'Novi Dućan' }).tap();
  await lista.getByRole('textbox', { name: 'Novi Dućan' }).fill('IKEA');
  await lista.getByRole('textbox', { name: 'Novi Dućan' }).press('Enter');

  const konzum = lista.getByRole('region', { name: 'Konzum' });
  for (const a of ['mlijeko', 'jaja', 'kruh']) {
    await konzum.getByRole('textbox', { name: 'Dodaj u Konzum' }).fill(a);
    await konzum.getByRole('textbox', { name: 'Dodaj u Konzum' }).press('Enter');
  }
  const ikea = lista.getByRole('region', { name: 'IKEA' });
  await ikea.getByRole('textbox', { name: 'Dodaj u IKEA' }).fill('polica');
  await ikea.getByRole('button', { name: 'Dodaj u IKEA' }).tap();

  await expect(konzum.getByRole('checkbox')).toHaveCount(3);
  await konzum.getByRole('checkbox', { name: 'mlijeko' }).tap();
  await expect(konzum.getByRole('listitem')).toHaveText(['jaja×', 'kruh×', 'mlijeko×']);

  await lista.press('Escape');
  await expect(oblacic).toContainText('3 za kupiti · Konzum 2 · IKEA 1');

  await page.reload();
  await otvori(page, 'Planovi');
  await oblacic.tap();
  await expect(konzum.getByRole('checkbox', { name: 'mlijeko' })).toBeChecked();
  await lista.getByRole('button', { name: 'Makni kupljeno' }).tap();
  await expect(konzum.getByRole('checkbox')).toHaveCount(2);

  await ikea.getByRole('button', { name: 'Obriši Dućan IKEA' }).tap();
  await ikea.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(ikea).toHaveCount(0);
  await page.getByRole('status').getByRole('button', { name: 'Poništi' }).tap();
  await expect(ikea.getByRole('checkbox', { name: 'polica' })).toBeVisible();
});

test('Dućan s istim nazivom javlja poruku', async ({ page }) => {
  await page.getByRole('button', { name: /^Shopping lista/ }).tap();
  const lista = page.getByRole('dialog', { name: 'Shopping lista' });
  await lista.getByRole('textbox', { name: 'Novi Dućan' }).fill('Konzum');
  await lista.getByRole('textbox', { name: 'Novi Dućan' }).press('Enter');
  await lista.getByRole('textbox', { name: 'Novi Dućan' }).fill('konzum');
  await lista.getByRole('textbox', { name: 'Novi Dućan' }).press('Enter');
  await expect(lista.getByRole('alert')).toHaveText('Dućan Konzum već postoji.');
});

import { expect, test } from '@playwright/test';
import { zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
});

test('prvo pokretanje traži Početno stanje i plaću, pa pokazuje Slobodno do plaće', async ({ page }) => {
  await page.goto('./');
  await zapocni(page, { tekuci: '800', gotovina: '50', stedni: '2000', placa: '1350', dan: '15' });

  const blok = page.getByRole('region', { name: 'Slobodno do plaće' });
  await expect(blok).toContainText('850 €'); // Tekući + Gotovina, bez Štednog
  await expect(blok).toContainText('plaća za 8 dana (15. 12.)');
  await expect(blok).toContainText('≈ 106 €/dan'); // 850 / 8 = 106,25 → 106
});

test('iznosi se mogu upisati s decimalnim zarezom', async ({ page }) => {
  await page.goto('./');
  await zapocni(page, { tekuci: '800', gotovina: '12,50' });
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('812,50 €');
});

test('Slobodno je na vrhu svakog ekrana', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);
  for (const ekran of ['Tjedan', 'Mjesec', 'Godina']) {
    await page.getByRole('navigation', { name: 'Ekrani' }).getByRole('button', { name: ekran }).tap();
    await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('850 €');
  }
});

test('podaci ostaju nakon zatvaranja i ponovnog otvaranja aplikacije', async ({ page, context }) => {
  await page.goto('./');
  await zapocni(page);
  await page.close();

  const ponovo = await context.newPage();
  await ponovo.goto('./');
  await expect(ponovo.getByRole('region', { name: 'Slobodno do plaće' })).toContainText('850 €');
  await expect(ponovo.getByRole('form', { name: 'Početak' })).toHaveCount(0);
});

test('krivi dan plaće javlja poruku i ne prelazi dalje', async ({ page }) => {
  await page.goto('./');
  const obrazac = page.getByRole('form', { name: 'Početak' });
  await obrazac.getByLabel('Iznos plaće').fill('1350');
  await obrazac.getByLabel('Dan u mjesecu kad stiže').fill('40');
  await obrazac.getByRole('button', { name: 'Započni' }).tap();
  await expect(page.getByRole('alert')).toHaveText('Dan plaće mora biti od 1 do 31.');
  await expect(obrazac).toBeVisible();
});

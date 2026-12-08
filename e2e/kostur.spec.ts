import { expect, test } from '@playwright/test';
import { kartica, naGlavniEkran, otvori, procitajManifest, zapocni } from './pomoc';

test('Glavni ekran: „otiv“ i kartice Financije i Planovi, bez donje trake i prekidača', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);

  await expect(page.getByText('otiv', { exact: true })).toBeVisible();
  await expect(kartica(page, 'Financije')).toBeVisible();
  await expect(kartica(page, 'Planovi')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Ekrani' })).toHaveCount(0);
  await expect(page.getByRole('tablist')).toHaveCount(0);
});

test('Financije se otvaraju preko cijelog ekrana; Planovi nestaju; „otiv“ vraća na Glavni ekran', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);

  await otvori(page, 'Financije');
  await expect(kartica(page, 'Planovi')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Dodaj u Financije' })).toBeVisible();
  const ekran = page.getByRole('region', { name: 'Financije' });
  const velicina = await ekran.boundingBox();
  expect(velicina).toMatchObject({ x: 0, y: 0, width: page.viewportSize()!.width });
  expect(velicina!.height).toBeGreaterThanOrEqual(page.viewportSize()!.height);

  await naGlavniEkran(page);
  await expect(kartica(page, 'Planovi')).toBeVisible();
});

test('Planovi se otvaraju preko cijelog ekrana; dok nema Obaveza i Događaja su prazni', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);

  await otvori(page, 'Planovi');
  await expect(kartica(page, 'Financije')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Planovi' })).toContainText('Još nema Obaveza ni Događaja.');
});

test('može se dodati na početni zaslon iPhonea', async ({ page, request }) => {
  await page.goto('./');
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');

  const ikona = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect((await request.get(new URL(ikona!, page.url()).href)).ok()).toBe(true);

  expect(await procitajManifest(page, request)).toMatchObject({ display: 'standalone', start_url: '/planer/' });
});

test('radi bez interneta nakon prvog otvaranja', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Pričekaj da service worker preuzme stranicu, da je sve spremljeno.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await zapocni(page);

  await context.setOffline(true);
  await page.reload();
  await expect(kartica(page, 'Financije')).toBeVisible();
  await otvori(page, 'Financije');
});

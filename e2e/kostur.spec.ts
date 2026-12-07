import { expect, test } from '@playwright/test';
import { zapocni } from './pomoc';

test('donja traka mijenja ekran Danas, Tjedan, Mjesec, Godina', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);
  const traka = page.getByRole('navigation', { name: 'Ekrani' });

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Danas');
  for (const ekran of ['Tjedan', 'Mjesec', 'Godina', 'Danas']) {
    await traka.getByRole('button', { name: ekran }).tap();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ekran);
    await expect(traka.getByRole('button', { name: ekran })).toHaveAttribute('aria-current', 'page');
  }
});

test('prekidač Plan | Novac mijenja stranu na svakom ekranu', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);
  const prekidac = page.getByRole('tablist', { name: 'Plan ili Novac' });

  await expect(prekidac.getByRole('tab', { name: 'Plan' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Plan' })).toBeVisible();

  await prekidac.getByRole('tab', { name: 'Novac' }).tap();
  await expect(prekidac.getByRole('tab', { name: 'Novac' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Novac' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Ekrani' }).getByRole('button', { name: 'Mjesec' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mjesec');
  await expect(page.getByRole('tablist', { name: 'Plan ili Novac' })).toBeVisible();
});

test('može se dodati na početni zaslon iPhonea', async ({ page, request }) => {
  await page.goto('./');
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');

  const ikona = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect((await request.get(new URL(ikona!, page.url()).href)).ok()).toBe(true);

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(new URL(manifestHref!, page.url()).href)).json();
  expect(manifest).toMatchObject({ name: 'Planer', display: 'standalone', start_url: '/planer/' });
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
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Danas');
  await page.getByRole('navigation', { name: 'Ekrani' }).getByRole('button', { name: 'Godina' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Godina');
});

import { expect, test } from '@playwright/test';
import { zapocni } from './pomoc';

test('aplikacija se zove Otiv: naslov, ikona na početnom zaslonu i natpis na ekranu', async ({ page, request }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('Otiv');
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'Otiv');

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(new URL(manifestHref!, page.url()).href)).json();
  expect(manifest).toMatchObject({ name: 'Otiv', short_name: 'Otiv', start_url: '/planer/' });

  await zapocni(page);
  await expect(page.getByText('otiv', { exact: true })).toBeVisible();
});

test('boje vlasnika: bijela pozadina i područje sata, Slobodno u boji Financija', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);

  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#FFFEF9');
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(255, 254, 249)');
  await expect(page.locator('body')).toHaveCSS('color', 'rgb(35, 31, 32)');
  await expect(page.getByRole('region', { name: 'Slobodno do plaće' })).toHaveCSS('background-color', 'rgb(0, 107, 81)');
});

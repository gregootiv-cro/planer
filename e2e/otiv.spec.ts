import { expect, test } from '@playwright/test';
import { kartica, naGlavniEkran, otvori, procitajManifest, zapocni } from './pomoc';

test('aplikacija se zove Otiv: naslov, ikona na početnom zaslonu i natpis na ekranu', async ({ page, request }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('Otiv');
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'Otiv');

  expect(await procitajManifest(page, request)).toMatchObject({ name: 'Otiv', short_name: 'Otiv' });

  await zapocni(page);
  await expect(page.getByText('otiv', { exact: true })).toBeVisible();
});

test('boje vlasnika: Glavni ekran na pozadini #F5F1ED, kartice zelena i plava', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);

  await expect(page.locator('body')).toHaveCSS('color', 'rgb(35, 31, 32)');
  await expect(kartica(page, 'Financije')).toHaveCSS('background-color', 'rgb(0, 107, 81)');
  await expect(kartica(page, 'Planovi')).toHaveCSS('background-color', 'rgb(5, 47, 95)');
});

test('područje sata i pozadina iza stranice prate ono što je otvoreno', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);
  const tema = page.locator('meta[name="theme-color"]');
  const html = page.locator('html');

  await expect(tema).toHaveAttribute('content', '#f5f1ed');
  await expect(html).toHaveCSS('background-color', 'rgb(245, 241, 237)');

  await otvori(page, 'Financije');
  await expect(tema).toHaveAttribute('content', '#006b51');
  await expect(html).toHaveCSS('background-color', 'rgb(0, 107, 81)');

  await naGlavniEkran(page);
  await otvori(page, 'Planovi');
  await expect(tema).toHaveAttribute('content', '#052f5f');
  await expect(html).toHaveCSS('background-color', 'rgb(5, 47, 95)');

  await naGlavniEkran(page);
  await expect(tema).toHaveAttribute('content', '#f5f1ed');
});

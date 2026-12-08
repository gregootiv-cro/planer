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

test('boje vlasnika: Glavni ekran bijel, kartice zelena i ružičasta', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);

  await expect(page.locator('body')).toHaveCSS('color', 'rgb(35, 31, 32)');
  await expect(kartica(page, 'Financije')).toHaveCSS('background-color', 'rgb(0, 107, 81)');
  await expect(kartica(page, 'Planovi')).toHaveCSS('background-color', 'rgb(242, 113, 120)');
});

test('područje sata i pozadina iza stranice prate ono što je otvoreno', async ({ page }) => {
  await page.goto('./');
  await zapocni(page);
  const tema = page.locator('meta[name="theme-color"]');
  const html = page.locator('html');

  await expect(tema).toHaveAttribute('content', '#fffef9');
  await expect(html).toHaveCSS('background-color', 'rgb(255, 254, 249)');

  await otvori(page, 'Financije');
  await expect(tema).toHaveAttribute('content', '#006b51');
  await expect(html).toHaveCSS('background-color', 'rgb(0, 107, 81)');

  await naGlavniEkran(page);
  await otvori(page, 'Planovi');
  await expect(tema).toHaveAttribute('content', '#aa5459'); // tamnija, da sat bude bijel
  await expect(html).toHaveCSS('background-color', 'rgb(170, 84, 89)'); // tamnija ružičasta ispod sata
  await expect(page.getByRole('region', { name: 'Planovi' })).toHaveCSS('background-image', /rgb\(242, 113, 120\)/);

  await naGlavniEkran(page);
  await expect(tema).toHaveAttribute('content', '#fffef9');
});

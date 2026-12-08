import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** Prođe prvo pokretanje s izmišljenim iznosima. */
export async function zapocni(
  page: Page,
  { tekuci = '800', gotovina = '50', stedni = '2000', placa = '1350', dan = '15' } = {},
) {
  const obrazac = page.getByRole('form', { name: 'Početak' });
  await obrazac.getByLabel('Tekući').fill(tekuci);
  await obrazac.getByLabel('Gotovina').fill(gotovina);
  await obrazac.getByLabel('Štedni').fill(stedni);
  await obrazac.getByLabel('Iznos plaće').fill(placa);
  await obrazac.getByLabel('Dan u mjesecu kad stiže').fill(dan);
  await obrazac.getByRole('button', { name: 'Započni' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Danas');
}

/** Prebaci prekidač na Plan ili Novac. */
export async function strana(page: Page, ime: 'Plan' | 'Novac') {
  await page.getByRole('tablist', { name: 'Plan ili Novac' }).getByRole('tab', { name: ime }).tap();
}

/** Web manifest aplikacije (ime, ikone, adresa), kako ga vidi iPhone pri dodavanju na početni zaslon. */
export async function procitajManifest(page: Page, request: APIRequestContext) {
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  return (await request.get(new URL(href!, page.url()).href)).json();
}

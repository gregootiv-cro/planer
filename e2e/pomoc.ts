import { expect, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import type { Dio } from '../src/ekrani/GlavniEkran';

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
  await expect(kartica(page, 'Financije')).toBeVisible();
}

/** Kartica Financije ili Planovi na Glavnom ekranu. */
export function kartica(page: Page, ime: Dio) {
  return page.getByRole('button', { name: new RegExp(`^${ime}`) });
}

/** Otvori Financije ili Planove preko cijelog ekrana. */
export async function otvori(page: Page, ime: Dio) {
  await kartica(page, ime).tap();
  await expect(page.getByRole('heading', { level: 1, name: ime })).toBeVisible();
}

/** Dodir na „otiv“: natrag na Glavni ekran. */
export async function naGlavniEkran(page: Page) {
  await page.getByRole('button', { name: 'otiv' }).tap();
  await expect(kartica(page, 'Financije')).toBeVisible();
}

/** Web manifest aplikacije (ime, ikone, adresa), kako ga vidi iPhone pri dodavanju na početni zaslon. */
export async function procitajManifest(page: Page, request: APIRequestContext) {
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  return (await request.get(new URL(href!, page.url()).href)).json();
}

/** Povuci prozor (dijalog) prema dolje za `za` piksela, hvatajući ga za vrh (naslov). */
export async function povuciDolje(page: Page, za = 250) {
  await povuci(page, page.getByRole('dialog').locator('.naslov-lista'), za);
}

/** Uhvati element prstom (mišem) i povuci ga okomito za `za` piksela (negativno je prema gore).
 *  S `pusti: false` prst ostaje na ekranu (za provjeru usred povlačenja). */
export async function povuci(page: Page, hvatiste: Locator, za: number, { pusti = true } = {}) {
  await hvatiste.click({ trial: true }); // pričeka da element stoji na mjestu (npr. kraj animacije)
  const okvir = (await hvatiste.boundingBox())!;
  const x = okvir.x + okvir.width / 2;
  const y = okvir.y + okvir.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + za, { steps: 8 });
  if (pusti) await page.mouse.up();
}

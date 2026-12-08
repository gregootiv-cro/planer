import { expect, test, type Page } from '@playwright/test';
import { otvori, zapocni } from './pomoc';

const lista = (page: Page, ime: string) => page.getByRole('list', { name: ime });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00')); // utorak
  await page.goto('./');
  await zapocni(page);
});

/** Teretana u 7:00 pon/sri/pet, od danas. */
async function dodajTeretanu(page: Page) {
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog');
  await d.getByRole('radio', { name: 'Događaj' }).tap();
  await d.getByRole('button', { name: 'Teretana' }).tap();
  await d.getByLabel('Sat').fill('07:00');
  await d.getByRole('radiogroup', { name: 'Ponavljanje' }).getByRole('radio', { name: 'Tjedno' }).tap();
  const dani = d.getByLabel('Dani u tjednu');
  await expect(dani.getByRole('button', { name: 'utorak' })).toHaveAttribute('aria-pressed', 'true'); // dan početka
  await dani.getByRole('button', { name: 'utorak' }).tap();
  for (const dan of ['ponedjeljak', 'srijeda', 'petak']) await dani.getByRole('button', { name: dan }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(d).toBeHidden();
}

test('Teretana pon/sri/pet pojavljuje se na pravim danima', async ({ page }) => {
  await otvori(page, 'Planovi');
  await dodajTeretanu(page);

  await expect(lista(page, 'Danas')).toHaveCount(0); // utorak nije termin
  await expect(lista(page, 'srijeda 9. 12.')).toContainText('07:00Teretana↻');
  await expect(lista(page, 'četvrtak 10. 12.')).toHaveCount(0);
  await expect(lista(page, 'petak 11. 12.')).toContainText('Teretana');
  await expect(lista(page, 'Kasnije')).toContainText('Teretana↻14. 12.');
  await expect(page.getByRole('img', { name: 'ponavlja se svaki tjedan' }).first()).toBeVisible();
});

test('promjena jednog termina ne mijenja ostale', async ({ page }) => {
  await otvori(page, 'Planovi');
  await dodajTeretanu(page);

  await lista(page, 'srijeda 9. 12.')
    .getByRole('button', { name: /Teretana/ })
    .tap();
  const d = page.getByRole('dialog', { name: 'Uredi Događaj' });
  await d.getByLabel('Sat').fill('18:00');
  await d.getByRole('button', { name: 'Spremi samo ovaj termin' }).tap();

  await expect(lista(page, 'srijeda 9. 12.')).toContainText('18:00Teretana');
  await expect(lista(page, 'petak 11. 12.')).toContainText('07:00Teretana');

  // Brisanje samo jednog termina, pa Poništi
  await lista(page, 'petak 11. 12.')
    .getByRole('button', { name: /Teretana/ })
    .tap();
  await page.getByRole('button', { name: 'Obriši samo ovaj termin' }).tap();
  await page.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(lista(page, 'petak 11. 12.')).toHaveCount(0);
  await expect(lista(page, 'Kasnije')).toContainText('Teretana');
  await page.getByRole('button', { name: 'Poništi' }).tap();
  await expect(lista(page, 'petak 11. 12.')).toContainText('Teretana');
});

test('kad se Ponavljajuća Obaveza označi gotovom, odmah se pojavljuje sljedeća', async ({ page }) => {
  await otvori(page, 'Planovi');
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog', { name: 'Nova Obaveza' });
  await d.getByLabel('Naziv').fill('Zaliti cvijeće');
  await d.getByRole('radio', { name: 'Tjedno' }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();

  await page.getByRole('checkbox', { name: 'Zaliti cvijeće' }).tap();
  await expect(lista(page, 'Za napraviti').getByRole('checkbox')).toBeChecked();
  await expect(lista(page, 'Kasnije')).toContainText('Zaliti cvijeće↻15. 12.');

  await lista(page, 'Za napraviti').getByRole('checkbox').tap(); // poništi kvačicu
  await expect(lista(page, 'Kasnije')).toHaveCount(0);
});

test('mjesečni Račun nosi zadnji plaćeni iznos', async ({ page }) => {
  await otvori(page, 'Financije');
  await page.getByRole('button', { name: /^Računi/ }).tap();
  await page.getByRole('button', { name: 'Dodaj Račun' }).tap();
  const d = page.getByRole('dialog', { name: 'Novi Račun' });
  await d.getByLabel('Naziv').fill('Struja');
  await d.getByLabel('Iznos').fill('45');
  await d.getByLabel('Rok').fill('2026-12-12');
  await d.getByRole('radio', { name: 'Mjesečno' }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();

  await page.getByRole('button', { name: 'Plati Struja' }).tap();
  const placanje = page.getByRole('dialog', { name: 'Plati: Struja' });
  await placanje.getByLabel('Iznos').fill('47,30');
  await placanje.getByRole('button', { name: /^Plati/ }).tap();

  await expect(lista(page, 'Za platiti')).toContainText('Struja↻do 12. 1.47,30 €');
});

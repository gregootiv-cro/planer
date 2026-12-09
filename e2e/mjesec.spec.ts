import { expect, test, type Page } from '@playwright/test';
import { naGlavniEkran, otvori, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00')); // utorak; plaća 15., pa Plaćni mjesec od 15. 11.
  await page.goto('./');
  await zapocni(page); // Tekući 800 €, Gotovina 50 €, Štedni 2.000 €
});

async function dodajTrosak(page: Page, iznos: string, kategorija: string) {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  const d = page.getByRole('dialog', { name: 'Novi Trošak' });
  for (const t of iznos) await d.getByRole('button', { name: t, exact: true }).tap();
  await d.getByRole('radio', { name: kategorija }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(d).toBeHidden();
}

test('Uskladi: stvarno stanje Gotovine postaje Trošak u Razno označen kao usklađivanje', async ({ page }) => {
  await otvori(page, 'Financije');
  await page.getByRole('button', { name: 'Uskladi Gotovina' }).tap();
  const d = page.getByRole('dialog', { name: 'Uskladi Gotovina' });
  await expect(d).toContainText('U aplikaciji: 50 €');
  await d.getByLabel('Iznos').fill('32,5');
  await expect(d).toContainText('Upisat će se Trošak 17,50 € (Razno).');
  await d.getByRole('button', { name: 'Uskladi', exact: true }).tap();
  await expect(d).toBeHidden();

  const stanja = page.getByRole('list', { name: 'Stanja Novčanika' });
  await expect(stanja.getByRole('listitem').nth(1)).toHaveText('Gotovina32,50 €');
  await expect(page.getByRole('list', { name: 'Današnje Stavke' })).toContainText('Usklađivanje');

  await page.getByRole('button', { name: 'Poništi' }).tap();
  await expect(stanja.getByRole('listitem').nth(1)).toHaveText('Gotovina50 €');
});

test('Pregled → Mjesec: Plaćni mjesec, Kategorije, Stavke s filtrom i kalendar', async ({ page }) => {
  await otvori(page, 'Financije');
  await dodajTrosak(page, '12', 'Hrana');
  await dodajTrosak(page, '30', 'Izlasci');
  await naGlavniEkran(page);
  await otvori(page, 'Planovi');
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const unos = page.getByRole('dialog', { name: 'Nova Obaveza' });
  await unos.getByRole('textbox', { name: 'Naziv' }).fill('Platiti vrtić');
  await unos.getByRole('button', { name: 'Spremi' }).tap();
  await expect(unos).toBeHidden();
  await naGlavniEkran(page);

  await page.getByRole('button', { name: 'pregled', exact: true }).tap();
  const pregled = page.getByRole('region', { name: 'Pregled' });
  await pregled.getByRole('radiogroup', { name: 'Razdoblje' }).getByRole('radio', { name: 'Mjesec' }).tap();
  await expect(pregled).toContainText('Plaćni mjesec 15. 11.–14. 12. · plaća 15. 12.');
  await expect(pregled.getByRole('list', { name: 'Potrošnja po Kategorijama' }).getByRole('listitem')).toHaveText([
    'Izlasci30 €',
    'Hrana12 €',
  ]);

  const stavke = pregled.getByRole('list', { name: 'Stavke' });
  await expect(stavke.getByRole('listitem')).toHaveCount(2);
  await pregled.getByRole('combobox', { name: 'Kategorija' }).selectOption({ label: 'Hrana' });
  await expect(stavke.getByRole('listitem')).toHaveText(['8. 12.Hrana−12 €']);
  await pregled.getByRole('combobox', { name: 'Novčanik' }).selectOption('Gotovina');
  await expect(pregled.getByText('Nema Stavki.')).toBeVisible();

  // Kalendar prosinca: danas je odabran i pokazuje Obavezu
  const kalendar = pregled.getByRole('group', { name: 'Kalendar' });
  await expect(kalendar.getByRole('button')).toHaveCount(31);
  await expect(kalendar.getByRole('button', { name: '8. 12., 1' })).toHaveAttribute('aria-pressed', 'true');
  await expect(pregled.getByRole('list', { name: 'utorak 8. 12.' })).toHaveText('○Platiti vrtić');
  await kalendar.getByRole('button', { name: '9. 12.', exact: true }).tap();
  await expect(pregled.getByText('Ništa.')).toBeVisible();
});

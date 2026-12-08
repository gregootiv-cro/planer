import { expect, test, type Page } from '@playwright/test';
import { kartica, naGlavniEkran, otvori, zapocni } from './pomoc';

const lista = (page: Page, ime: string) => page.getByRole('list', { name: ime });
const kvacica = (page: Page, naziv: string) => page.getByRole('checkbox', { name: new RegExp(naziv) });

async function dodajObavezu(page: Page, naziv: string, rok?: 'Danas' | 'Sutra' | 'Bez roka') {
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog', { name: 'Nova Obaveza' });
  await d.getByRole('textbox', { name: 'Naziv' }).fill(naziv);
  if (rok) await d.getByRole('radiogroup', { name: 'Rok' }).getByRole('radio', { name: rok }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(d).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.goto('./');
  await zapocni(page);
  await otvori(page, 'Planovi');
});

test('dodaj Obavezu za danas i označi je gotovom; kvačica se može poništiti', async ({ page }) => {
  await dodajObavezu(page, 'Platiti vrtić'); // rok je zadano danas

  await expect(lista(page, 'Za napraviti')).toContainText('Platiti vrtić');
  await expect(kvacica(page, 'Platiti vrtić')).not.toBeChecked();
  await kvacica(page, 'Platiti vrtić').tap();
  await expect(kvacica(page, 'Platiti vrtić')).toBeChecked();
  await kvacica(page, 'Platiti vrtić').tap();
  await expect(kvacica(page, 'Platiti vrtić')).not.toBeChecked();

  await kvacica(page, 'Platiti vrtić').tap();
  await expect(kvacica(page, 'Platiti vrtić')).toBeChecked(); // prikazuje se tek kad je spremljeno
  await page.reload(); // gotova ostaje zapamćena
  await otvori(page, 'Planovi');
  await expect(kvacica(page, 'Platiti vrtić')).toBeChecked();
});

test('zakašnjela Obaveza je crvena i ostaje dok se ne riješi', async ({ page }) => {
  await dodajObavezu(page, 'Vratiti knjigu');
  await page.clock.setFixedTime(new Date('2026-12-11T10:00:00'));
  await page.reload();
  await otvori(page, 'Planovi');

  const red = lista(page, 'Za napraviti').getByRole('listitem').filter({ hasText: 'Vratiti knjigu' });
  await expect(red).toContainText('kasni · 8. 12.');
  await expect(red.locator('.kasni')).toHaveCSS('color', 'rgb(255, 180, 171)');
});

test('Obaveza bez roka i Obaveza za sutra', async ({ page }) => {
  await dodajObavezu(page, 'Odnijeti jaknu na čišćenje', 'Bez roka');
  await dodajObavezu(page, 'Nazvati vodoinstalatera', 'Sutra');

  await expect(lista(page, 'Bez roka')).toContainText('Odnijeti jaknu na čišćenje');
  await expect(lista(page, 'srijeda 9. 12.')).toContainText('Nazvati vodoinstalatera');
  await expect(lista(page, 'Za napraviti')).toHaveCount(0);
});

test('rok može biti bilo koji datum', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog', { name: 'Nova Obaveza' });
  await d.getByRole('textbox', { name: 'Naziv' }).fill('Registrirati auto');
  await d.getByRole('radio', { name: 'Datum' }).tap();
  await d.getByLabel('Datum roka').fill('2026-12-20');
  await d.getByRole('button', { name: 'Spremi' }).tap();

  await expect(lista(page, 'Kasnije')).toContainText('Registrirati auto20. 12.');
});

test('kartica Planovi na Glavnom ekranu pokazuje današnje Obaveze', async ({ page }) => {
  await dodajObavezu(page, 'Platiti vrtić');
  await dodajObavezu(page, 'Kupiti poklon');
  await kvacica(page, 'Platiti vrtić').tap();
  await naGlavniEkran(page);

  await expect(kartica(page, 'Planovi')).toContainText('1 / 2');
  await expect(kartica(page, 'Planovi')).toContainText('Obaveza za napraviti gotovo');
});

test('dodir na Obavezu otvara uređivanje: promijeni naziv i rok', async ({ page }) => {
  await dodajObavezu(page, 'Platiti vrtć');
  await lista(page, 'Za napraviti')
    .getByRole('button', { name: /Platiti vrtć/ })
    .tap();
  const d = page.getByRole('dialog', { name: 'Uredi Obavezu' });
  await expect(d.getByRole('textbox', { name: 'Naziv' })).toHaveValue('Platiti vrtć');
  await expect(d.getByRole('radio', { name: 'Danas' })).toBeChecked();

  await d.getByRole('textbox', { name: 'Naziv' }).fill('Platiti vrtić');
  await d.getByRole('radio', { name: 'Bez roka' }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();

  await expect(lista(page, 'Bez roka')).toContainText('Platiti vrtić');
  await expect(lista(page, 'Za napraviti')).toHaveCount(0);
});

test('brisanje Obaveze traži potvrdu, a Poništi je vraća', async ({ page }) => {
  await dodajObavezu(page, 'Vratiti knjigu');
  await lista(page, 'Za napraviti')
    .getByRole('button', { name: /Vratiti knjigu/ })
    .tap();
  const d = page.getByRole('dialog', { name: 'Uredi Obavezu' });
  await d.getByRole('button', { name: 'Obriši Obavezu' }).tap();
  await d.getByRole('button', { name: 'Da, obriši' }).tap();

  await expect(d).toBeHidden();
  await expect(page.getByText('Vratiti knjigu', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Obrisano: Vratiti knjigu');
  await page.getByRole('status').getByRole('button', { name: 'Poništi' }).tap();
  await expect(lista(page, 'Za napraviti')).toContainText('Vratiti knjigu');
});

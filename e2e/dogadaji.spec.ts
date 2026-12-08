import { expect, test, type Page } from '@playwright/test';
import { kartica, naGlavniEkran, otvori, zapocni } from './pomoc';

const lista = (page: Page, ime: string) => page.getByRole('list', { name: ime });

async function dodajDogadaj(
  page: Page,
  naziv: string,
  { dan, sat, cijeliDan = false }: { dan?: 'Danas' | 'Sutra'; sat?: string; cijeliDan?: boolean } = {},
) {
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog');
  await d.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: 'Događaj' }).tap();
  await expect(d).toHaveAccessibleName('Novi Događaj');
  await d.getByRole('textbox', { name: 'Naziv' }).fill(naziv);
  if (dan) await d.getByRole('radiogroup', { name: 'Dan' }).getByRole('radio', { name: dan }).tap();
  if (sat) await d.getByLabel('Sat').fill(sat);
  if (cijeliDan) await d.getByLabel('Cijeli dan').check();
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(d).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.goto('./');
  await zapocni(page);
  await otvori(page, 'Planovi');
});

test('današnji Događaji stoje po satu, a „sada“ između prošlih i budućih', async ({ page }) => {
  await dodajDogadaj(page, 'Padel', { sat: '18:30' });
  await dodajDogadaj(page, 'Sastanak', { sat: '09:00' });
  await dodajDogadaj(page, 'Rođendan', { cijeliDan: true });

  await expect(lista(page, 'Danas').getByRole('listitem')).toHaveText([
    'cijeli danRođendan',
    '09:00Sastanak',
    'sada',
    '18:30Padel',
  ]);
  // Događaj nema kvačicu
  await expect(lista(page, 'Danas').getByRole('checkbox')).toHaveCount(0);
});

test('prijedlog naziva upisuje naziv, a sat je zadano sljedeći puni sat', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog');
  await d.getByRole('radio', { name: 'Događaj' }).tap();
  await d.getByRole('button', { name: 'Teretana' }).tap();
  await expect(d.getByRole('textbox', { name: 'Naziv' })).toHaveValue('Teretana');
  await expect(d.getByLabel('Sat')).toHaveValue('11:00');
  await d.getByRole('button', { name: 'Spremi' }).tap();

  await expect(lista(page, 'Danas')).toContainText('11:00Teretana');
});

test('ispod današnjeg dana vide se sljedeći dani s Događajima i Obavezama', async ({ page }) => {
  await dodajDogadaj(page, 'Dogovor', { dan: 'Sutra', sat: '17:00' });
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog', { name: 'Nova Obaveza' });
  await d.getByRole('textbox', { name: 'Naziv' }).fill('Kupiti poklon');
  await d.getByRole('radio', { name: 'Sutra' }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();

  const sutra = lista(page, 'srijeda 9. 12.');
  await expect(sutra.getByRole('listitem')).toHaveText(['17:00Dogovor', 'Kupiti poklon']);
  await expect(sutra.getByRole('checkbox', { name: 'Kupiti poklon' })).toBeVisible();
  await expect(sutra.getByRole('checkbox')).toHaveCount(1); // samo Obaveza
});

test('Događaj se može urediti i obrisati (uz Poništi)', async ({ page }) => {
  await dodajDogadaj(page, 'Padel', { sat: '18:30' });

  await lista(page, 'Danas').getByRole('button', { name: 'Padel' }).tap();
  const d = page.getByRole('dialog', { name: 'Uredi Događaj' });
  await expect(d.getByLabel('Sat')).toHaveValue('18:30');
  await d.getByLabel('Sat').fill('19:00');
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(lista(page, 'Danas')).toContainText('19:00Padel');

  await lista(page, 'Danas').getByRole('button', { name: 'Padel' }).tap();
  await page.getByRole('button', { name: 'Obriši Događaj' }).tap();
  await page.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(page.getByText('Još nema Obaveza ni Događaja.')).toBeVisible();
  await page.getByRole('button', { name: 'Poništi' }).tap();
  await expect(lista(page, 'Danas')).toContainText('19:00Padel');
});

test('kartica Planovi pokazuje sljedeći današnji Događaj', async ({ page }) => {
  await dodajDogadaj(page, 'Sastanak', { sat: '09:00' });
  await dodajDogadaj(page, 'Padel', { sat: '18:30' });
  await naGlavniEkran(page);

  await expect(kartica(page, 'Planovi')).toContainText('sljedeće: Padel 18:30');
});

test('„sada“ se pomiče kako vrijeme prolazi, bez ponovnog otvaranja', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T10:00:00') });
  await page.reload();
  await otvori(page, 'Planovi');
  await dodajDogadaj(page, 'Sastanak', { sat: '10:30' });
  await expect(lista(page, 'Danas').getByRole('listitem')).toHaveText(['sada', '10:30Sastanak']);

  await page.clock.runFor(45 * 60_000);
  await expect(lista(page, 'Danas').getByRole('listitem')).toHaveText(['10:30Sastanak', 'sada']);
});

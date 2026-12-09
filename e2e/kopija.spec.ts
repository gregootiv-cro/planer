import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { naGlavniEkran, otvori, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-09T10:00:00'));
  await page.goto('./');
  await zapocni(page); // Tekući 800 €
});

async function dodajTrosak(page: import('@playwright/test').Page, iznos: string) {
  await otvori(page, 'Financije');
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  const d = page.getByRole('dialog', { name: 'Novi Trošak' });
  for (const t of iznos) await d.getByRole('button', { name: t, exact: true }).tap();
  await d.getByRole('radio', { name: 'Hrana' }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(d).toBeHidden();
  await naGlavniEkran(page);
}

test('Izvezi podatke pa Uvezi (uz potvrdu) vraća isto stanje', async ({ page }) => {
  await dodajTrosak(page, '30');
  await page.getByRole('button', { name: 'Postavke' }).tap();
  const postavke = page.getByRole('dialog', { name: 'Postavke' });
  await expect(postavke.getByLabel('Zadnji izvoz')).toHaveText('Još nisi izvezao podatke.');
  const preuzimanje = page.waitForEvent('download');
  await postavke.getByRole('button', { name: 'Izvezi podatke' }).tap();
  const datoteka = await preuzimanje;
  expect(datoteka.suggestedFilename()).toBe('otiv-kopija-2026-12-09.json');
  const putanja = test.info().outputPath('kopija.json');
  await datoteka.saveAs(putanja);
  // Kao da je odabrana u Datotekama iPhonea.
  const kopija = { name: datoteka.suggestedFilename(), mimeType: 'application/json', buffer: readFileSync(putanja) };
  await expect(postavke.getByLabel('Zadnji izvoz')).toHaveText('Zadnji izvoz: 9. 12.');
  await postavke.press('Escape');
  await expect(postavke).toBeHidden();

  await dodajTrosak(page, '50');
  await expect(page.getByText('danas potrošeno 80 €')).toBeVisible();

  await page.getByRole('button', { name: 'Postavke' }).tap();
  await postavke.getByLabel('Datoteka sigurnosne kopije').setInputFiles(kopija);
  const potvrda = postavke.getByRole('group', { name: 'Potvrda uvoza' });
  await expect(potvrda).toContainText('Uvoz zamjenjuje sve sadašnje podatke kopijom od 9. 12.');
  await potvrda.getByRole('button', { name: 'Ne uvozi' }).tap();
  await expect(page.getByText('danas potrošeno 80 €')).toBeVisible();

  await postavke.getByLabel('Datoteka sigurnosne kopije').setInputFiles(kopija);
  await potvrda.getByRole('button', { name: 'Da, uvezi' }).tap();
  await expect(postavke).toBeHidden();
  await expect(page.getByRole('status')).toContainText('Podaci su uvezeni.');
  await expect(page.getByText('danas potrošeno 30 €')).toBeVisible();

  // Uvezeno ostaje i nakon ponovnog otvaranja aplikacije.
  await page.reload();
  await expect(page.getByText('danas potrošeno 30 €')).toBeVisible();
});

test('datoteka koja nije kopija Otiva se odbija', async ({ page }) => {
  await page.getByRole('button', { name: 'Postavke' }).tap();
  const postavke = page.getByRole('dialog', { name: 'Postavke' });
  await postavke.getByLabel('Datoteka sigurnosne kopije').setInputFiles({
    name: 'nesto.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"a":1}'),
  });
  await expect(postavke.getByRole('alert')).toHaveText('Ovo nije sigurnosna kopija Otiva.');
  await expect(postavke.getByRole('group', { name: 'Potvrda uvoza' })).toHaveCount(0);
});

test('nakon 7 dana bez kopije Glavni ekran podsjeća; Izvezi ga makne', async ({ page }) => {
  const podsjetnik = page.getByRole('note', { name: 'Podsjetnik na izvoz' });
  await expect(podsjetnik).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
  await page.reload();
  await expect(podsjetnik).toBeVisible();
  const preuzimanje = page.waitForEvent('download');
  await podsjetnik.getByRole('button', { name: 'Izvezi' }).tap();
  await preuzimanje;
  await expect(podsjetnik).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Podaci su izvezeni.');
});

test('Kreni ispočetka s Financijama: Troškovi nestaju, Stanja ostaju; Poništi vraća', async ({ page }) => {
  await dodajTrosak(page, '30');
  await otvori(page, 'Financije');
  const stanja = page.getByRole('list', { name: 'Stanja Novčanika' }).getByRole('listitem');
  await expect(stanja).toHaveText(['Tekući770 €', 'Gotovina50 €', 'Štedni2.000 €']);
  await naGlavniEkran(page);

  await page.getByRole('button', { name: 'Postavke' }).tap();
  const postavke = page.getByRole('dialog', { name: 'Postavke' });
  await postavke.getByRole('button', { name: 'Kreni ispočetka s Financijama' }).tap();
  await postavke
    .getByRole('group', { name: 'Potvrda: Financije ispočetka' })
    .getByRole('button', { name: 'Da, obriši' })
    .tap();
  await expect(postavke).toBeHidden();
  await expect(page.getByText('danas potrošeno 0 €')).toBeVisible();

  await otvori(page, 'Financije');
  await expect(stanja).toHaveText(['Tekući770 €', 'Gotovina50 €', 'Štedni2.000 €']);
  await expect(page.getByText('Danas još ništa nije upisano.')).toBeVisible();
  await page.getByRole('status').getByRole('button', { name: 'Poništi' }).tap();
  await expect(page.getByRole('list', { name: 'Današnje Stavke' })).toContainText('Hrana');
});

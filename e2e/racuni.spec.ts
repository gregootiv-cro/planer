import { expect, test, type Page } from '@playwright/test';
import { otvori, povuciDolje, zapocni } from './pomoc';

const prozorcic = (page: Page, ime: 'Računi' | 'Pretplate') =>
  page.getByRole('button', { name: new RegExp(`^${ime}`) });
const slobodno = (page: Page) => page.getByRole('region', { name: 'Slobodno do plaće' });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.goto('./');
  await zapocni(page); // Tekući 800 + Gotovina 50, plaća 15. u mjesecu
  await otvori(page, 'Financije');
});

/** Upisuje plaćeni Račun u prozoru Računi (mjesec se pomiče strelicama od ponuđenog). */
async function upisiRacun(page: Page, vrsta: string, iznos: string, pomakMjeseca = 0) {
  const popis = page.getByRole('dialog', { name: 'Računi' });
  if (!(await popis.isVisible())) await prozorcic(page, 'Računi').tap();
  await popis.getByRole('radio', { name: vrsta }).tap();
  for (let i = 0; i < Math.abs(pomakMjeseca); i++) {
    await popis.getByRole('button', { name: pomakMjeseca > 0 ? 'Sljedeći mjesec' : 'Prethodni mjesec' }).tap();
  }
  await popis.getByLabel('Iznos').fill(iznos);
  await popis.getByRole('button', { name: /^Upiši/ }).tap();
  await expect(popis.getByLabel('Iznos')).toHaveValue('');
}

test('Račun: vrsta, mjesec i iznos; postaje Trošak u Kategoriji Računi s Tekućeg; ispod po mjesecima', async ({
  page,
}) => {
  await prozorcic(page, 'Računi').tap();
  const racuni = page.getByRole('dialog', { name: 'Računi' });
  await expect(racuni.getByRole('radiogroup', { name: 'Vrsta Računa' })).toContainText(
    'StrujaPlinHolding i pričuvaA1+ Nova',
  );
  await expect(racuni.getByLabel('Mjesec Računa')).toHaveText('studeni 2026'); // nudi se prošli mjesec
  await expect(racuni.getByText('Još nema upisanih Računa.')).toBeVisible();

  await upisiRacun(page, 'Struja', '47,30');
  await upisiRacun(page, 'A1', '25');
  await upisiRacun(page, 'Plin', '30', 1); // prosinac
  await expect(racuni.getByRole('list', { name: 'Računi: studeni 2026' })).toContainText(
    'Strujaplaćeno 8. 12.47,30 €A1plaćeno 8. 12.25 €',
  );
  await expect(racuni.getByRole('heading', { name: 'studeni 2026' })).toContainText('72,30 €');
  await expect(racuni.getByRole('list', { name: 'Računi: prosinac 2026' })).toContainText('Plin');

  await povuciDolje(page);
  await expect(prozorcic(page, 'Računi')).toContainText('30 €za prosinac');
  await expect(page.getByRole('list', { name: 'Stanja Novčanika' }).getByRole('listitem').first()).toHaveText(
    'Tekući697,70 €',
  );
  await expect(page.getByRole('list', { name: 'Današnje Stavke' })).toContainText('Struja');
});

test('nova vrsta Računa', async ({ page }) => {
  await prozorcic(page, 'Računi').tap();
  const racuni = page.getByRole('dialog', { name: 'Računi' });
  await racuni.getByRole('button', { name: '+ Nova' }).tap();
  await racuni.getByLabel('Nova vrsta Računa').fill('Voda');
  await racuni.getByRole('button', { name: 'Dodaj', exact: true }).tap();
  await expect(racuni.getByRole('radio', { name: 'Voda' })).toHaveAttribute('aria-checked', 'true');
  await upisiRacun(page, 'Voda', '20');
  await expect(racuni.getByRole('list', { name: 'Računi: studeni 2026' })).toContainText('Voda');
});

test('Račun se može urediti i obrisati (uz Poništi)', async ({ page }) => {
  await upisiRacun(page, 'Struja', '20');
  await page.getByRole('button', { name: /^Struja/ }).tap();
  const d = page.getByRole('dialog', { name: 'Uredi Račun' });
  await expect(d.getByLabel('Iznos')).toHaveValue('20');
  await d.getByRole('radio', { name: 'Plin' }).tap();
  await d.getByRole('button', { name: 'Prethodni mjesec' }).tap();
  await d.getByLabel('Iznos').fill('22');
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(page.getByRole('list', { name: 'Računi: listopad 2026' })).toContainText('Plinplaćeno 8. 12.22 €');

  await page.getByRole('button', { name: /^Plin/ }).tap();
  await page.getByRole('button', { name: 'Obriši Račun' }).tap();
  await page.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(page.getByText('Još nema upisanih Računa.')).toBeVisible();
  await page.getByRole('button', { name: 'Poništi' }).tap();
  await expect(page.getByRole('list', { name: 'Računi: listopad 2026' })).toContainText('Plin');
});

test('dodaj Pretplatu: mjesečna i godišnja, zbroj na prozorčiću', async ({ page }) => {
  await prozorcic(page, 'Pretplate').tap();
  const popis = page.getByRole('dialog', { name: 'Pretplate' });
  await expect(popis).toContainText('Još nema Pretplata.');

  await popis.getByRole('button', { name: 'Dodaj Pretplatu' }).tap();
  let d = page.getByRole('dialog', { name: 'Nova Pretplata' });
  await d.getByLabel('Naziv').fill('Mobitel');
  await d.getByLabel('Iznos').fill('15,99');
  await d.getByLabel('Dan u mjesecu').fill('5');
  await d.getByRole('button', { name: 'Spremi' }).tap();

  await popis.getByRole('button', { name: 'Dodaj Pretplatu' }).tap();
  d = page.getByRole('dialog', { name: 'Nova Pretplata' });
  await d.getByLabel('Naziv').fill('Oblak');
  await d.getByLabel('Iznos').fill('30');
  await d.getByRole('radio', { name: 'Godišnje' }).tap();
  await d.getByLabel('Datum').fill('2026-03-03');
  await d.getByRole('button', { name: 'Spremi' }).tap();

  await expect(popis.getByRole('listitem')).toHaveText(['Mobitelsvaki mjesec 5.15,99 €', 'Oblakgodišnje 3. 3.30 €']);
  await expect(popis).toContainText('Mjesečno 15,99 €');
  await expect(popis).toContainText('Godišnje 30 €');

  await popis.getByRole('button', { name: /^Mobitel/ }).tap();
  await page.getByRole('button', { name: 'Obriši Pretplatu' }).tap();
  await page.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(popis.getByRole('listitem')).toHaveCount(1);
  await povuciDolje(page);

  await expect(prozorcic(page, 'Pretplate')).toContainText('2,50 €mjesečno · 1 Pretplata');
  await expect(slobodno(page)).toContainText('850 €'); // Pretplate ne diraju Slobodno
});

test('Stanje svakog Novčanika vidi se ispod Slobodnog i prati upisane Račune', async ({ page }) => {
  const stanja = page.getByRole('list', { name: 'Stanja Novčanika' });
  await expect(stanja.getByRole('listitem')).toHaveText(['Tekući800 €', 'Gotovina50 €', 'Štedni2.000 €']);
  await upisiRacun(page, 'Struja', '45');
  await povuciDolje(page);
  await expect(stanja.getByRole('listitem').first()).toHaveText('Tekući755 €');
});

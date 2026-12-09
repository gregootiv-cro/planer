import { expect, test, type Page } from '@playwright/test';
import { naGlavniEkran, otvori, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00')); // utorak
  await page.goto('./');
  await zapocni(page);
});

/** Teretana u 7:00 svaki utorak, od danas (danas, 15., 22. i 29. 12.). */
async function dodajTeretanu(page: Page) {
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog');
  await d.getByRole('radio', { name: 'Događaj' }).tap();
  await d.getByRole('button', { name: 'Teretana' }).tap();
  await d.getByLabel('Sat').fill('07:00');
  await d.getByRole('radiogroup', { name: 'Ponavljanje' }).getByRole('radio', { name: 'Tjedno' }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(d).toBeHidden();
}

test('nakon vremena termina Planovi pitaju „Odrađeno?“, a Ishod se može promijeniti', async ({ page }) => {
  await otvori(page, 'Planovi');
  await dodajTeretanu(page);

  const danas = page.getByRole('list', { name: 'Danas' });
  await expect(danas).toContainText('Odrađeno?');
  const odradeno = danas.getByRole('button', { name: 'Odrađeno Teretana' });
  const propusteno = danas.getByRole('button', { name: 'Propušteno Teretana' });
  await odradeno.tap();
  await expect(odradeno).toHaveAttribute('aria-pressed', 'true');
  await expect(danas).not.toContainText('Odrađeno?');

  await propusteno.tap(); // predomislio se
  await expect(propusteno).toHaveAttribute('aria-pressed', 'true');
  await expect(odradeno).toHaveAttribute('aria-pressed', 'false');

  // Konstantnost u Pregledu: 0 od 4 u prosincu, pa naknadna promjena Ishoda iz reda oznaka
  await naGlavniEkran(page);
  await page.getByRole('button', { name: 'pregled', exact: true }).tap();
  const teretana = page.getByRole('list', { name: 'Konstantnost' }).getByRole('listitem', { name: 'Teretana' });
  await expect(teretana).toContainText('0/4');
  await expect(teretana).toContainText('niz 0');
  await expect(teretana.getByRole('img', { name: '15. 12. dolazi' })).toBeVisible();

  await teretana.getByRole('button', { name: '8. 12. propušteno' }).tap();
  const prozor = page.getByRole('dialog', { name: 'Teretana 8. 12.' });
  await prozor.getByRole('radio', { name: /odrađeno/ }).tap();
  await expect(prozor).toBeHidden();
  await expect(teretana).toContainText('1/4');
  await expect(teretana).toContainText('niz 1');
});

test('neoznačen termin nije propušten', async ({ page }) => {
  await otvori(page, 'Planovi');
  await dodajTeretanu(page);
  await naGlavniEkran(page);
  await page.getByRole('button', { name: 'pregled', exact: true }).tap();
  const teretana = page.getByRole('list', { name: 'Konstantnost' }).getByRole('listitem', { name: 'Teretana' });
  await expect(teretana.getByRole('button', { name: '8. 12. neoznačeno' })).toBeVisible();
  await expect(teretana).toContainText('0/4');
});

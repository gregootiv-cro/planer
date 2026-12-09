import { expect, test } from '@playwright/test';
import { naGlavniEkran, otvori, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00')); // utorak; plaća 15., pa Plaćni mjesec od 15. 11.
  await page.goto('./');
  await zapocni(page);
});

test('Pregled → Godina: 12 mjeseci, ukupno, Kategorije i Konstantnost po mjesecima', async ({ page }) => {
  await otvori(page, 'Financije');
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  const t = page.getByRole('dialog', { name: 'Novi Trošak' });
  for (const z of '25') await t.getByRole('button', { name: z, exact: true }).tap();
  await t.getByRole('radio', { name: 'Hrana' }).tap();
  await t.getByRole('button', { name: 'Spremi' }).tap();
  await expect(t).toBeHidden();
  await naGlavniEkran(page);

  await otvori(page, 'Planovi');
  await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
  const d = page.getByRole('dialog');
  await d.getByRole('radio', { name: 'Događaj' }).tap();
  await d.getByRole('button', { name: 'Teretana' }).tap();
  await d.getByLabel('Sat').fill('07:00');
  await d.getByRole('radiogroup', { name: 'Ponavljanje' }).getByRole('radio', { name: 'Tjedno' }).tap();
  await d.getByRole('switch', { name: 'Prati Konstantnost' }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(d).toBeHidden();
  await page.getByRole('list', { name: 'Danas' }).getByRole('button', { name: 'Odrađeno Teretana' }).tap();
  await naGlavniEkran(page);

  await page.getByRole('button', { name: 'pregled', exact: true }).tap();
  const pregled = page.getByRole('region', { name: 'Pregled' });
  await pregled.getByRole('radiogroup', { name: 'Razdoblje' }).getByRole('radio', { name: 'Godina' }).tap();

  const mjeseci = pregled.getByRole('list', { name: 'Po Plaćnim mjesecima' }).getByRole('listitem');
  await expect(mjeseci).toHaveCount(12);
  await expect(mjeseci.nth(10)).toHaveAccessibleName('studeni potrošeno 25 €, Štednja 0 €');
  await expect(mjeseci.nth(11)).toHaveAccessibleName(/^prosinac bez Plaćnog mjeseca$/);
  await expect(pregled.getByLabel('Ukupno')).toHaveText('Ukupno: potrošeno 25 € · Štednja 0 €');
  await expect(pregled.getByRole('list', { name: 'Potrošnja po Kategorijama' })).toHaveText('Hrana25 €');

  const teretana = pregled
    .getByRole('list', { name: 'Konstantnost po mjesecima' })
    .getByRole('listitem', { name: 'Teretana' });
  await expect(teretana.getByRole('listitem')).toHaveCount(12);
  await expect(teretana.getByRole('listitem').nth(11)).toHaveAccessibleName('prosinac 1/4');
  await expect(teretana.getByRole('listitem').nth(10)).toHaveAccessibleName('studeni ništa');
});

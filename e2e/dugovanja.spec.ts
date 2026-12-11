import { expect, test } from '@playwright/test';
import { otvori, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-11T10:00:00'));
  await page.goto('./');
  await zapocni(page); // Tekući 800 €
  await otvori(page, 'Financije');
});

test('Dugovanja: moja i meni, uređivanje, vraćeno s Poništi; Stanja se ne mijenjaju', async ({ page }) => {
  const prozorcic = page.getByRole('button', { name: /^Dugovanja/ });
  await expect(prozorcic).toContainText('0 €ja dugujem0 €duguju meni');
  await prozorcic.tap();
  const popis = page.getByRole('dialog', { name: 'Dugovanja' });
  await expect(popis.getByRole('radio', { name: 'Moja dugovanja' })).toHaveAttribute('aria-checked', 'true');
  await expect(popis).toContainText('Nikome ništa ne duguješ.');

  await popis.getByRole('button', { name: 'Dodaj moje dugovanje' }).tap();
  const novo = page.getByRole('dialog', { name: 'Novo Dugovanje' });
  await novo.getByLabel('Komu dugujem').fill('Marko');
  await novo.getByLabel('Iznos').fill('50');
  await novo.getByLabel('Opis').fill('Koncert');
  await novo.getByRole('button', { name: 'Spremi' }).tap();
  await expect(popis.getByRole('list', { name: 'Moja dugovanja' })).toHaveText('MarkoKoncert50 €');

  await popis.getByRole('radio', { name: 'Dugovanja meni' }).tap();
  await popis.getByRole('button', { name: 'Dodaj dugovanje meni' }).tap();
  await novo.getByLabel('Tko mi duguje').fill('Ana');
  await novo.getByLabel('Iznos').fill('20');
  await novo.getByRole('button', { name: 'Spremi' }).tap();
  await expect(popis.getByRole('list', { name: 'Dugovanja meni' })).toHaveText('Ana20 €');

  await popis.getByRole('button', { name: /Ana/ }).tap();
  const uredi = page.getByRole('dialog', { name: 'Uredi Dugovanje' });
  await uredi.getByLabel('Iznos').fill('25');
  await uredi.getByRole('button', { name: 'Spremi' }).tap();
  await expect(popis.getByRole('list', { name: 'Dugovanja meni' })).toHaveText('Ana25 €');

  await popis.getByRole('button', { name: /Ana/ }).tap();
  await uredi.getByRole('button', { name: 'Vraćeno, makni s popisa' }).tap();
  await uredi.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(popis).toContainText('Nitko ti ništa ne duguje.');
  await page.getByRole('status').getByRole('button', { name: 'Poništi' }).tap();
  await expect(popis.getByRole('list', { name: 'Dugovanja meni' })).toHaveText('Ana25 €');

  await popis.press('Escape');
  await expect(prozorcic).toContainText('50 €ja dugujem25 €duguju meni');
  await expect(page.getByRole('list', { name: 'Stanja Novčanika' }).getByRole('listitem').first()).toHaveText(
    'Tekući800 €',
  );
});

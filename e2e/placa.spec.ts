import { expect, test, type Page } from '@playwright/test';
import { otvori, zapocni } from './pomoc';

const slobodno = (page: Page) => page.getByRole('region', { name: 'Slobodno do plaće' });
const placa = (page: Page) => page.getByRole('region', { name: 'Očekivana plaća' });

/** Prvo pokretanje 8. 12. (plaća 15.), pa skok na zadani dan. */
async function naDan(page: Page, dan: string) {
  await page.clock.setFixedTime(new Date(`${dan}T09:00:00`));
  await page.reload();
  await otvori(page, 'Financije');
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.goto('./');
  await zapocni(page); // Tekući 800 + Gotovina 50, plaća 1350 € 15. u mjesecu
});

test('potvrda plaće: iznos se ispravlja, upisuju se Pretplate, Štednja se prebacuje; Poništi sve vraća', async ({
  page,
}) => {
  await otvori(page, 'Financije');
  await expect(placa(page)).toHaveCount(0); // prije svog dana je nema
  await page.getByRole('button', { name: /^Pretplate/ }).tap();
  await page.getByRole('button', { name: 'Dodaj Pretplatu' }).tap();
  const d = page.getByRole('dialog', { name: 'Nova Pretplata' });
  await d.getByLabel('Naziv').fill('Mobitel');
  await d.getByLabel('Iznos').fill('15,99');
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(page.getByRole('list', { name: 'Pretplate' })).toContainText('Mobitel'); // spremljeno

  await naDan(page, '2026-12-15');
  await expect(placa(page)).toContainText('Plaća 1.350 €stiže danas');
  await placa(page).getByRole('button', { name: 'Potvrdi' }).tap();

  const potvrda = page.getByRole('dialog', { name: 'Potvrdi plaću' });
  await expect(potvrda).toContainText('Upisat će se i Pretplate: Mobitel 15,99 €.');
  await potvrda.getByLabel('Iznos').fill('1400');
  await potvrda.getByRole('button', { name: 'Potvrdi 1.400 €' }).tap();

  const stednja = page.getByRole('dialog', { name: 'Štednja' });
  await stednja.getByLabel('Iznos').fill('200');
  await stednja.getByRole('button', { name: 'Prebaci 200 €' }).tap();
  await expect(stednja).toBeHidden();

  await expect(placa(page)).toHaveCount(0);
  // 850 + 1400 − 15,99 − 200
  await expect(slobodno(page)).toContainText('2.034,01 €');
  await expect(slobodno(page)).toContainText('plaća za 31 dan (15. 1.)');
  const crta = page.getByRole('list', { name: 'Današnje Stavke' });
  await expect(crta).toContainText('Plaća');
  await expect(crta).toContainText('Mobitel');
  await expect(crta).toContainText('Tekući → Štedni');

  await page.getByRole('button', { name: 'Poništi' }).tap();
  await expect(slobodno(page)).toContainText('850 €');
  await expect(placa(page)).toBeVisible();
});

test('Štednja se može preskočiti', async ({ page }) => {
  await naDan(page, '2026-12-15');
  await placa(page).getByRole('button', { name: 'Potvrdi' }).tap();
  await page.getByRole('button', { name: /^Potvrdi 1.350/ }).tap();
  const stednja = page.getByRole('dialog', { name: 'Štednja' });
  await expect(stednja.getByLabel('Iznos')).toHaveValue('');
  await stednja.getByRole('button', { name: 'Preskoči' }).tap();
  await expect(page.getByRole('list', { name: 'Današnje Stavke' })).not.toContainText('Štedni');
  await expect(slobodno(page)).toContainText('2.200 €');
});

test('nepotvrđena plaća nakon datuma je „kasni“ i ništa se ne upisuje samo', async ({ page }) => {
  await naDan(page, '2026-12-17');
  await expect(placa(page)).toContainText('kasni · 15. 12.');
  await expect(slobodno(page)).toContainText('plaća kasni (15. 12.)');
  await expect(slobodno(page)).toContainText('850 €');
  await expect(page.getByText('Danas još ništa nije upisano.')).toBeVisible();
});

test('u Postavkama se mijenjaju iznos i dan plaće; Poništi vraća', async ({ page }) => {
  await page.getByRole('button', { name: 'Postavke' }).tap();
  const plac = page.getByRole('dialog', { name: 'Postavke' }).getByRole('region', { name: 'Plaća' });
  await expect(plac.getByLabel('Iznos')).toHaveValue('1350');
  await expect(plac.getByLabel('Dan u mjesecu kad stiže')).toHaveValue('15');
  await expect(plac.getByRole('button', { name: 'Spremi plaću' })).toBeDisabled();

  await plac.getByLabel('Iznos').fill('1400');
  await plac.getByLabel('Dan u mjesecu kad stiže').fill('10');
  await plac.getByRole('button', { name: 'Spremi plaću' }).tap();
  await expect(page.getByText('Plaća: 1.400 €, 10. u mjesecu')).toBeVisible();

  // plaća sada stiže 10. u mjesecu
  await page.clock.setFixedTime(new Date('2026-12-10T09:00:00'));
  await page.reload();
  await otvori(page, 'Financije');
  await expect(placa(page)).toContainText('Plaća 1.400 €stiže danas');

  await page.clock.setFixedTime(new Date('2026-12-08T09:00:00'));
  await page.reload();
  await page.getByRole('button', { name: 'Postavke' }).tap();
  await plac.getByLabel('Dan u mjesecu kad stiže').fill('0');
  await plac.getByRole('button', { name: 'Spremi plaću' }).tap();
  await expect(plac.getByRole('alert')).toHaveText('Dan plaće mora biti od 1 do 31.');
});

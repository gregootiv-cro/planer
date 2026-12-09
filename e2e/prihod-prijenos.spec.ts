import { expect, test, type Locator, type Page } from '@playwright/test';
import { otvori, zapocni } from './pomoc';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  await page.goto('./');
  await zapocni(page, { tekuci: '800', gotovina: '50', stedni: '2000' }); // Slobodno 850 €
  await otvori(page, 'Financije');
});

async function upisi(dijalog: Locator, tipke: string) {
  for (const t of tipke) await dijalog.getByRole('button', { name: t === ',' ? 'Zarez' : t, exact: true }).tap();
}

const slobodno = (page: Page) => page.getByRole('region', { name: 'Slobodno do plaće' });
const stavke = (page: Page) => page.getByRole('list', { name: 'Današnje Stavke' }).getByRole('listitem');

test('Prihod od 100 € u Gotovinu: bez izbora Kategorije, s Opisom; Slobodno raste', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await page.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: 'Prihod' }).tap();
  const prihod = page.getByRole('dialog', { name: 'Novi Prihod' });

  await expect(prihod.getByRole('radiogroup', { name: 'Kategorija' })).toHaveCount(0);
  await upisi(prihod, '100');
  await prihod.getByRole('textbox', { name: 'Opis' }).fill('Prodani bicikl');
  await prihod.getByRole('radio', { name: 'Gotovina' }).tap();
  await prihod.getByRole('button', { name: 'Spremi' }).tap();

  await expect(prihod).toBeHidden();
  await expect(stavke(page)).toHaveText(['10:00PrihodProdani bicikl+100 €']);
  await expect(page.getByRole('status')).toContainText('Spremljeno: Prihod 100 €');
  await expect(slobodno(page)).toContainText('950 €');
  await expect(page.getByText('potrošeno 0 €')).toBeVisible();
});

test('Prijenos 200 € s Tekućeg u Štedni je Štednja i smanjuje Slobodno', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await page.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: 'Prijenos' }).tap();
  const prijenos = page.getByRole('dialog', { name: 'Novi Prijenos' });

  await expect(prijenos.getByRole('radiogroup', { name: 'Iz' }).getByRole('radio', { name: 'Tekući' })).toBeChecked();
  await expect(prijenos.getByRole('radiogroup', { name: 'U' }).getByRole('radio', { name: 'Štedni' })).toBeChecked();
  await expect(prijenos.getByText('Ovo je Štednja.')).toBeVisible();
  await upisi(prijenos, '200');
  await prijenos.getByRole('button', { name: 'Spremi' }).tap();

  await expect(stavke(page)).toHaveText(['10:00Tekući → ŠtedniŠtednja200 €']);
  await expect(slobodno(page)).toContainText('650 €');
  await expect(page.getByText('potrošeno 0 €')).toBeVisible();
});

test('Prijenos ne može u isti Novčanik; podizanje gotovine ne mijenja Slobodno', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await page.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: 'Prijenos' }).tap();
  const prijenos = page.getByRole('dialog', { name: 'Novi Prijenos' });
  await upisi(prijenos, '50');

  await prijenos.getByRole('radiogroup', { name: 'U' }).getByRole('radio', { name: 'Tekući' }).tap();
  await expect(prijenos.getByRole('button', { name: 'Spremi' })).toBeDisabled();

  await prijenos.getByRole('radiogroup', { name: 'U' }).getByRole('radio', { name: 'Gotovina' }).tap();
  await expect(prijenos.getByText('Ovo je Štednja.')).toHaveCount(0);
  await prijenos.getByRole('button', { name: 'Spremi' }).tap();

  await expect(stavke(page)).toHaveText(['10:00Tekući → Gotovina50 €']);
  await expect(slobodno(page)).toContainText('850 €');
});

test('dodir na Prijenos otvara uređivanje bez izbora vrste; može se obrisati i vratiti', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await page.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: 'Prijenos' }).tap();
  const novi = page.getByRole('dialog', { name: 'Novi Prijenos' });
  await upisi(novi, '200');
  await novi.getByRole('button', { name: 'Spremi' }).tap();

  await page
    .getByRole('list', { name: 'Današnje Stavke' })
    .getByRole('button', { name: /Štedni/ })
    .tap();
  const uredi = page.getByRole('dialog', { name: 'Uredi Prijenos' });
  await expect(uredi.getByRole('radiogroup', { name: 'Vrsta' })).toHaveCount(0);
  await expect(uredi.getByLabel('Iznos')).toHaveText('200 €');
  await upisi(uredi, '150');
  await uredi.getByRole('button', { name: 'Spremi' }).tap();
  await expect(slobodno(page)).toContainText('700 €');

  await page
    .getByRole('list', { name: 'Današnje Stavke' })
    .getByRole('button', { name: /Štedni/ })
    .tap();
  await uredi.getByRole('button', { name: 'Obriši Prijenos' }).tap();
  await uredi.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(slobodno(page)).toContainText('850 €');
  await page.getByRole('status').getByRole('button', { name: 'Poništi' }).tap();
  await expect(slobodno(page)).toContainText('700 €');
});

test('Trošak, Prihod i Prijenos zajedno na vremenskoj crti', async ({ page }) => {
  const dodaj = async (vrsta: 'Trošak' | 'Prihod' | 'Prijenos', iznos: string, kategorija?: string) => {
    await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
    await page.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: vrsta }).tap();
    const d = page.getByRole('dialog', { name: `Novi ${vrsta}` });
    await upisi(d, iznos);
    if (kategorija) await d.getByRole('radio', { name: kategorija }).tap();
    await d.getByRole('button', { name: 'Spremi' }).tap();
    await expect(d).toBeHidden();
  };
  await dodaj('Trošak', '12', 'Hrana');
  await dodaj('Prihod', '1350');
  await dodaj('Prijenos', '100');

  await expect(stavke(page)).toHaveText(['10:00Hrana−12 €', '10:00Prihod+1.350 €', '10:00Tekući → ŠtedniŠtednja100 €']);
  await expect(page.getByText('potrošeno 12 €')).toBeVisible();
  await expect(slobodno(page)).toContainText('2.088 €');
});

test('uređivanje Prihoda: novi iznos i Novčanik mijenjaju Stanja; brisanje i Poništi', async ({ page }) => {
  const stanja = page.getByRole('list', { name: 'Stanja Novčanika' }).getByRole('listitem');
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await page.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: 'Prihod' }).tap();
  const novi = page.getByRole('dialog', { name: 'Novi Prihod' });
  await upisi(novi, '100');
  await novi.getByRole('radio', { name: 'Gotovina' }).tap();
  await novi.getByRole('button', { name: 'Spremi' }).tap();
  await expect(stanja).toHaveText(['Tekući800 €', 'Gotovina150 €', 'Štedni2.000 €']);

  await stavke(page).getByRole('button').tap();
  const uredi = page.getByRole('dialog', { name: 'Uredi Prihod' });
  await upisi(uredi, '40');
  await uredi.getByRole('radio', { name: 'Tekući' }).tap();
  await uredi.getByRole('button', { name: 'Spremi' }).tap();
  await expect(stanja).toHaveText(['Tekući840 €', 'Gotovina50 €', 'Štedni2.000 €']);

  await stavke(page).getByRole('button').tap();
  await uredi.getByRole('button', { name: 'Obriši Prihod' }).tap();
  await uredi.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(stanja).toHaveText(['Tekući800 €', 'Gotovina50 €', 'Štedni2.000 €']);
  await page.getByRole('status').getByRole('button', { name: 'Poništi' }).tap();
  await expect(stanja).toHaveText(['Tekući840 €', 'Gotovina50 €', 'Štedni2.000 €']);
  await expect(stavke(page)).toHaveText(['10:00Prihod+40 €']);
});

test('strelicom se ide na raniji dan i tamo se Stavka može urediti', async ({ page }) => {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await page.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: 'Prihod' }).tap();
  const novi = page.getByRole('dialog', { name: 'Novi Prihod' });
  await upisi(novi, '100');
  await novi.getByRole('button', { name: 'Spremi' }).tap();
  await expect(novi).toBeHidden();

  // Sutradan: jučerašnji Prihod se nalazi strelicom i uređuje.
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.reload();
  await otvori(page, 'Financije');
  await expect(page.getByRole('button', { name: 'Sljedeći dan' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Prethodni dan' }).tap();
  const jucer = page.getByRole('list', { name: 'Stavke: Jučer' });
  await expect(jucer.getByRole('listitem')).toHaveText(['10:00Prihod+100 €']);
  await jucer.getByRole('button').tap();
  const uredi = page.getByRole('dialog', { name: 'Uredi Prihod' });
  await upisi(uredi, '60');
  await uredi.getByRole('button', { name: 'Spremi' }).tap();
  await expect(jucer.getByRole('listitem')).toHaveText(['10:00Prihod+60 €']);

  // Prije prvog pokretanja se ne ide; strelica natrag vraća na Danas.
  await expect(page.getByRole('button', { name: 'Prethodni dan' })).toBeDisabled();
  await page.getByRole('button', { name: 'Sljedeći dan' }).tap();
  await expect(page.getByText('Danas još ništa nije upisano.')).toBeVisible();
});

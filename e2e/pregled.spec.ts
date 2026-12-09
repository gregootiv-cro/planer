import { expect, test, type Page } from '@playwright/test';
import { kartica, naGlavniEkran, otvori, povuci, zapocni } from './pomoc';

const traka = (page: Page) => page.getByRole('button', { name: 'pregled', exact: true });
const pregled = (page: Page) => page.getByRole('region', { name: 'Pregled' });
const financije = (page: Page) => pregled(page).getByRole('list', { name: 'Financije' });
const razdoblje = (page: Page, ime: string) =>
  pregled(page).getByRole('radiogroup', { name: 'Razdoblje' }).getByRole('radio', { name: ime });

async function dodaj(page: Page, vrsta: 'Trošak' | 'Prihod' | 'Prijenos', iznos: string, kategorija?: string) {
  await page.getByRole('button', { name: 'Dodaj u Financije' }).tap();
  await page.getByRole('radiogroup', { name: 'Vrsta' }).getByRole('radio', { name: vrsta }).tap();
  const d = page.getByRole('dialog', { name: `Novi ${vrsta}` });
  for (const t of iznos) await d.getByRole('button', { name: t, exact: true }).tap();
  if (kategorija) await d.getByRole('radio', { name: kategorija }).tap();
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(d).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.goto('./');
  await zapocni(page); // Slobodno 850 €, plaća 15.
});

test('zatvorena traka pokazuje samo „pregled“; povlačenje gore otvara, dolje zatvara', async ({ page }) => {
  await expect(traka(page)).toBeVisible();
  await expect(pregled(page)).toHaveCount(0);

  await povuci(page, traka(page), -300);
  await expect(pregled(page)).toBeVisible();
  await expect(pregled(page).getByRole('heading', { level: 1, name: 'Pregled' })).toBeVisible();
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#231f20');

  await povuci(page, pregled(page).getByRole('heading', { level: 1, name: 'Pregled' }), 300);
  await expect(pregled(page)).toHaveCount(0);
  await expect(traka(page)).toBeVisible();
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f5f1ed');
});

test('Pregled prati prst: povlačenjem gore izlazi cijeli, a iza njega ostaje pozadina Glavnog ekrana', async ({
  page,
}) => {
  const naslov = pregled(page).getByRole('heading', { level: 1, name: 'Pregled' });
  const pozadina = 'rgb(245, 241, 237)';

  await povuci(page, traka(page), -250, { pusti: false });
  await expect(naslov).toBeInViewport(); // sadržaj izlazi zajedno s trakom, prije puštanja
  await expect(page.locator('html')).toHaveCSS('background-color', pozadina);
  await page.mouse.up();
  await expect(pregled(page)).toBeVisible();

  await povuci(page, naslov, 250, { pusti: false });
  await expect(page.locator('html')).toHaveCSS('background-color', pozadina);
  await page.mouse.up();
  await expect(pregled(page)).toHaveCount(0);
});

test('dodir na traku otvara Pregled, „otiv“ vraća na Glavni ekran', async ({ page }) => {
  await traka(page).tap();
  await expect(pregled(page)).toBeVisible();
  await pregled(page).getByRole('button', { name: 'otiv' }).tap();
  await expect(pregled(page)).toHaveCount(0);
  await expect(kartica(page, 'Financije')).toBeVisible();
});

test('Danas / Tjedan / Mjesec / Godina mijenja brojke Financija; Prijenos nije ni potrošeno ni prihod', async ({
  page,
}) => {
  // 20. 11. je u ovom Plaćnom mjesecu (od 15. 11.), ali ne u ovom tjednu.
  await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
  await page.reload();
  await otvori(page, 'Financije');
  await dodaj(page, 'Trošak', '30', 'Hrana');

  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.reload();
  await otvori(page, 'Financije');
  await dodaj(page, 'Trošak', '12', 'Hrana');
  await dodaj(page, 'Prihod', '100');
  await dodaj(page, 'Prijenos', '200'); // Tekući → Štedni: Štednja
  await page.getByRole('button', { name: 'otiv' }).tap();

  await traka(page).tap();
  await expect(razdoblje(page, 'Danas')).toBeChecked();
  await expect(financije(page).getByRole('listitem')).toHaveText([
    '708 €Slobodno do plaće',
    '12 €potrošeno',
    '100 €prihodi',
    '200 €Štednja',
  ]);

  await razdoblje(page, 'Tjedan').tap();
  await expect(financije(page)).toContainText('12 €potrošeno');
  await razdoblje(page, 'Mjesec').tap();
  await expect(financije(page)).toContainText('42 €potrošeno');
  await razdoblje(page, 'Godina').tap();
  await expect(financije(page)).toContainText('42 €potrošeno');
  await expect(financije(page)).toContainText('200 €Štednja');
  await expect(pregled(page).getByRole('list', { name: 'Planovi' }).getByRole('listitem')).toHaveText([
    '0Obaveze gotove',
    '0kasni',
  ]);
});

test('Pregled se ne vidi kad su otvorene Financije ili Planovi', async ({ page }) => {
  await otvori(page, 'Financije');
  await expect(traka(page)).toHaveCount(0);
  await naGlavniEkran(page);
  await otvori(page, 'Planovi');
  await expect(traka(page)).toHaveCount(0);
});

test('Tjedan: potrošnja po danima od ponedjeljka i Planovi po danima, bez roka na vrhu', async ({ page }) => {
  await otvori(page, 'Financije');
  await dodaj(page, 'Trošak', '12', 'Hrana');
  await dodaj(page, 'Prihod', '100'); // ne ulazi u potrošnju
  await naGlavniEkran(page);

  await otvori(page, 'Planovi');
  for (const [naziv, rok] of [
    ['Nazvati baku', 'Bez roka'],
    ['Platiti vrtić', 'Danas'],
  ] as const) {
    await page.getByRole('button', { name: 'Dodaj u Planove' }).tap();
    const d = page.getByRole('dialog', { name: 'Nova Obaveza' });
    await d.getByRole('textbox', { name: 'Naziv' }).fill(naziv);
    await d.getByRole('radiogroup', { name: 'Rok' }).getByRole('radio', { name: rok }).tap();
    await d.getByRole('button', { name: 'Spremi' }).tap();
    await expect(d).toBeHidden();
  }
  await naGlavniEkran(page);

  await traka(page).tap();
  const poDanima = pregled(page).getByRole('list', { name: 'Potrošnja po danima' });
  await expect(poDanima).toHaveCount(0); // samo u Tjednu
  await razdoblje(page, 'Tjedan').tap();
  await expect(poDanima.getByRole('listitem')).toHaveText([
    'pon0 €',
    'uto12 €',
    'sri0 €',
    'čet0 €',
    'pet0 €',
    'sub0 €',
    'ned0 €',
  ]);
  const raspored = pregled(page).locator('.raspored-tjedna');
  await expect(raspored.getByRole('heading')).toHaveText(['Bez roka', 'utorak 8. 12.']);
  await expect(raspored.getByRole('list', { name: 'Bez roka' })).toHaveText('○Nazvati baku');
  await expect(raspored.getByRole('list', { name: 'utorak 8. 12.' })).toHaveText('○Platiti vrtić');
});

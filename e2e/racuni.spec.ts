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

async function dodajRacun(page: Page, naziv: string, iznos: string, rok: string) {
  const popis = page.getByRole('dialog', { name: 'Računi' });
  if (!(await popis.isVisible())) await prozorcic(page, 'Računi').tap();
  await popis.getByRole('button', { name: 'Dodaj Račun' }).tap();
  const d = page.getByRole('dialog', { name: 'Novi Račun' });
  await d.getByLabel('Naziv').fill(naziv);
  await d.getByLabel('Iznos').fill(iznos);
  await d.getByLabel('Rok').fill(rok);
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(page.getByRole('dialog', { name: 'Računi' })).toBeVisible();
}

test('plati Račun za struju: iznos se može ispraviti, postaje Trošak, a plaćanje se može poništiti', async ({
  page,
}) => {
  await dodajRacun(page, 'Struja', '45', '2026-12-12');
  const racuni = page.getByRole('dialog', { name: 'Računi' });
  await expect(racuni.getByRole('list', { name: 'Za platiti' })).toContainText('Strujado 12. 12.45 €');

  await racuni.getByRole('button', { name: 'Plati Struja' }).tap();
  const placanje = page.getByRole('dialog', { name: 'Plati: Struja' });
  await expect(placanje.getByLabel('Iznos')).toHaveValue('45');
  await placanje.getByLabel('Iznos').fill('47,30');
  await placanje.getByRole('button', { name: 'Plati 47,30 €' }).tap();

  await expect(racuni.getByRole('list', { name: 'Plaćeno' })).toContainText('Strujaplaćeno 8. 12.47,30 €');
  await expect(racuni.getByRole('list', { name: 'Za platiti' })).toHaveCount(0);

  // plaćeni Račun se i dalje može otvoriti
  await racuni
    .getByRole('list', { name: 'Plaćeno' })
    .getByRole('button', { name: /^Struja/ })
    .tap();
  await expect(page.getByRole('dialog', { name: 'Uredi Račun' })).toBeVisible();
  await povuciDolje(page);

  await racuni.getByRole('button', { name: 'Poništi plaćanje Struja' }).tap();
  await expect(racuni.getByRole('list', { name: 'Za platiti' })).toContainText('Struja');
  await expect(racuni.getByRole('list', { name: 'Plaćeno' })).toHaveCount(0);
});

test('Računi do plaće smanjuju Slobodno; plaćeni postaje Trošak na crti', async ({ page }) => {
  await expect(slobodno(page)).toContainText('850 €');
  await dodajRacun(page, 'Struja', '45', '2026-12-12');
  await dodajRacun(page, 'Osiguranje', '300', '2027-01-10'); // poslije plaće
  await povuciDolje(page);

  await expect(slobodno(page)).toContainText('805 €');
  await expect(prozorcic(page, 'Računi')).toContainText('45 €1 Račun do plaće');

  await prozorcic(page, 'Računi').tap();
  await page.getByRole('button', { name: 'Plati Struja' }).tap();
  await page.getByRole('button', { name: /^Plati 45/ }).tap();
  await povuciDolje(page);

  await expect(slobodno(page)).toContainText('805 €'); // ne oduzima se dvaput
  await expect(page.getByRole('list', { name: 'Današnje Stavke' })).toContainText('Računi');
  await expect(page.getByRole('list', { name: 'Današnje Stavke' })).toContainText('Struja');
  await expect(prozorcic(page, 'Računi')).toContainText('ništa do plaće');
});

test('Račun se može urediti i obrisati (uz Poništi)', async ({ page }) => {
  await dodajRacun(page, 'Voda', '20', '2026-12-14');
  await page.getByRole('button', { name: /^Voda/ }).tap();
  const d = page.getByRole('dialog', { name: 'Uredi Račun' });
  await expect(d.getByLabel('Iznos')).toHaveValue('20');
  await d.getByLabel('Iznos').fill('22');
  await d.getByRole('button', { name: 'Spremi' }).tap();
  await expect(page.getByRole('list', { name: 'Za platiti' })).toContainText('22 €');

  await page.getByRole('button', { name: /^Voda/ }).tap();
  await page.getByRole('button', { name: 'Obriši Račun' }).tap();
  await page.getByRole('button', { name: 'Da, obriši' }).tap();
  await expect(page.getByText('Još nema Računa.')).toBeVisible();
  await page.getByRole('button', { name: 'Poništi' }).tap();
  await expect(page.getByRole('list', { name: 'Za platiti' })).toContainText('Voda');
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

test('Stanje svakog Novčanika vidi se ispod Slobodnog i prati plaćanja', async ({ page }) => {
  const stanja = page.getByRole('list', { name: 'Stanja Novčanika' });
  await expect(stanja.getByRole('listitem')).toHaveText(['Tekući800 €', 'Gotovina50 €', 'Štedni2.000 €']);
  await dodajRacun(page, 'Struja', '45', '2026-12-12');
  await page.getByRole('button', { name: 'Plati Struja' }).tap();
  await page.getByRole('button', { name: /^Plati 45/ }).tap();
  await povuciDolje(page);
  await expect(stanja.getByRole('listitem').first()).toHaveText('Tekući755 €');
});

test('Ranije plaćeni: Računi plaćeni prije ove plaće, po mjesecima, na dodir', async ({ page }) => {
  await dodajRacun(page, 'Voda', '20', '2026-12-10');
  await page.getByRole('dialog', { name: 'Računi' }).getByRole('button', { name: 'Plati Voda' }).tap();
  await page
    .getByRole('dialog', { name: 'Plati: Voda' })
    .getByRole('button', { name: /^Plati/ })
    .tap();
  await povuciDolje(page);

  // stiže plaća 15. 12.: Voda je sada plaćena prije ove plaće
  await page.clock.setFixedTime(new Date('2026-12-16T10:00:00'));
  await page.reload();
  await otvori(page, 'Financije');
  await page.getByRole('region', { name: 'Očekivana plaća' }).getByRole('button', { name: 'Potvrdi' }).tap();
  await page.getByRole('button', { name: /^Potvrdi 1.350/ }).tap();
  await page.getByRole('button', { name: 'Preskoči' }).tap(); // bez Štednje
  await prozorcic(page, 'Računi').tap();
  const racuni = page.getByRole('dialog', { name: 'Računi' });
  const ranije = racuni.getByRole('region', { name: 'Ranije plaćeni' });
  await expect(racuni.getByRole('list', { name: 'Plaćeno' })).toHaveCount(0);
  await expect(ranije.getByRole('list')).toHaveCount(0);

  await ranije.getByRole('button', { name: 'Ranije plaćeni' }).tap();
  await expect(ranije.getByRole('list', { name: 'Plaćeno: prosinac 2026' })).toContainText('Vodaplaćeno 8. 12.20 €');
  await expect(ranije.getByRole('button', { name: /Poništi/ })).toHaveCount(0);
});

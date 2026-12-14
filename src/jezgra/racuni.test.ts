import { describe, expect, it } from 'vitest';
import {
  dodajPretplatu,
  dodajStavku,
  dodajVrstuRacuna,
  noviPodaci,
  obrisiPretplatu,
  obrisiStavku,
  pretplate,
  racuni,
  slobodno,
  stanje,
  upisiRacun,
  urediPretplatu,
  urediRacun,
  urediStavku,
  vratiPretplatu,
  vratiStavku,
  vrsteRacuna,
  zapocni,
  type PrvoPokretanje,
} from './index';

const pocetak: PrvoPokretanje = {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
};
const podaci = zapocni(noviPodaci(), pocetak);
const danas = '2026-12-08'; // plaća 15. 12.

describe('Računi', () => {
  const kada = '2026-12-08T09:15';
  const struja = { vrsta: 'Struja', mjesec: '2026-11', iznos: 4_730 };

  it('početne vrste Računa; nova se dodaje na kraj, bez dvostrukih', () => {
    expect(vrsteRacuna(podaci)).toEqual(['Struja', 'Plin', 'Holding i pričuva', 'A1']);
    const p = dodajVrstuRacuna(podaci, '  Voda ');
    expect(vrsteRacuna(p)).toEqual(['Struja', 'Plin', 'Holding i pričuva', 'A1', 'Voda']);
    expect(() => dodajVrstuRacuna(p, 'voda')).toThrow('Voda već postoji.');
    expect(() => dodajVrstuRacuna(p, ' ')).toThrow('Upiši naziv Računa.');
  });

  it('upisani Račun je Trošak u Kategoriji Računi s Tekućeg; pamti vrstu i mjesec', () => {
    const p = upisiRacun(podaci, struja, kada);
    expect(p.stavke.at(-1)).toMatchObject({
      vrsta: 'Trošak',
      iznos: 4_730,
      kategorija: 'racuni',
      novcanik: 'Tekući',
      opis: 'Struja',
      kada,
      racun: { vrsta: 'Struja', mjesec: '2026-11' },
    });
    expect(stanje(p, 'Tekući')).toBe(80_000 - 4_730);
    expect(slobodno(p, danas).iznos).toBe(85_000 - 4_730);
  });

  it('pregled po mjesecima (za koji se Račun odnosi), najnoviji prvi; vrste redom kao u popisu', () => {
    let p = upisiRacun(podaci, struja, kada);
    p = upisiRacun(p, { vrsta: 'A1', mjesec: '2026-11', iznos: 2_500 }, kada);
    p = upisiRacun(p, { vrsta: 'Plin', mjesec: '2026-11', iznos: 3_000 }, kada);
    p = upisiRacun(p, { vrsta: 'Struja', mjesec: '2026-10', iznos: 5_100 }, '2026-11-02T08:00');
    p = upisiRacun(p, { vrsta: 'Struja', mjesec: '2026-12', iznos: 4_000 }, kada);
    const r = racuni(p, danas);
    expect(r.ovajMjesec).toBe(4_000);
    expect(r.poMjesecima.map((m) => [m.mjesec, m.ukupno, m.racuni.map((x) => [x.vrsta, x.iznos])])).toEqual([
      ['2026-12', 4_000, [['Struja', 4_000]]],
      [
        '2026-11',
        10_230,
        [
          ['Struja', 4_730],
          ['Plin', 3_000],
          ['A1', 2_500],
        ],
      ],
      ['2026-10', 5_100, [['Struja', 5_100]]],
    ]);
  });

  it('Trošak upisan na + u Kategoriju Računi ulazi u pregled po mjesecu kad je upisan', () => {
    let p = dodajStavku(podaci, {
      vrsta: 'Trošak',
      iznos: 2_000,
      kategorija: 'racuni',
      novcanik: 'Tekući',
      opis: 'Voda',
      kada: '2026-11-20T10:00',
    });
    p = dodajStavku(p, { vrsta: 'Trošak', iznos: 900, kategorija: 'racuni', novcanik: 'Gotovina', kada });
    expect(racuni(p, danas).poMjesecima.map((m) => [m.mjesec, m.racuni.map((x) => x.vrsta)])).toEqual([
      ['2026-12', ['Računi']],
      ['2026-11', ['Voda']],
    ]);
  });

  it('uređivanje mijenja vrstu, mjesec i iznos; brisanje i vraćanje kao svaki Trošak', () => {
    let p = upisiRacun(podaci, struja, kada);
    const id = p.stavke[0].id;
    p = urediRacun(p, id, { vrsta: 'Plin', mjesec: '2026-10', iznos: 3_300 });
    expect(p.stavke[0]).toMatchObject({
      iznos: 3_300,
      opis: 'Plin',
      kada,
      racun: { vrsta: 'Plin', mjesec: '2026-10' },
    });
    const obrisan = p.stavke[0];
    p = obrisiStavku(p, id);
    expect(racuni(p, danas).poMjesecima).toEqual([]);
    expect(vratiStavku(p, obrisan).stavke).toEqual([obrisan]);
  });

  it('uređivanje Troška na + ne gubi vrstu i mjesec Računa', () => {
    let p = upisiRacun(podaci, struja, kada);
    const id = p.stavke[0].id;
    p = urediStavku(p, id, { vrsta: 'Trošak', iznos: 4_800, kategorija: 'racuni', novcanik: 'Tekući', opis: 'Struja' });
    expect(p.stavke[0]).toMatchObject({ iznos: 4_800, racun: { vrsta: 'Struja', mjesec: '2026-11' } });
  });

  it('vrsta, mjesec i iznos su obavezni', () => {
    expect(() => upisiRacun(podaci, { ...struja, vrsta: ' ' }, kada)).toThrow('Odaberi vrstu Računa.');
    expect(() => upisiRacun(podaci, { ...struja, mjesec: '' }, kada)).toThrow('Odaberi mjesec.');
    expect(() => upisiRacun(podaci, { ...struja, iznos: 0 }, kada)).toThrow('Upiši iznos.');
  });
});

describe('Pretplate', () => {
  const mobitel = { naziv: 'Mobitel', iznos: 1_399, ponavljanje: 'Mjesečno', dan: 5 } as const;

  it('popis: prvo mjesečne po danu, pa godišnje; zbrojevi mjesečno i godišnje', () => {
    const p = [
      { naziv: 'Glazba', iznos: 1_099, ponavljanje: 'Mjesečno', dan: 20 } as const,
      { naziv: 'Oblak', iznos: 9_999, ponavljanje: 'Godišnje', dan: 3, mjesec: 4 } as const,
      mobitel,
    ].reduce(dodajPretplatu, podaci);

    const { popis, mjesecno, godisnje } = pretplate(p);
    expect(popis.map((x) => x.naziv)).toEqual(['Mobitel', 'Glazba', 'Oblak']);
    expect(mjesecno).toBe(1_399 + 1_099);
    expect(godisnje).toBe(9_999);
    expect(pretplate(p).prosjekMjesecno).toBe(1_399 + 1_099 + 833);
  });

  it('Pretplate ne diraju Stanje ni Slobodno (upisuje ih potvrda plaće)', () => {
    const p = dodajPretplatu(podaci, mobitel);
    expect(slobodno(p, danas).iznos).toBe(85_000);
    expect(p.stavke).toEqual([]);
  });

  it('uređivanje, brisanje i vraćanje', () => {
    let p = dodajPretplatu(podaci, mobitel);
    const id = p.pretplate![0].id;
    p = urediPretplatu(p, id, { naziv: 'Mobitel', iznos: 1_599, ponavljanje: 'Godišnje', dan: 1, mjesec: 9 });
    expect(p.pretplate).toEqual([{ id, naziv: 'Mobitel', iznos: 1_599, ponavljanje: 'Godišnje', dan: 1, mjesec: 9 }]);
    p = urediPretplatu(p, id, mobitel); // mjesečna nema mjesec
    expect(p.pretplate).toEqual([{ id, ...mobitel }]);
    const obrisana = p.pretplate![0];
    p = obrisiPretplatu(p, id);
    expect(pretplate(p).popis).toEqual([]);
    expect(vratiPretplatu(p, obrisana).pretplate).toEqual([obrisana]);
  });

  it('naziv, iznos, dan (i mjesec za godišnju) su obavezni', () => {
    expect(() => dodajPretplatu(podaci, { ...mobitel, naziv: '' })).toThrow('Upiši naziv Pretplate.');
    expect(() => dodajPretplatu(podaci, { ...mobitel, iznos: -1 })).toThrow('Upiši iznos.');
    expect(() => dodajPretplatu(podaci, { ...mobitel, dan: 32 })).toThrow('Dan mora biti od 1 do 31.');
    expect(() => dodajPretplatu(podaci, { ...mobitel, ponavljanje: 'Godišnje', mjesec: 13 })).toThrow(
      'Odaberi mjesec.',
    );
  });
});

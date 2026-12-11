import { describe, expect, it } from 'vitest';
import {
  dodajPretplatu,
  dodajRacun,
  noviPodaci,
  obrisiPretplatu,
  obrisiRacun,
  obrisiStavku,
  platiRacun,
  potvrdiPlacu,
  ponistiPlacanje,
  pretplate,
  racuni,
  slobodno,
  stanje,
  urediPretplatu,
  urediRacun,
  vratiPretplatu,
  vratiRacun,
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
  const struja = { naziv: 'Struja', iznos: 4_500, rok: '2026-12-12' };

  it('neplaćeni Računi s rokom do plaće oduzimaju se od Slobodnog', () => {
    const p = [
      struja,
      { naziv: 'Voda', iznos: 2_000, rok: '2026-12-15' }, // na dan plaće: ulazi
      { naziv: 'Osiguranje', iznos: 30_000, rok: '2027-01-10' }, // poslije plaće: ne ulazi
      { naziv: 'Vrtić', iznos: 10_000, rok: '2026-12-01' }, // kasni: ulazi
    ].reduce(dodajRacun, podaci);

    expect(slobodno(p, danas).iznos).toBe(85_000 - 4_500 - 2_000 - 10_000);
    const r = racuni(p, danas);
    expect(r.doPlace).toBe(16_500);
    expect(r.brojDoPlace).toBe(3);
    expect(r.zaPlatiti.map((x) => [x.naziv, x.kasni])).toEqual([
      ['Vrtić', true],
      ['Struja', false],
      ['Voda', false],
      ['Osiguranje', false],
    ]);
  });

  it('plaćanje: iznos se može ispraviti; Račun postaje Trošak u Kategoriji Računi s Tekućeg', () => {
    let p = dodajRacun(podaci, struja);
    const id = p.racuni![0].id;
    p = platiRacun(p, id, 4_730, '2026-12-08T09:15');

    const trosak = p.stavke.at(-1)!;
    expect(trosak).toMatchObject({
      vrsta: 'Trošak',
      iznos: 4_730,
      kategorija: 'racuni',
      novcanik: 'Tekući',
      opis: 'Struja',
      kada: '2026-12-08T09:15',
    });
    expect(stanje(p, 'Tekući')).toBe(80_000 - 4_730);
    expect(slobodno(p, danas).iznos).toBe(85_000 - 4_730); // Račun se ne oduzima dvaput
    const r = racuni(p, danas);
    expect(r.zaPlatiti).toEqual([]);
    expect(r.placeni).toMatchObject([{ naziv: 'Struja', placeno: { iznos: 4_730, kada: '2026-12-08T09:15' } }]);
  });

  it('poništavanje plaćanja vraća Račun u neplaćeno i Stanje natrag', () => {
    let p = dodajRacun(podaci, struja);
    const id = p.racuni![0].id;
    p = ponistiPlacanje(platiRacun(p, id, 4_500, '2026-12-08T09:15'), id);
    expect(stanje(p, 'Tekući')).toBe(80_000);
    expect(p.stavke).toEqual([]);
    expect(racuni(p, danas).zaPlatiti.map((x) => x.naziv)).toEqual(['Struja']);
  });

  it('ako se Trošak plaćanja obriše, Račun je opet neplaćen', () => {
    let p = dodajRacun(podaci, struja);
    const id = p.racuni![0].id;
    p = platiRacun(p, id, 4_500, '2026-12-08T09:15');
    p = obrisiStavku(p, p.stavke[0].id);
    expect(racuni(p, danas).zaPlatiti.map((x) => x.naziv)).toEqual(['Struja']);
  });

  it('plaćeni prije ove plaće ne prikazuju se', () => {
    let p = dodajRacun(podaci, { ...struja, rok: '2026-11-10' });
    p = platiRacun(p, p.racuni![0].id, 4_500, '2026-11-10T08:00');
    p = potvrdiPlacu(p, 135_000, '2026-11-15T08:00');
    expect(racuni(p, danas).placeni).toEqual([]);
  });

  it('plaćeni prije ove plaće su u Ranije plaćenima, po mjesecu plaćanja, najnoviji prvi', () => {
    let p = [
      { naziv: 'Voda', iznos: 2_000, rok: '2026-10-10' },
      { naziv: 'Plin', iznos: 3_000, rok: '2026-11-03' },
      { naziv: 'Internet', iznos: 2_500, rok: '2026-11-20' },
      struja,
    ].reduce(dodajRacun, podaci);
    const id = (naziv: string) => p.racuni!.find((r) => r.naziv === naziv)!.id;
    p = platiRacun(p, id('Voda'), 2_000, '2026-10-09T08:00');
    p = platiRacun(p, id('Plin'), 3_000, '2026-11-02T08:00');
    p = platiRacun(p, id('Internet'), 2_500, '2026-11-19T08:00');
    p = platiRacun(p, id('Struja'), 4_500, '2026-12-08T09:15');
    p = potvrdiPlacu(p, 135_000, '2026-11-15T08:00'); // ova plaća: od 15. 11.

    const r = racuni(p, danas);
    expect(r.placeni.map((x) => x.naziv)).toEqual(['Struja', 'Internet']);
    expect(r.ranijePlaceni.map((m) => [m.mjesec, m.racuni.map((x) => x.naziv)])).toEqual([
      ['2026-11', ['Plin']],
      ['2026-10', ['Voda']],
    ]);
  });

  it('uređivanje, brisanje i vraćanje', () => {
    let p = dodajRacun(podaci, struja);
    const id = p.racuni![0].id;
    p = urediRacun(p, id, { naziv: ' Struja  HEP ', iznos: 5_000, rok: '2026-12-14' });
    expect(p.racuni).toEqual([{ id, naziv: 'Struja HEP', iznos: 5_000, rok: '2026-12-14' }]);
    const obrisan = p.racuni![0];
    p = obrisiRacun(p, id);
    expect(racuni(p, danas).zaPlatiti).toEqual([]);
    expect(vratiRacun(p, obrisan).racuni).toEqual([obrisan]);
  });

  it('naziv, iznos i rok su obavezni', () => {
    expect(() => dodajRacun(podaci, { ...struja, naziv: ' ' })).toThrow('Upiši naziv Računa.');
    expect(() => dodajRacun(podaci, { ...struja, iznos: 0 })).toThrow('Upiši iznos.');
    expect(() => dodajRacun(podaci, { ...struja, rok: '' })).toThrow('Odaberi rok.');
    let p = dodajRacun(podaci, struja);
    expect(() => platiRacun(p, p.racuni![0].id, 0, '2026-12-08T09:00')).toThrow('Upiši iznos.');
    p = platiRacun(p, p.racuni![0].id, 4_500, '2026-12-08T09:00');
    expect(() => platiRacun(p, p.racuni![0].id, 4_500, '2026-12-08T09:00')).toThrow();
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

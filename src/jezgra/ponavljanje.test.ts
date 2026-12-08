import { describe, expect, it } from 'vitest';
import {
  crtaDanas,
  dodajDogadaj,
  dodajObavezu,
  dodajRacun,
  noviPodaci,
  obrisiTermin,
  oznaciGotovom,
  planoviDanas,
  platiRacun,
  ponistiGotovo,
  ponistiPlacanje,
  praviloZa,
  racuni,
  sljedeciTermin,
  terminiOdDo,
  urediDogadaj,
  urediTermin,
  urediSveTermine,
  obrisiStavku,
  urediObavezu,
  vratiTermin,
  zapocni,
  type PrvoPokretanje,
} from './index';

const pocetak: PrvoPokretanje = {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
};
const podaci = zapocni(noviPodaci(), pocetak);

describe('Pravila ponavljanja', () => {
  it('dnevno: sljedeći dan, i preko kraja godine', () => {
    const p = praviloZa('Dnevno', '2026-12-08');
    expect(sljedeciTermin(p, '2026-12-08')).toBe('2026-12-09');
    expect(sljedeciTermin(p, '2026-12-31')).toBe('2027-01-01');
  });

  it('tjedno na odabrane dane: pon/sri/pet', () => {
    const p = praviloZa('Tjedno', '2026-12-07', [1, 3, 5]); // 7. 12. 2026. je ponedjeljak
    expect(terminiOdDo(p, '2026-12-07', '2026-12-20')).toEqual([
      '2026-12-07',
      '2026-12-09',
      '2026-12-11',
      '2026-12-14',
      '2026-12-16',
      '2026-12-18',
    ]);
    expect(sljedeciTermin(p, '2026-12-11')).toBe('2026-12-14');
  });

  it('tjedno bez odabranih dana: dan u tjednu početnog datuma', () => {
    expect(praviloZa('Tjedno', '2026-12-09')).toEqual({ vrsta: 'Tjedno', dani: [3] });
  });

  it('mjesečno: isti dan u mjesecu; 31. u kraćem mjesecu je zadnji dan, pa opet 31.', () => {
    const p = praviloZa('Mjesečno', '2026-01-31');
    expect(terminiOdDo(p, '2026-01-01', '2026-05-31')).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
      '2026-05-31',
    ]);
    expect(sljedeciTermin(p, '2026-12-31')).toBe('2027-01-31');
  });

  it('mjesečno u prijestupnoj godini: veljača ima 29 dana', () => {
    const p = praviloZa('Mjesečno', '2028-01-30');
    expect(sljedeciTermin(p, '2028-01-30')).toBe('2028-02-29');
    expect(sljedeciTermin(p, '2028-02-29')).toBe('2028-03-30');
  });

  it('godišnje: isti datum; 29. 2. u neprijestupnoj godini je 28. 2.', () => {
    const p = praviloZa('Godišnje', '2028-02-29');
    expect(sljedeciTermin(p, '2028-02-29')).toBe('2029-02-28');
    expect(sljedeciTermin(p, '2031-03-01')).toBe('2032-02-29');
    expect(sljedeciTermin(praviloZa('Godišnje', '2026-12-08'), '2026-12-07')).toBe('2026-12-08');
  });
});

describe('Ponavljajući Događaj', () => {
  const teretana = {
    naziv: 'Teretana',
    dan: '2026-12-07',
    sat: '07:00',
    ponavljanje: praviloZa('Tjedno', '2026-12-07', [1, 3, 5]),
  };

  it('Teretana pon/sri/pet pojavljuje se na pravim danima', () => {
    const p = dodajDogadaj(podaci, teretana);
    const dani = (danas: string) => crtaDanas(p, `${danas}T06:00`).filter((s) => s.vrsta === 'Događaj').length;
    expect(dani('2026-12-07')).toBe(1); // pon
    expect(dani('2026-12-08')).toBe(0); // uto
    expect(dani('2026-12-09')).toBe(1); // sri
    expect(dani('2026-12-13')).toBe(0); // ned
    expect(dani('2026-12-06')).toBe(0); // prije početka

    // Serija zadana u utorak s danima pon/sri/pet: utorak nije termin.
    const odUtorka = dodajDogadaj(podaci, { ...teretana, dan: '2026-12-08' });
    expect(crtaDanas(odUtorka, '2026-12-08T06:00')).toEqual([]);
    expect(crtaDanas(odUtorka, '2026-12-09T06:00')).not.toEqual([]);

    const { sljedeciDani, kasnije } = planoviDanas(p, '2026-12-08');
    expect(sljedeciDani.map((d) => d.dan)).toEqual(['2026-12-09', '2026-12-11']);
    // Kasnije: samo sljedeći termin svakog Ponavljajućeg Događaja
    expect(kasnije).toMatchObject([{ vrsta: 'Događaj', dogadaj: { naziv: 'Teretana', dan: '2026-12-14' } }]);
  });

  it('promjena jednog termina ne mijenja ostale', () => {
    let p = dodajDogadaj(podaci, teretana);
    const id = p.dogadaji![0].id;
    p = urediTermin(p, id, '2026-12-09', { naziv: 'Teretana', dan: '2026-12-09', sat: '18:00' });

    const sat = (dan: string) =>
      crtaDanas(p, `${dan}T00:00`).flatMap((s) => (s.vrsta === 'Događaj' ? [s.dogadaj.sat] : []));
    expect(sat('2026-12-07')).toEqual(['07:00']);
    expect(sat('2026-12-09')).toEqual(['18:00']);
    expect(sat('2026-12-11')).toEqual(['07:00']);
  });

  it('uređivanje svih termina iz kasnijeg termina: početak i dan u mjesecu ostaju', () => {
    const stanarina = { naziv: 'Sastanak', dan: '2026-01-31', ponavljanje: praviloZa('Mjesečno', '2026-01-31') };
    let p = dodajDogadaj(podaci, stanarina);
    const id = p.dogadaji![0].id;
    // otvoren termin 28. 2.: obrazac gradi pravilo iz tog datuma
    p = urediSveTermine(p, id, '2026-02-28', {
      naziv: 'Sastanak tima',
      dan: '2026-02-28',
      ponavljanje: praviloZa('Mjesečno', '2026-02-28'),
    });
    expect(p.dogadaji![0]).toMatchObject({ dan: '2026-01-31', ponavljanje: { vrsta: 'Mjesečno', dan: 31 } });

    // bez ponavljanja: ostaje jedan Događaj na otvorenom terminu
    p = urediSveTermine(p, id, '2026-03-31', { naziv: 'Sastanak tima', dan: '2026-03-31' });
    expect(p.dogadaji![0]).toMatchObject({ dan: '2026-03-31' });
    expect(p.dogadaji![0].ponavljanje).toBeUndefined();
  });

  it('brisanje jednog termina, i Poništi', () => {
    let p = dodajDogadaj(podaci, teretana);
    const id = p.dogadaji![0].id;
    p = obrisiTermin(p, id, '2026-12-09');
    expect(crtaDanas(p, '2026-12-09T06:00')).toEqual([]);
    expect(crtaDanas(p, '2026-12-11T06:00')).not.toEqual([]);
    p = vratiTermin(p, id, '2026-12-09');
    expect(crtaDanas(p, '2026-12-09T06:00')).not.toEqual([]);
  });

  it('uređivanje svih termina zadržava izuzete termine', () => {
    let p = dodajDogadaj(podaci, teretana);
    const id = p.dogadaji![0].id;
    p = obrisiTermin(p, id, '2026-12-09');
    p = urediDogadaj(p, id, { ...teretana, sat: '08:00' });
    expect(crtaDanas(p, '2026-12-09T06:00')).toEqual([]);
    expect(crtaDanas(p, '2026-12-11T06:00')).toMatchObject([{ vrsta: 'sada' }, { dogadaj: { sat: '08:00' } }]);
  });
});

describe('Ponavljajuća Obaveza', () => {
  const zalij = { naziv: 'Zaliti cvijeće', rok: '2026-12-08', ponavljanje: praviloZa('Tjedno', '2026-12-08') };

  it('kad se označi gotovom, odmah se pojavljuje sljedeća', () => {
    let p = dodajObavezu(podaci, zalij);
    const id = p.obaveze![0].id;
    p = oznaciGotovom(p, id, '2026-12-08T10:00');
    expect(p.obaveze!.map((o) => [o.rok, o.gotova !== undefined])).toEqual([
      ['2026-12-08', true],
      ['2026-12-15', false],
    ]);
    expect(planoviDanas(p, '2026-12-08').kasnije).toMatchObject([
      { vrsta: 'Obaveza', obaveza: { naziv: 'Zaliti cvijeće', rok: '2026-12-15' } },
    ]);
  });

  it('označena kasno: sljedeća je iza dana kad je napravljena', () => {
    let p = dodajObavezu(podaci, zalij);
    p = oznaciGotovom(p, p.obaveze![0].id, '2026-12-17T10:00');
    expect(p.obaveze![1].rok).toBe('2026-12-22');
  });

  it('poništena kvačica miče stvorenu sljedeću', () => {
    let p = dodajObavezu(podaci, zalij);
    const id = p.obaveze![0].id;
    p = ponistiGotovo(oznaciGotovom(p, id, '2026-12-08T10:00'), id);
    expect(p.obaveze).toEqual([{ id, ...zalij }]);
  });

  it('Poništi kvačicu ne briše sljedeću ako je u međuvremenu promijenjena', () => {
    let p = dodajObavezu(podaci, zalij);
    const id = p.obaveze![0].id;
    p = oznaciGotovom(p, id, '2026-12-08T10:00');
    p = urediObavezu(p, p.obaveze![1].id, { ...zalij, naziv: 'Zaliti cvijeće i balkon', rok: '2026-12-16' });
    p = ponistiGotovo(p, id);
    expect(p.obaveze!.map((o) => o.naziv)).toEqual(['Zaliti cvijeće', 'Zaliti cvijeće i balkon']);
  });

  it('Ponavljajuća Obaveza mora imati rok', () => {
    expect(() =>
      dodajObavezu(podaci, { naziv: 'Zaliti cvijeće', ponavljanje: praviloZa('Dnevno', '2026-12-08') }),
    ).toThrow('Ponavljajuća Obaveza treba rok.');
  });
});

describe('Ponavljajući Račun', () => {
  const struja = { naziv: 'Struja', iznos: 4_500, rok: '2026-12-12', ponavljanje: praviloZa('Mjesečno', '2026-12-12') };

  it('mjesečni Račun nosi zadnji poznati iznos', () => {
    let p = dodajRacun(podaci, struja);
    const id = p.racuni![0].id;
    p = platiRacun(p, id, 4_730, '2026-12-10T09:00');
    expect(racuni(p, '2026-12-10').zaPlatiti).toMatchObject([{ naziv: 'Struja', iznos: 4_730, rok: '2027-01-12' }]);
  });

  it('ponovno plaćanje (nakon brisanja Troška) ne stvara drugi sljedeći Račun', () => {
    let p = dodajRacun(podaci, struja);
    const id = p.racuni![0].id;
    p = platiRacun(p, id, 4_730, '2026-12-10T09:00');
    p = obrisiStavku(p, p.stavke[0].id);
    p = platiRacun(p, id, 4_800, '2026-12-11T09:00');
    expect(racuni(p, '2026-12-11').zaPlatiti).toHaveLength(1);
  });

  it('poništeno plaćanje miče stvoreni sljedeći Račun', () => {
    let p = dodajRacun(podaci, struja);
    const id = p.racuni![0].id;
    p = ponistiPlacanje(platiRacun(p, id, 4_730, '2026-12-10T09:00'), id);
    expect(p.racuni).toEqual([{ id, ...struja }]);
  });
});

import { describe, expect, it } from 'vitest';
import {
  dodajPretplatu,
  dodajStavku,
  noviPodaci,
  ocekivanaPlaca,
  ponistiPotvrduPlace,
  potvrdiPlacu,
  pregledFinancija,
  prijedlogStednje,
  slobodno,
  stanje,
  uStednju,
  promijeniPlacu,
  zapocni,
  type PrvoPokretanje,
} from './index';

const pocetak: PrvoPokretanje = {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
};
const podaci = zapocni(noviPodaci(), pocetak, '2026-12-01'); // plaća 15. u mjesecu

describe('Očekivana plaća', () => {
  it('pojavi se na svoj dan; prije toga je nema', () => {
    expect(ocekivanaPlaca(podaci, '2026-12-14')).toBeUndefined();
    expect(ocekivanaPlaca(podaci, '2026-12-15')).toEqual({ datum: '2026-12-15', iznos: 135_000, kasni: false });
  });

  it('nepotvrđena nakon datuma je „kasni“ i ništa se ne upisuje samo', () => {
    expect(ocekivanaPlaca(podaci, '2026-12-17')).toEqual({ datum: '2026-12-15', iznos: 135_000, kasni: true });
    expect(slobodno(podaci, '2026-12-17')).toMatchObject({
      iznos: 85_000,
      datumPlace: '2026-12-15',
      daniDoPlace: 0,
      poDanu: 85_000, // dok plaća kasni, cijelo Slobodno
      proteklo: 1,
      placaKasni: true,
    });
    expect(podaci.stavke).toEqual([]);
  });

  it('bez upisanog početka čeka se prvi dan plaće od najranije Stavke', () => {
    const stari = dodajStavku(zapocni(noviPodaci(), pocetak), {
      vrsta: 'Trošak',
      iznos: 500,
      kategorija: 'hrana',
      novcanik: 'Tekući',
      kada: '2026-12-02T09:00',
    });
    expect(ocekivanaPlaca(stari, '2026-12-20')).toMatchObject({ datum: '2026-12-15', kasni: true });
  });
});

describe('Potvrda plaće', () => {
  it('upisuje Prihod Plaća na Tekući (iznos se može ispraviti) i započinje Plaćni mjesec na dan potvrde', () => {
    const p = potvrdiPlacu(podaci, 136_200, '2026-12-16T08:30'); // dan kasnije
    expect(p.stavke).toMatchObject([
      { vrsta: 'Prihod', iznos: 136_200, kategorija: 'prihod-placa', novcanik: 'Tekući', kada: '2026-12-16T08:30' },
    ]);
    expect(stanje(p, 'Tekući')).toBe(80_000 + 136_200);
    expect(ocekivanaPlaca(p, '2026-12-16')).toBeUndefined();
    expect(slobodno(p, '2026-12-16')).toMatchObject({ datumPlace: '2027-01-15', daniDoPlace: 30, proteklo: 0 });

    const sTroskom = dodajStavku(p, {
      vrsta: 'Trošak',
      iznos: 700,
      kategorija: 'hrana',
      novcanik: 'Tekući',
      kada: '2026-12-15T12:00', // prije potvrde: prethodni Plaćni mjesec
    });
    expect(pregledFinancija(sTroskom, '2026-12-20', 'Mjesec').potroseno).toBe(0);
  });

  it('plaća potvrđena dan ranije: sljedeća se očekuje idući mjesec', () => {
    const p = potvrdiPlacu(podaci, 135_000, '2026-12-14T18:00');
    expect(ocekivanaPlaca(p, '2026-12-15')).toBeUndefined();
    expect(slobodno(p, '2026-12-15').datumPlace).toBe('2027-01-15');
  });

  it('mjesečne Pretplate upisuje svaki put, godišnje samo u Plaćnom mjesecu u kojem dospijevaju', () => {
    const p = [
      { naziv: 'Mobitel', iznos: 1_599, ponavljanje: 'Mjesečno', dan: 5 } as const,
      { naziv: 'Oblak', iznos: 9_999, ponavljanje: 'Godišnje', dan: 3, mjesec: 1 } as const, // 3. 1. je u Plaćnom mjesecu
      { naziv: 'Domena', iznos: 1_500, ponavljanje: 'Godišnje', dan: 20, mjesec: 4 } as const, // nije
    ].reduce(dodajPretplatu, podaci);

    const prva = potvrdiPlacu(p, 135_000, '2026-12-15T09:00');
    const pretplate = prva.stavke.filter((s) => s.vrsta === 'Trošak');
    expect(pretplate).toMatchObject([
      { iznos: 1_599, kategorija: 'pretplate', novcanik: 'Tekući', opis: 'Mobitel', kada: '2026-12-15T09:00' },
      { iznos: 9_999, kategorija: 'pretplate', novcanik: 'Tekući', opis: 'Oblak', kada: '2026-12-15T09:00' },
    ]);

    const druga = potvrdiPlacu(prva, 135_000, '2027-01-15T09:00');
    expect(druga.stavke.filter((s) => s.vrsta === 'Trošak').map((s) => s.opis)).toEqual([
      'Mobitel',
      'Oblak',
      'Mobitel',
    ]);
  });

  it('godišnja Pretplata se upisuje točno jednom i kad plaća stigne ranije ili kasnije', () => {
    const godisnja = (dan: number, mjesec: number) =>
      dodajPretplatu(podaci, { naziv: 'Oblak', iznos: 9_999, ponavljanje: 'Godišnje', dan, mjesec });
    const upisano = (p: typeof podaci, ...potvrde: string[]) =>
      potvrde.reduce((x, kada) => potvrdiPlacu(x, 135_000, kada), p).stavke.filter((s) => s.vrsta === 'Trošak').length;
    // dospijeva 15. 1., siječanjska plaća potvrđena kasno (16. 1.)
    expect(upisano(godisnja(15, 1), '2026-12-15T09:00', '2027-01-16T09:00')).toBe(1);
    // dospijeva 16. 12., plaća potvrđena 18. 12.
    expect(upisano(godisnja(16, 12), '2026-12-18T09:00')).toBe(1);
    // dospijeva 14. 12., studena potvrđena na vrijeme, prosinačka dan ranije (14. 12.)
    const odStudenog = zapocni(noviPodaci(), pocetak, '2026-11-01');
    const p = dodajPretplatu(odStudenog, {
      naziv: 'Oblak',
      iznos: 9_999,
      ponavljanje: 'Godišnje',
      dan: 14,
      mjesec: 12,
    });
    expect(upisano(p, '2026-11-15T09:00', '2026-12-14T09:00')).toBe(1);
  });

  it('plaća potvrđena jako kasno ne preskače sljedeći mjesec', () => {
    const p = potvrdiPlacu(podaci, 135_000, '2026-12-31T09:00');
    expect(slobodno(p, '2026-12-31').datumPlace).toBe('2027-01-15');
  });

  it('Poništi potvrde miče Plaću i upisane Pretplate; plaća opet čeka', () => {
    const p = dodajPretplatu(podaci, { naziv: 'Mobitel', iznos: 1_599, ponavljanje: 'Mjesečno', dan: 5 });
    const potvrdeno = potvrdiPlacu(p, 135_000, '2026-12-15T09:00');
    const ponisteno = ponistiPotvrduPlace(potvrdeno, '2026-12-15T09:00');
    expect(ponisteno.stavke).toEqual([]);
    expect(ocekivanaPlaca(ponisteno, '2026-12-15')).toMatchObject({ datum: '2026-12-15' });
  });

  it('iznos plaće je obavezan', () => {
    expect(() => potvrdiPlacu(podaci, 0, '2026-12-15T09:00')).toThrow('Upiši iznos.');
  });
});

describe('Prijedlog Štednje', () => {
  it('Poništi potvrde miče i Štednju prebačenu uz tu potvrdu', () => {
    const p = uStednju(potvrdiPlacu(podaci, 135_000, '2026-12-15T09:00'), 20_000, '2026-12-15T09:00');
    expect(ponistiPotvrduPlace(p, '2026-12-15T09:00').stavke).toEqual([]);
  });

  it('iznos Štednje je obavezan', () => {
    expect(() => uStednju(podaci, 0, '2026-12-15T09:00')).toThrow('Upiši iznos.');
  });

  it('nudi zadnji prebačeni iznos; prebačeno je Štednja (Prijenos Tekući → Štedni)', () => {
    expect(prijedlogStednje(podaci)).toBeUndefined();
    const p = uStednju(podaci, 20_000, '2026-12-15T09:05');
    expect(p.stavke).toMatchObject([{ vrsta: 'Prijenos', iz: 'Tekući', u: 'Štedni', iznos: 20_000 }]);
    expect(stanje(p, 'Štedni')).toBe(220_000);
    expect(prijedlogStednje(p)).toBe(20_000);
  });
});

describe('Promjena plaće u Postavkama', () => {
  it('novi iznos i dan vrijede za plaću koja se čeka', () => {
    const p = promijeniPlacu(podaci, { iznos: 140_000, dan: 20 });
    expect(p.placa).toEqual({ iznos: 140_000, dan: 20 });
    expect(ocekivanaPlaca(p, '2026-12-15')).toBeUndefined();
    expect(ocekivanaPlaca(p, '2026-12-20')).toEqual({ datum: '2026-12-20', iznos: 140_000, kasni: false });
    expect(slobodno(p, '2026-12-15').datumPlace).toBe('2026-12-20');
  });

  it('nakon potvrđene plaće sljedeća se čeka na novi dan', () => {
    const potvrdeno = potvrdiPlacu(podaci, 135_000, '2026-12-15T09:00');
    const p = promijeniPlacu(potvrdeno, { iznos: 135_000, dan: 10 });
    expect(slobodno(p, '2026-12-16').datumPlace).toBe('2027-01-10');
  });

  it('dan od 1 do 31 i iznos su obavezni', () => {
    expect(() => promijeniPlacu(podaci, { iznos: 140_000, dan: 0 })).toThrow('Dan plaće mora biti od 1 do 31.');
    expect(() => promijeniPlacu(podaci, { iznos: 0, dan: 15 })).toThrow('Upiši iznos plaće.');
  });
});

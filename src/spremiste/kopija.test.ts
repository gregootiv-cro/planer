import { describe, expect, it } from 'vitest';
import { dodajKategoriju, dodajObavezu, dodajStavku, noviPodaci, zapocni } from '../jezgra';
import 'fake-indexeddb/auto';
import { indexedDbSpremiste, memorijskoSpremiste } from './index';
import { GreskaKopije, procitajKopiju, sigurnosnaKopija, VERZIJA_KOPIJE } from './kopija';

const podaci = dodajObavezu(
  dodajKategoriju(
    dodajStavku(
      zapocni(
        noviPodaci(),
        { pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 }, placa: { iznos: 135_000, dan: 15 } },
        '2026-12-01',
      ),
      {
        vrsta: 'Trošak',
        iznos: 1_250,
        kategorija: 'hrana',
        novcanik: 'Tekući',
        kada: '2026-12-07T12:00',
        opis: 'Ručak',
      },
    ),
    { naziv: 'Hobi', boja: '#ae3ec9' },
  ),
  { naziv: 'Platiti vrtić', rok: '2026-12-10' },
);

describe('Sigurnosna kopija', () => {
  it.each([
    ['u memoriji', memorijskoSpremiste],
    ['IndexedDB', () => indexedDbSpremiste('planer-test-kopija')],
  ])('izvoz pa uvoz u novo Spremište (%s) vraća identično stanje', async (_ime, stvori) => {
    const datoteka = sigurnosnaKopija(podaci);
    const novo = stvori();
    await novo.spremi(procitajKopiju(datoteka));
    expect(await novo.ucitaj()).toEqual(podaci);
  });

  it('datoteka ima oznaku i verziju formata', () => {
    const procitano = JSON.parse(sigurnosnaKopija(podaci));
    expect(procitano).toMatchObject({ format: 'otiv-kopija', verzija: VERZIJA_KOPIJE });
    expect(VERZIJA_KOPIJE).toBe(1);
  });

  it('odbija datoteku koja nije kopija Otiva', () => {
    expect(() => procitajKopiju('ovo nije JSON')).toThrow(GreskaKopije);
    expect(() => procitajKopiju('{"a":1}')).toThrow('Ovo nije sigurnosna kopija Otiva.');
    expect(() => procitajKopiju(JSON.stringify({ format: 'otiv-kopija', verzija: 1, podaci: {} }))).toThrow(
      'Ovo nije sigurnosna kopija Otiva.',
    );
    const ostecena = JSON.stringify({ format: 'otiv-kopija', verzija: 1, podaci: { ...podaci, obaveze: 'x' } });
    expect(() => procitajKopiju(ostecena)).toThrow('Ovo nije sigurnosna kopija Otiva.');
  });

  it('odbija noviju verziju formata nego što aplikacija zna', () => {
    const novija = JSON.stringify({ format: 'otiv-kopija', verzija: VERZIJA_KOPIJE + 1, podaci });
    expect(() => procitajKopiju(novija)).toThrow(
      'Kopija je iz novije verzije aplikacije. Osvježi aplikaciju pa pokušaj ponovo.',
    );
  });
});

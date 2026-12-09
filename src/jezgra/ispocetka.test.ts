import { describe, expect, it } from 'vitest';
import {
  danasFinancije,
  dodajDogadaj,
  dodajKategoriju,
  dodajObavezu,
  dodajRacun,
  dodajStavku,
  kreniIspocetkaSFinancijama,
  mjesecFinancija,
  noviPodaci,
  platiRacun,
  stanje,
  zapocni,
  NOVCANICI,
} from './index';

const danas = '2026-12-09';

function podaciSFinancijama() {
  let p = zapocni(
    noviPodaci(),
    { pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 }, placa: { iznos: 135_000, dan: 15 } },
    '2026-11-20',
  );
  p = dodajStavku(p, {
    vrsta: 'Trošak',
    iznos: 2_500,
    kategorija: 'hrana',
    novcanik: 'Tekući',
    kada: '2026-12-02T12:00',
  });
  p = dodajStavku(p, {
    vrsta: 'Prihod',
    iznos: 10_000,
    kategorija: 'prihod-razno',
    novcanik: 'Gotovina',
    kada: '2026-12-03T09:00',
  });
  p = dodajStavku(p, { vrsta: 'Prijenos', iznos: 20_000, iz: 'Tekući', u: 'Štedni', kada: '2026-12-04T09:00' });
  p = dodajRacun(p, { naziv: 'Struja', iznos: 4_500, rok: '2026-12-05' });
  p = platiRacun(p, p.racuni![0].id, 4_700, '2026-12-05T08:00');
  p = dodajRacun(p, { naziv: 'Voda', iznos: 2_000, rok: '2026-12-20' });
  p = dodajKategoriju(p, { naziv: 'Hobi', boja: '#ae3ec9' });
  p = dodajObavezu(p, { naziv: 'Platiti vrtić', rok: '2026-12-10' });
  p = dodajDogadaj(p, { naziv: 'Teretana', dan: '2026-12-10', sat: '18:00' });
  return p;
}

describe('Kreni ispočetka s Financijama', () => {
  const prije = podaciSFinancijama();
  const poslije = kreniIspocetkaSFinancijama(prije, danas);

  it('briše sve Troškove, Prihode i Prijenose', () => {
    expect(poslije.stavke).toEqual([]);
    expect(danasFinancije(poslije, danas).stavke).toEqual([]);
    expect(mjesecFinancija(poslije, danas)).toMatchObject({ potroseno: 0, prihodi: 0, stednja: 0 });
  });

  it('sadašnja Stanja postaju Početna stanja, pa novac na računima ostaje isti', () => {
    for (const n of NOVCANICI) expect(stanje(poslije, n)).toBe(stanje(prije, n));
    expect(poslije.pocetnaStanja).toEqual({
      Tekući: 80_000 - 2_500 - 20_000 - 4_700,
      Gotovina: 15_000,
      Štedni: 220_000,
    });
  });

  it('Pregled kreće od danas', () => {
    expect(poslije.zapoceto).toBe(danas);
    expect(mjesecFinancija(poslije, danas).prosli).toBeUndefined();
  });

  it('plaćeni Računi se brišu (njihov je Trošak obrisan), neplaćeni ostaju', () => {
    expect(poslije.racuni!.map((r) => r.naziv)).toEqual(['Voda']);
  });

  it('Planovi, Kategorije i postavke plaće ostaju', () => {
    expect(poslije.obaveze).toEqual(prije.obaveze);
    expect(poslije.dogadaji).toEqual(prije.dogadaji);
    expect(poslije.dodaneKategorije).toEqual(prije.dodaneKategorije);
    expect(poslije.placa).toEqual(prije.placa);
  });
});

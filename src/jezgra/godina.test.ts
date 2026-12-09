import { describe, expect, it } from 'vitest';
import {
  dodajDogadaj,
  dodajStavku,
  godina,
  noviPodaci,
  oznaciIshod,
  potvrdiPlacu,
  zapocni,
  type PodaciJezgre,
  type PrvoPokretanje,
} from './index';

const pocetak: PrvoPokretanje = {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
};

const trosak = (iznos: number, kategorija: string, kada: string) =>
  ({ vrsta: 'Trošak', iznos, kategorija, novcanik: 'Tekući', kada }) as const;
const stednja = (iznos: number, kada: string) =>
  ({ vrsta: 'Prijenos', iznos, iz: 'Tekući', u: 'Štedni', kada }) as const;

/** Prvo pokretanje 1. 10. 2026.; plaće 15. 10., 18. 11. (kasni) i 15. 12. */
function godinaSPlacama(): PodaciJezgre {
  let p = zapocni(noviPodaci(), pocetak, '2026-10-01');
  p = dodajStavku(p, trosak(1_000, 'hrana', '2026-10-05T12:00')); // Plaćni mjesec od 15. 9. (rujan)
  p = potvrdiPlacu(p, 135_000, '2026-10-15T09:00');
  p = dodajStavku(p, trosak(2_000, 'hrana', '2026-10-20T12:00'));
  p = dodajStavku(p, trosak(500, 'izlasci', '2026-11-16T21:00')); // još listopadski: plaća kasni do 18. 11.
  p = dodajStavku(p, stednja(10_000, '2026-10-15T10:00'));
  p = potvrdiPlacu(p, 135_000, '2026-11-18T09:00');
  p = dodajStavku(p, trosak(3_000, 'izlasci', '2026-11-25T12:00'));
  p = potvrdiPlacu(p, 135_000, '2026-12-15T09:00');
  p = dodajStavku(p, trosak(700, 'hrana', '2026-12-20T12:00'));
  p = dodajStavku(p, stednja(5_000, '2026-12-15T10:00'));
  return dodajStavku(p, trosak(9_900, 'hrana', '2027-01-03T12:00')); // sljedeća godina, ali Plaćni mjesec od 15. 12.
}

describe('Godina u Financijama', () => {
  it('12 mjeseci tekuće godine: svaki Plaćni mjesec broji se u mjesecu u kojem počinje', () => {
    const g = godina(godinaSPlacama(), '2026-12-28T10:00');
    expect(g.financije.mjeseci).toHaveLength(12);
    expect(g.financije.mjeseci.map((m) => m.mjesec)).toEqual([
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    const red = (m: string) => g.financije.mjeseci.find((x) => x.mjesec === m)!;
    expect(red('2026-08')).toEqual({ mjesec: '2026-08', potroseno: 0, stednja: 0, brojPlacnihMjeseci: 0 });
    expect(red('2026-09')).toMatchObject({ potroseno: 1_000, brojPlacnihMjeseci: 1 });
    expect(red('2026-10')).toMatchObject({ potroseno: 2_500, stednja: 10_000, brojPlacnihMjeseci: 1 });
    expect(red('2026-11')).toMatchObject({ potroseno: 3_000, stednja: 0, brojPlacnihMjeseci: 1 });
    expect(red('2026-12')).toMatchObject({ potroseno: 10_600, stednja: 5_000, brojPlacnihMjeseci: 1 });
  });

  it('zbrojevi godine slažu se sa zbrojem Plaćnih mjeseci', () => {
    const { financije } = godina(godinaSPlacama(), '2026-12-28T10:00');
    const zbroj = (k: 'potroseno' | 'stednja') => financije.mjeseci.reduce((u, m) => u + m[k], 0);
    expect(financije.potroseno).toBe(zbroj('potroseno'));
    expect(financije.stednja).toBe(zbroj('stednja'));
    expect(financije.potroseno).toBe(17_100);
    expect(financije.poKategorijama.map((k) => `${k.kategorija.naziv} ${k.iznos}`)).toEqual([
      'Hrana 13600',
      'Izlasci 3500',
    ]);
    expect(financije.poKategorijama.reduce((u, k) => u + k.iznos, 0)).toBe(financije.potroseno);
  });

  it('Plaćni mjesec koji počinje prošle godine ne ulazi u ovu', () => {
    const g = godina(godinaSPlacama(), '2027-01-05T10:00');
    expect(g.financije.mjeseci[0].mjesec).toBe('2027-01');
    expect(g.financije.potroseno).toBe(0); // 3. 1. pripada Plaćnom mjesecu od 15. 12. 2026.
  });
});

describe('Godina u Planovima', () => {
  it('Konstantnost svake praćene stavke po mjesecima; budući mjeseci su prazni', () => {
    let p = zapocni(noviPodaci(), pocetak, '2026-10-01');
    p = dodajDogadaj(p, {
      naziv: 'Teretana',
      dan: '2026-10-05',
      sat: '18:00',
      ponavljanje: { vrsta: 'Tjedno', dani: [1] },
      pratiKonstantnost: true,
    });
    const id = String(p.zadnjiId);
    const sada = '2026-11-20T10:00';
    for (const dan of ['2026-10-05', '2026-10-12', '2026-11-02']) p = oznaciIshod(p, id, dan, 'odrađeno', sada);
    const [teretana] = godina(p, sada).konstantnost;
    expect(teretana.naziv).toBe('Teretana');
    expect(teretana.mjeseci).toHaveLength(12);
    expect(teretana.mjeseci.slice(8)).toEqual([
      undefined, // rujan: još nije postojala
      { odradeno: 2, planirano: 4 }, // listopad: 5., 12., 19., 26.
      { odradeno: 1, planirano: 5 }, // studeni: 2., 9., 16., 23., 30. (i oni koji tek dolaze)
      undefined, // prosinac: budući mjesec
    ]);
  });
});

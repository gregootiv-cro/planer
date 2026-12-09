import { describe, expect, it } from 'vitest';
import {
  dodajDogadaj,
  dodajObavezu,
  dodajStavku,
  noviPodaci,
  oznaciGotovom,
  tjedan,
  zapocni,
  type PodaciJezgre,
  type PrvoPokretanje,
  type StavkaPlana,
} from './index';

const pocetak: PrvoPokretanje = {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
};
const podaci = zapocni(noviPodaci(), pocetak);

/** Srijeda 9. 12. 2026.; Tjedan je od ponedjeljka 7. do nedjelje 13. 12. */
const DANAS = '2026-12-09';

const trosak = (iznos: number, kada: string) =>
  ({ vrsta: 'Trošak', iznos, kategorija: 'hrana', novcanik: 'Tekući', kada }) as const;

const naziv = (s: StavkaPlana) =>
  s.vrsta === 'Događaj' ? `${s.dogadaj.sat ?? 'cijeli dan'} ${s.dogadaj.naziv}` : s.obaveza.naziv;

describe('Tjedan', () => {
  it('počinje u ponedjeljak i ima sedam dana, i kad je danas nedjelja ili ponedjeljak', () => {
    expect(tjedan(podaci, DANAS).dani.map((d) => d.dan)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
    expect(tjedan(podaci, '2026-12-13').dani[0].dan).toBe('2026-12-07');
    expect(tjedan(podaci, '2026-12-14').dani[0].dan).toBe('2026-12-14');
  });

  it('potrošnja po danima zbraja samo Troškove tog Tjedna', () => {
    let p: PodaciJezgre = podaci;
    p = dodajStavku(p, trosak(1_450, '2026-12-07T12:00'));
    p = dodajStavku(p, trosak(550, '2026-12-07T19:30'));
    p = dodajStavku(p, trosak(3_000, '2026-12-09T08:00'));
    p = dodajStavku(p, trosak(9_900, '2026-12-06T10:00')); // prošli Tjedan
    p = dodajStavku(p, {
      vrsta: 'Prihod',
      iznos: 5_000,
      kategorija: 'prihod-razno',
      novcanik: 'Tekući',
      kada: '2026-12-08T10:00',
    });
    p = dodajStavku(p, { vrsta: 'Prijenos', iznos: 20_000, iz: 'Tekući', u: 'Štedni', kada: '2026-12-08T11:00' });
    const t = tjedan(p, DANAS);
    expect(t.dani.map((d) => d.potroseno)).toEqual([2_000, 0, 3_000, 0, 0, 0, 0]);
  });

  it('Obaveze bez roka su na vrhu; gotove prije ovog Tjedna se ne vide', () => {
    let p = dodajObavezu(podaci, { naziv: 'Nazvati baku' });
    p = dodajObavezu(p, { naziv: 'Očistiti podrum' });
    p = oznaciGotovom(p, String(p.zadnjiId), '2026-12-03T10:00');
    p = dodajObavezu(p, { naziv: 'Kupiti lampu' });
    p = oznaciGotovom(p, String(p.zadnjiId), '2026-12-08T10:00');
    expect(tjedan(p, DANAS).bezRoka.map((o) => `${o.naziv} ${o.gotova ? '✓' : '○'}`)).toEqual([
      'Nazvati baku ○',
      'Kupiti lampu ✓',
    ]);
  });

  it('Obaveze koje kasne od prije ovog Tjedna stoje posebno', () => {
    let p = dodajObavezu(podaci, { naziv: 'Vratiti knjigu', rok: '2026-12-02' });
    p = dodajObavezu(p, { naziv: 'Platiti parking', rok: '2026-12-01' });
    p = oznaciGotovom(p, String(p.zadnjiId), '2026-12-01T10:00');
    expect(tjedan(p, DANAS).kasneOdPrije.map((o) => o.naziv)).toEqual(['Vratiti knjigu']);
  });

  it('raspored po danima: Događaji po satu (i termini Ponavljajućih), pa Obaveze s rokom tog dana', () => {
    let p = dodajDogadaj(podaci, {
      naziv: 'Teretana',
      dan: '2026-11-30',
      sat: '18:00',
      ponavljanje: { vrsta: 'Tjedno', dani: [1, 3] },
    });
    p = dodajDogadaj(p, { naziv: 'Zubar', dan: '2026-12-09', sat: '09:30' });
    p = dodajDogadaj(p, { naziv: 'Rođendan', dan: '2026-12-12' });
    p = dodajObavezu(p, { naziv: 'Platiti vrtić', rok: '2026-12-09' });
    p = dodajObavezu(p, { naziv: 'Predati izvještaj', rok: '2026-12-08' }); // kasni
    p = dodajObavezu(p, { naziv: 'Poslati paket', rok: '2026-12-14' }); // sljedeći Tjedan
    const dani = tjedan(p, DANAS).dani;
    expect(dani.map((d) => d.stavke.map(naziv))).toEqual([
      ['18:00 Teretana'],
      ['Predati izvještaj'],
      ['09:30 Zubar', '18:00 Teretana', 'Platiti vrtić'],
      [],
      [],
      ['cijeli dan Rođendan'],
      [],
    ]);
    const utorak = dani[1].stavke[0];
    expect(utorak.vrsta === 'Obaveza' && utorak.obaveza.kasni).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import {
  dodajDogadaj,
  dodajObavezu,
  konstantnost,
  noviPodaci,
  obrisiTermin,
  oznaciGotovom,
  oznaciIshod,
  dogadaj,
  urediDogadaj,
  urediTermin,
  urediSveTermine,
  crtaDanas,
  zapocni,
  type PodaciJezgre,
  type PrvoPokretanje,
} from './index';

const pocetak: PrvoPokretanje = {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
};
const podaci = zapocni(noviPodaci(), pocetak);

/** Srijeda 9. 12. 2026. u 20:00. */
const SADA = '2026-12-09T20:00';

/** Teretana pon/sri/pet u 18:00 od 2. 11. (prosinac: 2, 4, 7, 9, 11 … 30 = 13 termina). */
function saTeretanom(p: PodaciJezgre = podaci): [PodaciJezgre, string] {
  const s = dodajDogadaj(p, {
    naziv: 'Teretana',
    dan: '2026-11-02',
    sat: '18:00',
    ponavljanje: { vrsta: 'Tjedno', dani: [1, 3, 5] },
  });
  return [s, String(s.zadnjiId)];
}

const oznake = (p: PodaciJezgre) => konstantnost(p, SADA)[0].termini.map((t) => `${t.dan.slice(8)} ${t.oznaka}`);

describe('Ishod', () => {
  it('termin kojemu je prošlo vrijeme dobiva Ishod; ostali su neoznačeni', () => {
    let [p, id] = saTeretanom();
    p = oznaciIshod(p, id, '2026-12-02', 'odrađeno', SADA);
    p = oznaciIshod(p, id, '2026-12-09', 'odrađeno', SADA);
    expect(oznake(p).slice(0, 5)).toEqual([
      '02 odrađeno',
      '04 neoznačeno',
      '07 neoznačeno',
      '09 odrađeno',
      '11 dolazi',
    ]);
  });

  it('neoznačeno nije propušteno', () => {
    let [p, id] = saTeretanom();
    p = oznaciIshod(p, id, '2026-12-02', 'odrađeno', SADA);
    p = oznaciIshod(p, id, '2026-12-04', 'propušteno', SADA);
    const [k] = konstantnost(p, SADA);
    expect(oznake(p).slice(0, 3)).toEqual(['02 odrađeno', '04 propušteno', '07 neoznačeno']);
    expect(k.odradeno).toBe(1);
    expect(k.planirano).toBe(13);
  });

  it('Ishod se može naknadno promijeniti, i vratiti na neoznačeno', () => {
    let [p, id] = saTeretanom();
    p = oznaciIshod(p, id, '2026-12-04', 'propušteno', SADA);
    p = oznaciIshod(p, id, '2026-12-04', 'odrađeno', SADA);
    expect(oznake(p)[1]).toBe('04 odrađeno');
    p = oznaciIshod(p, id, '2026-12-04', 'neoznačeno', SADA);
    expect(oznake(p)[1]).toBe('04 neoznačeno');
    expect(dogadaj(p, id)?.ishodi).toBeUndefined();
  });

  it('termin prije svog vremena nema Ishod; današnji kasniji termin „dolazi“', () => {
    let [p, id] = saTeretanom();
    expect(() => oznaciIshod(p, id, '2026-12-09', 'odrađeno', '2026-12-09T17:59')).toThrow();
    expect(() => oznaciIshod(p, id, '2026-12-11', 'odrađeno', SADA)).toThrow();
    expect(konstantnost(p, '2026-12-09T17:59')[0].termini[3]).toEqual({ dan: '2026-12-09', oznaka: 'dolazi' });
    p = oznaciIshod(p, id, '2026-12-09', 'odrađeno', '2026-12-09T18:00');
    expect(dogadaj(p, id)?.ishodi).toEqual({ '2026-12-09': 'odrađeno' });
  });

  it('samo termin Ponavljajućeg Događaja dobiva Ishod', () => {
    const [p, id] = saTeretanom();
    expect(() => oznaciIshod(p, id, '2026-12-03', 'odrađeno', SADA)).toThrow(); // četvrtak nije termin
    const obrisan = obrisiTermin(p, id, '2026-12-04');
    expect(() => oznaciIshod(obrisan, id, '2026-12-04', 'odrađeno', SADA)).toThrow();
    const jednom = dodajDogadaj(p, { naziv: 'Zubar', dan: '2026-12-01', sat: '10:00' });
    expect(() => oznaciIshod(jednom, String(jednom.zadnjiId), '2026-12-01', 'odrađeno', SADA)).toThrow();
  });

  it('termin promijenjen samo za sebe ostaje termin stavke i nosi svoj Ishod', () => {
    let [p, id] = saTeretanom();
    p = oznaciIshod(p, id, '2026-12-04', 'odrađeno', SADA);
    p = urediTermin(p, id, '2026-12-04', { naziv: 'Teretana', dan: '2026-12-05', sat: '10:00' });
    expect(oznake(p).slice(0, 3)).toEqual(['02 neoznačeno', '05 odrađeno', '07 neoznačeno']);
    expect(konstantnost(p, SADA)[0].planirano).toBe(13);
    const izdvojen = konstantnost(p, SADA)[0].termini[1].ishodZa!;
    expect(izdvojen).not.toBe(id);
    p = oznaciIshod(p, izdvojen, '2026-12-05', 'propušteno', SADA);
    expect(oznake(p)[1]).toBe('05 propušteno');
  });

  it('na današnjoj crti prošli termin Ponavljajućeg Događaja nosi Ishod, budući i jednokratni ne', () => {
    let [p, id] = saTeretanom();
    p = dodajDogadaj(p, { naziv: 'Zubar', dan: '2026-12-09', sat: '10:00' });
    const prije = crtaDanas(p, '2026-12-09T17:00');
    expect(prije.map((s) => (s.vrsta === 'sada' ? 'sada' : `${s.dogadaj.naziv} ${s.ishod ?? '-'}`))).toEqual([
      'Zubar -',
      'sada',
      'Teretana -',
    ]);
    p = oznaciIshod(p, id, '2026-12-09', 'odrađeno', SADA);
    expect(crtaDanas(p, SADA).map((s) => (s.vrsta === 'sada' ? 'sada' : (s.ishod ?? '-')))).toEqual([
      '-',
      'odrađeno',
      'sada',
    ]);
  });

  it('označeni dani ostaju i kad se promijene dani, sat ili početak ponavljanja', () => {
    let [p, id] = saTeretanom();
    p = oznaciIshod(p, id, '2026-11-30', 'odrađeno', SADA);
    p = oznaciIshod(p, id, '2026-12-02', 'odrađeno', SADA);
    p = oznaciIshod(p, id, '2026-12-04', 'propušteno', SADA);
    // od 9. 12. utorkom i četvrtkom u 20:00, za sve termine
    const promjena = { naziv: 'Teretana', dan: '2026-12-09', sat: '20:00' };
    p = urediSveTermine(p, id, '2026-12-09', { ...promjena, ponavljanje: { vrsta: 'Tjedno', dani: [2, 4] } });
    const [k] = konstantnost(p, SADA);
    // do 9. 12. vrijedi stari raspored (pon/sri/pet), od 9. 12. novi
    expect(k.termini.slice(0, 4).map((t) => `${t.dan.slice(8)} ${t.oznaka}`)).toEqual([
      '02 odrađeno',
      '04 propušteno',
      '07 neoznačeno',
      '10 dolazi',
    ]);
    expect(k.prosliMjesec).toEqual({ odradeno: 1, planirano: 13 });
    // označeni dan koji više nije po pravilu i dalje se može promijeniti
    p = oznaciIshod(p, id, '2026-12-04', 'odrađeno', SADA);
    expect(konstantnost(p, SADA)[0].niz).toBe(3);
    // i kad se početak pomakne kasnije, označeni dani ostaju
    p = urediSveTermine(p, id, '2026-12-10', { ...promjena, dan: '2026-12-12', ponavljanje: { vrsta: 'Dnevno' } });
    expect(konstantnost(p, SADA)[0].odradeno).toBe(2);
    expect(konstantnost(p, SADA)[0].prosliMjesec).toEqual({ odradeno: 1, planirano: 13 });
  });

  it('promjena Događaja čuva Ishode', () => {
    let [p, id] = saTeretanom();
    p = oznaciIshod(p, id, '2026-12-02', 'odrađeno', SADA);
    p = urediDogadaj(p, id, { ...dogadaj(p, id)!, sat: '19:00' });
    expect(dogadaj(p, id)?.ishodi).toEqual({ '2026-12-02': 'odrađeno' });
  });
});

describe('Konstantnost', () => {
  it('broji samo Ponavljajuće stavke', () => {
    let [p] = saTeretanom();
    p = dodajDogadaj(p, { naziv: 'Zubar', dan: '2026-12-01', sat: '10:00' });
    p = dodajObavezu(p, { naziv: 'Pošta', rok: '2026-12-03' });
    expect(konstantnost(p, SADA).map((k) => k.naziv)).toEqual(['Teretana']);
  });

  it('niz: uzastopno odrađeni termini do danas; neoznačeno ga ne prekida, propušteno da', () => {
    let [p, id] = saTeretanom();
    for (const dan of ['2026-11-25', '2026-11-27', '2026-11-30', '2026-12-04', '2026-12-09']) {
      p = oznaciIshod(p, id, dan, 'odrađeno', SADA);
    }
    // 2. 12. i 7. 12. neoznačeni: niz ide preko njih i preko kraja studenog
    expect(konstantnost(p, SADA)[0].niz).toBe(5);
    p = oznaciIshod(p, id, '2026-12-02', 'propušteno', SADA);
    expect(konstantnost(p, SADA)[0].niz).toBe(2);
    p = oznaciIshod(p, id, '2026-12-09', 'propušteno', SADA);
    expect(konstantnost(p, SADA)[0].niz).toBe(0);
  });

  it('usporedba s prošlim Mjesecom', () => {
    let [p, id] = saTeretanom();
    for (const dan of ['2026-11-02', '2026-11-04', '2026-11-06']) p = oznaciIshod(p, id, dan, 'odrađeno', SADA);
    const [k] = konstantnost(p, SADA);
    expect(k.prosliMjesec).toEqual({ odradeno: 3, planirano: 13 }); // studeni: pon/sri/pet od 2. 11.
    const plivanje = dodajDogadaj(podaci, { naziv: 'Plivanje', dan: '2026-12-01', ponavljanje: { vrsta: 'Dnevno' } });
    const [nova] = konstantnost(plivanje, SADA);
    expect(nova.prosliMjesec).toBeUndefined();
    expect(nova.planirano).toBe(31);
  });

  it('obrisani termini se ne planiraju', () => {
    const [p, id] = saTeretanom();
    expect(konstantnost(obrisiTermin(p, id, '2026-12-04'), SADA)[0].planirano).toBe(12);
  });

  it('Ponavljajuća Obaveza napravljena kasno: preskočeni termin je propušten i prekida niz', () => {
    let p = dodajObavezu(podaci, {
      naziv: 'Zalij cvijeće',
      rok: '2026-12-01',
      ponavljanje: { vrsta: 'Tjedno', dani: [2] },
    });
    p = oznaciGotovom(p, String(p.zadnjiId), '2026-12-10T09:00'); // sljedeća tek 15. 12.
    const [k] = konstantnost(p, '2026-12-11T09:00');
    expect(k.termini.map((t) => `${t.dan.slice(8)} ${t.oznaka}`)).toEqual([
      '01 odrađeno',
      '08 propušteno',
      '15 dolazi',
      '22 dolazi',
      '29 dolazi',
    ]);
    expect(k).toMatchObject({ odradeno: 1, planirano: 5, niz: 0 });
  });

  it('Ponavljajuća Obaveza: svaka gotova je odrađen termin, a buduće dolaze', () => {
    let p = dodajObavezu(podaci, {
      naziv: 'Zalij cvijeće',
      rok: '2026-12-01',
      ponavljanje: { vrsta: 'Tjedno', dani: [2] },
    });
    const prva = String(p.zadnjiId);
    p = oznaciGotovom(p, prva, '2026-12-01T09:00'); // stvara sljedeću s rokom 8. 12.
    const [k] = konstantnost(p, SADA);
    expect(k).toMatchObject({ vrsta: 'Obaveza', id: prva, naziv: 'Zalij cvijeće', odradeno: 1, planirano: 5, niz: 1 });
    expect(k.termini.map((t) => `${t.dan.slice(8)} ${t.oznaka}`)).toEqual([
      '01 odrađeno',
      '08 neoznačeno',
      '15 dolazi',
      '22 dolazi',
      '29 dolazi',
    ]);
  });
});

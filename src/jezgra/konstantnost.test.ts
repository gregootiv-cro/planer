import { describe, expect, it } from 'vitest';
import {
  dodajDogadaj,
  dodajObavezu,
  konstantnost,
  noviPodaci,
  obrisiTermin,
  oznaciGotovom,
  oznaciIshod,
  pratiSeKonstantnost,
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

/** Praćena Teretana pon/sri/pet u 18:00 od 2. 11. (prosinac: 2, 4, 7, 9, 11 … 30 = 13 termina). */
function saTeretanom(p: PodaciJezgre = podaci): [PodaciJezgre, string] {
  const s = dodajDogadaj(p, {
    naziv: 'Teretana',
    dan: '2026-11-02',
    sat: '18:00',
    ponavljanje: { vrsta: 'Tjedno', dani: [1, 3, 5] },
    pratiKonstantnost: true,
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

  it('Ishod dobiva samo termin praćenog Događaja, i kad se ne ponavlja', () => {
    const [p, id] = saTeretanom();
    expect(() => oznaciIshod(p, id, '2026-12-03', 'odrađeno', SADA)).toThrow(); // četvrtak nije termin
    const obrisan = obrisiTermin(p, id, '2026-12-04');
    expect(() => oznaciIshod(obrisan, id, '2026-12-04', 'odrađeno', SADA)).toThrow();
    const zubar = dodajDogadaj(p, { naziv: 'Zubar', dan: '2026-12-01', sat: '10:00' });
    expect(() => oznaciIshod(zubar, String(zubar.zadnjiId), '2026-12-01', 'odrađeno', SADA)).toThrow();
    const joga = dodajDogadaj(p, { naziv: 'Joga', dan: '2026-12-01', ponavljanje: { vrsta: 'Dnevno' } });
    expect(() => oznaciIshod(joga, String(joga.zadnjiId), '2026-12-01', 'odrađeno', SADA)).toThrow();
    const padel = dodajDogadaj(p, { naziv: 'Padel', dan: '2026-12-05', sat: '10:00', pratiKonstantnost: true });
    const s = oznaciIshod(padel, String(padel.zadnjiId), '2026-12-05', 'odrađeno', SADA);
    expect(konstantnost(s, SADA).find((k) => k.naziv === 'Padel')).toMatchObject({ odradeno: 1, planirano: 1 });
  });

  it('termin promijenjen samo za sebe ostaje u istom redu i nosi svoj Ishod', () => {
    let [p, id] = saTeretanom();
    p = oznaciIshod(p, id, '2026-12-04', 'odrađeno', SADA);
    const termin = { naziv: 'Teretana', dan: '2026-12-05', sat: '10:00', pratiKonstantnost: true };
    p = urediTermin(p, id, '2026-12-04', termin);
    expect(oznake(p).slice(0, 3)).toEqual(['02 neoznačeno', '05 odrađeno', '07 neoznačeno']);
    expect(konstantnost(p, SADA)[0].planirano).toBe(13);
    const izdvojen = konstantnost(p, SADA)[0].termini[1].ishodZa!;
    expect(izdvojen).not.toBe(id);
    p = oznaciIshod(p, izdvojen, '2026-12-05', 'propušteno', SADA);
    expect(oznake(p)[1]).toBe('05 propušteno');
  });

  it('na današnjoj crti prošli termin praćenog Događaja nosi Ishod, budući i nepraćeni ne', () => {
    let [p, id] = saTeretanom();
    p = dodajDogadaj(p, { naziv: 'Zubar', dan: '2026-12-09', sat: '10:00' }); // nije praćen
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
    const promjena = { naziv: 'Teretana', dan: '2026-12-09', sat: '20:00', pratiKonstantnost: true };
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
  it('broji samo praćene stavke, a one istog naziva skuplja u jedan red', () => {
    let [p, id] = saTeretanom();
    p = dodajDogadaj(p, { naziv: 'Zubar', dan: '2026-12-01', sat: '10:00' });
    p = dodajObavezu(p, { naziv: 'Pošta', rok: '2026-12-03' });
    p = dodajDogadaj(p, { naziv: 'Joga', dan: '2026-12-01', ponavljanje: { vrsta: 'Dnevno' } });
    // dodatna Teretana u subotu i još jedna u srijedu ujutro (dvaput u danu je jedan termin: bitan je dan)
    p = dodajDogadaj(p, { naziv: 'teretana ', dan: '2026-12-05', sat: '10:00', pratiKonstantnost: true });
    p = dodajDogadaj(p, { naziv: 'Teretana', dan: '2026-12-09', sat: '07:00', pratiKonstantnost: true });
    p = oznaciIshod(p, id, '2026-12-09', 'odrađeno', SADA);
    p = oznaciIshod(p, String(p.zadnjiId), '2026-12-09', 'odrađeno', SADA);
    const k = konstantnost(p, SADA);
    expect(k.map((x) => x.naziv)).toEqual(['Teretana']);
    expect(k[0]).toMatchObject({ odradeno: 1, planirano: 14, niz: 1 });
    expect(oznake(p).slice(1, 6)).toEqual([
      '04 neoznačeno',
      '05 neoznačeno',
      '07 neoznačeno',
      '09 odrađeno',
      '11 dolazi',
    ]);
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
    const plivanje = dodajDogadaj(podaci, {
      naziv: 'Plivanje',
      dan: '2026-12-01',
      ponavljanje: { vrsta: 'Dnevno' },
      pratiKonstantnost: true,
    });
    const [nova] = konstantnost(plivanje, SADA);
    expect(nova.prosliMjesec).toBeUndefined();
    expect(nova.planirano).toBe(31);
  });

  it('obrisani termini se ne planiraju', () => {
    const [p, id] = saTeretanom();
    expect(konstantnost(obrisiTermin(p, id, '2026-12-04'), SADA)[0].planirano).toBe(12);
  });

  it('praćena Obaveza: gotova je odrađena, zakašnjela neoznačena, buduća dolazi', () => {
    let p = dodajObavezu(podaci, { naziv: 'Učenje', rok: '2026-12-03', pratiKonstantnost: true });
    const prva = String(p.zadnjiId);
    p = dodajObavezu(p, { naziv: 'Učenje', rok: '2026-12-07', pratiKonstantnost: true });
    p = dodajObavezu(p, { naziv: 'Učenje', rok: '2026-12-12', pratiKonstantnost: true });
    p = dodajObavezu(p, { naziv: 'Učenje', pratiKonstantnost: true }); // bez roka: broji se tek kad je gotova
    const bezRoka = String(p.zadnjiId);
    p = oznaciGotovom(p, prva, '2026-12-03T09:00');
    p = oznaciGotovom(p, bezRoka, '2026-12-08T09:00');
    const [k] = konstantnost(p, SADA);
    expect(k.termini.map((t) => `${t.dan.slice(8)} ${t.oznaka}`)).toEqual([
      '03 odrađeno',
      '07 neoznačeno',
      '08 odrađeno',
      '12 dolazi',
    ]);
    expect(k).toMatchObject({ naziv: 'Učenje', odradeno: 2, planirano: 4, niz: 2 });
  });

  it('sljedeća Ponavljajuća Obaveza ostaje praćena', () => {
    let p = dodajObavezu(podaci, {
      naziv: 'Zalij cvijeće',
      rok: '2026-12-01',
      ponavljanje: { vrsta: 'Tjedno', dani: [2] },
      pratiKonstantnost: true,
    });
    p = oznaciGotovom(p, String(p.zadnjiId), '2026-12-01T09:00');
    // 1. gotova, 8. na čekanju, a 15., 22. i 29. dolaze
    expect(konstantnost(p, SADA)[0]).toMatchObject({ odradeno: 1, planirano: 5 });
  });

  it('Obaveza se broji na dan kad je napravljena', () => {
    let p = dodajObavezu(podaci, { naziv: 'Učenje', rok: '2027-01-05', pratiKonstantnost: true });
    p = oznaciGotovom(p, String(p.zadnjiId), '2026-12-06T20:00'); // napravljena prije roka
    expect(oznake(p)).toEqual(['06 odrađeno']);
  });

  it('prekidač se pri novom upisu postavi kao kod zadnje stavke tog naziva', () => {
    let [p] = saTeretanom();
    expect(pratiSeKonstantnost(p, ' teretana')).toBe(true);
    expect(pratiSeKonstantnost(p, 'Padel')).toBe(false);
    p = dodajObavezu(p, { naziv: 'Teretana', rok: '2026-12-10' }); // zadnja nije praćena
    expect(pratiSeKonstantnost(p, 'Teretana')).toBe(false);
  });
});

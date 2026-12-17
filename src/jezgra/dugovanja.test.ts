import { describe, expect, it } from 'vitest';
import {
  dodajDugovanje,
  dugovanja,
  kategorijeTroskova,
  kategorijeVrste,
  podmiriDugovanje,
  noviPodaci,
  obrisiStavku,
  obrisiDugovanje,
  stanje,
  urediDugovanje,
  vratiDugovanje,
  zapocni,
  type PodaciJezgre,
} from './index';

const podaci = zapocni(noviPodaci(), {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
});

function sDugovanjima() {
  let p = dodajDugovanje(podaci, { smjer: 'Moje', osoba: ' Marko ', iznos: 5_000, opis: 'Koncert' });
  p = dodajDugovanje(p, { smjer: 'Meni', osoba: 'Ana', iznos: 2_000 });
  p = dodajDugovanje(p, { smjer: 'Meni', osoba: 'Ivan', iznos: 10_000 });
  return p;
}

describe('Dugovanja', () => {
  it('na početku nema ničega', () => {
    expect(dugovanja(podaci)).toEqual({ moja: [], meni: [], ukupnoMoja: 0, ukupnoMeni: 0 });
  });

  it('dijele se na moja dugovanja i dugovanja meni, sa zbrojem', () => {
    const d = dugovanja(sDugovanjima());
    expect(d.moja.map((x) => [x.osoba, x.iznos, x.opis])).toEqual([['Marko', 5_000, 'Koncert']]);
    expect(d.meni.map((x) => x.osoba)).toEqual(['Ana', 'Ivan']);
    expect(d.ukupnoMoja).toBe(5_000);
    expect(d.ukupnoMeni).toBe(12_000);
  });

  it('ne mijenjaju Stanja Novčanika', () => {
    expect(stanje(sDugovanjima(), 'Tekući')).toBe(80_000);
  });

  it('uređivanje mijenja iznos, osobu i stranu; vraćeno (obrisano) se može vratiti', () => {
    let p = sDugovanjima();
    const ana = dugovanja(p).meni[0];
    p = urediDugovanje(p, ana.id, { smjer: 'Moje', osoba: 'Ana', iznos: 1_500 });
    expect(dugovanja(p).moja.map((x) => [x.osoba, x.iznos])).toEqual([
      ['Marko', 5_000],
      ['Ana', 1_500],
    ]);
    const marko = dugovanja(p).moja[0];
    const bez = obrisiDugovanje(p, marko.id);
    expect(dugovanja(bez).moja.map((x) => x.osoba)).toEqual(['Ana']);
    expect(dugovanja(vratiDugovanje(bez, marko)).ukupnoMoja).toBe(6_500);
  });

  it('osoba i iznos su obavezni', () => {
    expect(() => dodajDugovanje(podaci, { smjer: 'Moje', osoba: ' ', iznos: 100 })).toThrow('Upiši komu duguješ.');
    expect(() => dodajDugovanje(podaci, { smjer: 'Meni', osoba: ' ', iznos: 100 })).toThrow('Upiši tko ti duguje.');
    expect(() => dodajDugovanje(podaci, { smjer: 'Meni', osoba: 'Ana', iznos: 0 })).toThrow('Upiši iznos.');
  });
});

describe('Podmireno Dugovanje', () => {
  const kada = '2026-12-17T10:00';

  it('moje vraćeno: miče se s popisa i upisuje Trošak u Kategoriji Dugovanja', () => {
    let p = sDugovanjima();
    const marko = dugovanja(p).moja[0];
    p = podmiriDugovanje(p, marko.id, 'Gotovina', kada);
    expect(dugovanja(p).moja).toEqual([]);
    expect(p.stavke.at(-1)).toMatchObject({
      vrsta: 'Trošak',
      iznos: 5_000,
      kategorija: 'dugovanja',
      novcanik: 'Gotovina',
      opis: 'Marko · Koncert',
      kada,
    });
    expect(stanje(p, 'Gotovina')).toBe(5_000 - 5_000);
  });

  it('meni vraćeno: upisuje Prihod u Kategoriji Dugovanja', () => {
    let p = sDugovanjima();
    const ana = dugovanja(p).meni[0];
    p = podmiriDugovanje(p, ana.id, 'Tekući', kada);
    expect(dugovanja(p).meni.map((x) => x.osoba)).toEqual(['Ivan']);
    expect(p.stavke.at(-1)).toMatchObject({
      vrsta: 'Prihod',
      iznos: 2_000,
      kategorija: 'prihod-dugovanja',
      novcanik: 'Tekući',
      opis: 'Ana',
    });
    expect(stanje(p, 'Tekući')).toBe(82_000);
  });

  it('Poništi: Dugovanje se vraća, a upisana Stavka briše', () => {
    const prije = sDugovanjima();
    const ana = dugovanja(prije).meni[0];
    const p = podmiriDugovanje(prije, ana.id, 'Tekući', kada);
    const vraceno = obrisiStavku(vratiDugovanje(p, ana), p.stavke.at(-1)!.id);
    expect(dugovanja(vraceno)).toEqual(dugovanja(prije));
    expect(stanje(vraceno, 'Tekući')).toBe(80_000);
  });

  it('Kategorija Dugovanja postoji i za Troškove i za Prihode', () => {
    expect(kategorijeTroskova(podaci).map((k) => k.naziv)).toContain('Dugovanja');
    expect(kategorijeVrste(podaci, 'Prihod').map((k) => k.naziv)).toEqual(['Plaća', 'Dugovanja', 'Razno']);
  });

  it('ako je korisnik već dodao Kategoriju Dugovanja, koristi se ona (bez dvostruke)', () => {
    // dodana prije nego što je Dugovanja postala početna Kategorija
    const moja = { id: 'k9', naziv: 'Dugovanja', boja: '#000000' };
    let p: PodaciJezgre = { ...podaci, dodaneKategorije: [moja] };
    expect(kategorijeTroskova(p).filter((k) => k.naziv === 'Dugovanja')).toEqual([moja]);
    p = dodajDugovanje(p, { smjer: 'Moje', osoba: 'Marko', iznos: 1_000 });
    p = podmiriDugovanje(p, dugovanja(p).moja[0].id, 'Tekući', kada);
    expect(p.stavke.at(-1)).toMatchObject({ kategorija: moja.id });
  });
});

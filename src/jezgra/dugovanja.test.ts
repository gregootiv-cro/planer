import { describe, expect, it } from 'vitest';
import {
  dodajDugovanje,
  dugovanja,
  noviPodaci,
  obrisiDugovanje,
  stanje,
  urediDugovanje,
  vratiDugovanje,
  zapocni,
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

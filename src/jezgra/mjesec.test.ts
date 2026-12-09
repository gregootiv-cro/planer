import { describe, expect, it } from 'vitest';
import {
  dodajDogadaj,
  dodajObavezu,
  dodajRacun,
  dodajStavku,
  kalendarMjeseca,
  mjesecFinancija,
  noviPodaci,
  obrisiStavku,
  potvrdiPlacu,
  razlikaUskladivanja,
  stanje,
  stavka,
  stavkeMjeseca,
  uskladiNovcanik,
  urediStavku,
  vratiStavku,
  zapocni,
  type PodaciJezgre,
  type PrvoPokretanje,
  type Trosak,
} from './index';

const pocetak: PrvoPokretanje = {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
};

/** Plaće potvrđene 15. 11. i 15. 12.: ovaj Plaćni mjesec je od 15. 12., prošli od 15. 11. do 14. 12. */
function sPlacama(): PodaciJezgre {
  let p = zapocni(noviPodaci(), pocetak, '2026-11-01');
  p = potvrdiPlacu(p, 135_000, '2026-11-15T09:00');
  return potvrdiPlacu(p, 135_000, '2026-12-15T09:00');
}
const DANAS = '2026-12-20';

const trosak = (iznos: number, kategorija: string, kada: string, novcanik: 'Tekući' | 'Gotovina' = 'Tekući') =>
  ({ vrsta: 'Trošak', iznos, kategorija, novcanik, kada }) as const;

describe('Mjesec u Financijama (Plaćni mjesec)', () => {
  function sPrometom(): PodaciJezgre {
    let p = sPlacama();
    p = dodajStavku(p, trosak(4_000, 'hrana', '2026-11-20T12:00'));
    p = dodajStavku(p, { vrsta: 'Prijenos', iznos: 10_000, iz: 'Tekući', u: 'Štedni', kada: '2026-11-21T12:00' });
    p = dodajStavku(p, trosak(1_500, 'hrana', '2026-12-16T12:00'));
    p = dodajStavku(p, trosak(2_500, 'izlasci', '2026-12-18T21:00', 'Gotovina'));
    p = dodajStavku(p, trosak(500, 'hrana', '2026-12-19T08:00', 'Gotovina'));
    p = dodajStavku(p, { vrsta: 'Prijenos', iznos: 5_000, iz: 'Tekući', u: 'Štedni', kada: '2026-12-17T12:00' });
    return dodajStavku(p, { vrsta: 'Prijenos', iznos: 2_000, iz: 'Tekući', u: 'Gotovina', kada: '2026-12-17T13:00' });
  }

  it('zbrojevi ovog Plaćnog mjeseca i usporedba s cijelim prošlim', () => {
    const m = mjesecFinancija(sPrometom(), DANAS);
    expect(m).toMatchObject({
      od: '2026-12-15',
      do: '2027-01-14',
      ocekivanaPlaca: '2027-01-15',
      potroseno: 4_500,
      prihodi: 135_000,
      stednja: 5_000,
      prosli: { od: '2026-11-15', do: '2026-12-14', potroseno: 4_000, prihodi: 135_000, stednja: 10_000 },
    });
  });

  it('plaća koja kasni: prošli traje do dana prije potvrde, a ovaj do danas dok se plaća čeka', () => {
    let p = zapocni(noviPodaci(), pocetak, '2026-11-01');
    p = potvrdiPlacu(p, 135_000, '2026-11-15T09:00');
    expect(mjesecFinancija(p, '2026-12-17')).toMatchObject({ od: '2026-11-15', do: '2026-12-17' }); // plaća kasni
    p = potvrdiPlacu(p, 135_000, '2026-12-18T09:00');
    expect(mjesecFinancija(p, '2026-12-20')).toMatchObject({
      od: '2026-12-18',
      prosli: { od: '2026-11-15', do: '2026-12-17' },
    });
  });

  it('prvi prošli Plaćni mjesec počinje danom prvog pokretanja', () => {
    const p = potvrdiPlacu(zapocni(noviPodaci(), pocetak, '2026-11-01'), 135_000, '2026-11-15T09:00');
    expect(mjesecFinancija(p, '2026-11-20').prosli).toMatchObject({ od: '2026-11-01', do: '2026-11-14' });
  });

  it('prije prve potvrde plaće nema prošlog Plaćnog mjeseca', () => {
    const p = zapocni(noviPodaci(), pocetak, '2026-12-01');
    expect(mjesecFinancija(p, '2026-12-05').prosli).toBeUndefined();
  });

  it('potrošnja po Kategorijama: samo Troškovi ovog Plaćnog mjeseca, od najveće', () => {
    const m = mjesecFinancija(sPrometom(), DANAS);
    expect(m.poKategorijama.map((k) => `${k.kategorija.naziv} ${k.iznos}`)).toEqual(['Izlasci 2500', 'Hrana 2000']);
    // za filtar: Kategorije koje se ovaj Plaćni mjesec pojavljuju (i Prihoda)
    expect(m.kategorije.map((k) => `${k.vrsta} ${k.kategorija.naziv}`)).toEqual([
      'Prihod Plaća',
      'Trošak Hrana',
      'Trošak Izlasci',
    ]);
  });

  it('popis Stavki od najnovije, s filtrom po Kategoriji i po Novčaniku', () => {
    const p = sPrometom();
    const opis = (s: ReturnType<typeof stavkeMjeseca>[number]) =>
      s.vrsta === 'Prijenos' ? `${s.iz}→${s.u} ${s.iznos}` : `${s.kategorija.naziv} ${s.iznos}`;
    expect(stavkeMjeseca(p, DANAS, {}).map(opis)).toEqual([
      'Hrana 500',
      'Izlasci 2500',
      'Tekući→Gotovina 2000',
      'Tekući→Štedni 5000',
      'Hrana 1500',
      'Plaća 135000',
    ]);
    expect(stavkeMjeseca(p, DANAS, { kategorija: 'hrana' }).map(opis)).toEqual(['Hrana 500', 'Hrana 1500']);
    expect(stavkeMjeseca(p, DANAS, { novcanik: 'Gotovina' }).map(opis)).toEqual([
      'Hrana 500',
      'Izlasci 2500',
      'Tekući→Gotovina 2000', // Prijenos pripada i Novčaniku iz kojeg i onom u koji ide
    ]);
    expect(stavkeMjeseca(p, DANAS, { kategorija: 'hrana', novcanik: 'Tekući' }).map(opis)).toEqual(['Hrana 1500']);
  });
});

describe('Usklađivanje', () => {
  const p = zapocni(noviPodaci(), pocetak, '2026-12-01');

  it('manje nego u aplikaciji: Trošak u Kategoriji Razno označen kao usklađivanje', () => {
    const s = uskladiNovcanik(p, 'Gotovina', 3_250, '2026-12-09T10:00');
    expect(stanje(s, 'Gotovina')).toBe(3_250);
    expect(s.stavke.at(-1)).toMatchObject({
      vrsta: 'Trošak',
      iznos: 1_750,
      kategorija: 'razno',
      novcanik: 'Gotovina',
      uskladivanje: true,
    });
  });

  it('više nego u aplikaciji: Prihod u Kategoriji Razno označen kao usklađivanje', () => {
    const s = uskladiNovcanik(p, 'Tekući', 81_000, '2026-12-09T10:00');
    expect(stanje(s, 'Tekući')).toBe(81_000);
    expect(s.stavke.at(-1)).toMatchObject({
      vrsta: 'Prihod',
      iznos: 1_000,
      kategorija: 'prihod-razno',
      uskladivanje: true,
    });
  });

  it('pregled razlike prije usklađivanja', () => {
    expect(razlikaUskladivanja(p, 'Gotovina', 3_250)).toEqual({ vrsta: 'Trošak', iznos: 1_750 });
    expect(razlikaUskladivanja(p, 'Gotovina', 6_000)).toEqual({ vrsta: 'Prihod', iznos: 1_000 });
    expect(razlikaUskladivanja(p, 'Gotovina', 5_000)).toBeUndefined();
  });

  it('isto stanje ne treba usklađivanje; stanje može biti i negativno', () => {
    expect(() => uskladiNovcanik(p, 'Tekući', 80_000, '2026-12-09T10:00')).toThrow('već');
    expect(stanje(uskladiNovcanik(p, 'Tekući', -2_000, '2026-12-09T10:00'), 'Tekući')).toBe(-2_000);
    expect(() => uskladiNovcanik(p, 'Tekući', 10.5, '2026-12-09T10:00')).toThrow();
  });

  it('oznaka usklađivanja ostaje kad se Stavka uredi ili vrati nakon brisanja', () => {
    let s = uskladiNovcanik(p, 'Gotovina', 3_250, '2026-12-09T10:00');
    const id = String(s.zadnjiId);
    const { vrsta, kategorija, novcanik } = stavka(s, id) as Trosak;
    s = urediStavku(s, id, { vrsta, kategorija, novcanik, iznos: 2_000 });
    expect(stavka(s, id)).toMatchObject({ iznos: 2_000, uskladivanje: true });
    const obrisana = stavka(s, id)!;
    s = vratiStavku(obrisiStavku(s, id), obrisana);
    expect(stavka(s, id)).toMatchObject({ uskladivanje: true });
  });
});

describe('Mjesec u Planovima (kalendarski)', () => {
  it('svaki dan kalendarskog Mjeseca s Događajima, Obavezama i Računima', () => {
    let p = sPlacama();
    p = dodajDogadaj(p, {
      naziv: 'Teretana',
      dan: '2026-12-01',
      sat: '18:00',
      ponavljanje: { vrsta: 'Tjedno', dani: [2] },
    });
    p = dodajObavezu(p, { naziv: 'Platiti vrtić', rok: '2026-12-08' });
    p = dodajRacun(p, { naziv: 'Struja', iznos: 4_500, rok: '2026-12-08' });
    p = dodajRacun(p, { naziv: 'Voda', iznos: 2_000, rok: '2027-01-02' }); // sljedeći Mjesec
    const k = kalendarMjeseca(p, DANAS);
    expect(k).toHaveLength(31);
    expect(k[0].dan).toBe('2026-12-01');
    const naziv = (s: (typeof k)[number]['stavke'][number]) =>
      s.vrsta === 'Događaj' ? s.dogadaj.naziv : s.vrsta === 'Obaveza' ? s.obaveza.naziv : s.racun.naziv;
    expect(k[7].stavke.map(naziv)).toEqual(['Teretana', 'Platiti vrtić', 'Struja']);
    expect(k.filter((d) => d.stavke.length).map((d) => d.dan.slice(8))).toEqual(['01', '08', '15', '22', '29']);
    const struja = k[7].stavke[2];
    expect(struja.vrsta === 'Račun' && struja.racun.kasni).toBe(true);
    expect(k[0].danUTjednu).toBe(2); // 1. 12. 2026. je utorak
  });

  it('Ponavljajuća Obaveza koja nije gotova vidi se i na daljnjim terminima Mjeseca', () => {
    const p = dodajObavezu(sPlacama(), {
      naziv: 'Zalij cvijeće',
      rok: '2026-12-22',
      ponavljanje: { vrsta: 'Tjedno', dani: [2] },
    });
    const dani = kalendarMjeseca(p, DANAS)
      .filter((d) => d.stavke.length)
      .map((d) => d.dan.slice(8));
    expect(dani).toEqual(['22', '29']);
  });
});

import { describe, expect, it } from 'vitest';
import {
  danasNovac,
  dodajKategoriju,
  kategorijaPoNazivu,
  dodajTrosak,
  jePostavljeno,
  kategorijeTroskova,
  noviPodaci,
  slobodno,
  stanje,
  zapocni,
  obrisiTrosak,
  trosak,
  urediTrosak,
  vratiTrosak,
  type PrvoPokretanje,
} from './index';

const pocetak: PrvoPokretanje = {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
};

describe('Jezgra', () => {
  it('novi podaci nemaju nijedne Stavke i traže prvo postavljanje', () => {
    expect(noviPodaci().stavke).toEqual([]);
    expect(jePostavljeno(noviPodaci())).toBe(false);
  });

  describe('Početno stanje', () => {
    it('postaje Stanje svakog Novčanika', () => {
      const podaci = zapocni(noviPodaci(), pocetak);
      expect(jePostavljeno(podaci)).toBe(true);
      expect(stanje(podaci, 'Tekući')).toBe(80_000);
      expect(stanje(podaci, 'Gotovina')).toBe(5_000);
      expect(stanje(podaci, 'Štedni')).toBe(200_000);
    });

    it('nije Prihod: ne stvara nijednu Stavku', () => {
      expect(zapocni(noviPodaci(), pocetak).stavke).toEqual([]);
    });

    it('odbija dan plaće izvan 1–31 i plaću bez iznosa', () => {
      const s = (placa: { iznos: number; dan: number }) => () => zapocni(noviPodaci(), { ...pocetak, placa });
      expect(s({ iznos: 135_000, dan: 0 })).toThrow('Dan plaće mora biti od 1 do 31.');
      expect(s({ iznos: 135_000, dan: 32 })).toThrow('Dan plaće mora biti od 1 do 31.');
      expect(s({ iznos: 135_000, dan: 1.5 })).toThrow('Dan plaće mora biti od 1 do 31.');
      expect(s({ iznos: 0, dan: 15 })).toThrow('Upiši iznos plaće.');
    });
  });

  describe('Slobodno', () => {
    it('je Stanje Tekućeg i Gotovine, bez Štednog', () => {
      const podaci = zapocni(noviPodaci(), pocetak);
      expect(slobodno(podaci, '2026-12-07').iznos).toBe(85_000);
    });
  });

  describe('dani do plaće', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // plaća 15. u mjesecu

    it('broje se do dana plaće u ovom mjesecu', () => {
      expect(slobodno(podaci, '2026-12-07')).toMatchObject({ daniDoPlace: 8, datumPlace: '2026-12-15' });
    });

    it('nakon dana plaće broje se do plaće sljedeći mjesec, i preko nove godine', () => {
      expect(slobodno(podaci, '2026-12-20')).toMatchObject({ daniDoPlace: 26, datumPlace: '2027-01-15' });
    });

    it('na dan plaće je 0 dana', () => {
      expect(slobodno(podaci, '2026-12-15')).toMatchObject({ daniDoPlace: 0, datumPlace: '2026-12-15' });
    });

    it('plaća 31. u kraćem mjesecu stiže zadnji dan tog mjeseca', () => {
      const p31 = zapocni(noviPodaci(), { ...pocetak, placa: { iznos: 135_000, dan: 31 } });
      expect(slobodno(p31, '2027-02-10')).toMatchObject({ daniDoPlace: 18, datumPlace: '2027-02-28' });
    });
  });

  describe('iznos po danu', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // Slobodno 850,00 €, plaća 15.

    it('je Slobodno podijeljeno s danima do plaće, zaokruženo naniže na cijele eure', () => {
      // 850 € / 26 dana = 32,69 € → 32 €
      expect(slobodno(podaci, '2026-12-20').poDanu).toBe(3_200);
    });

    it('na dan plaće je cijelo Slobodno', () => {
      expect(slobodno(podaci, '2026-12-15').poDanu).toBe(85_000);
    });
  });

  describe('traka do plaće', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // plaća 15.

    it('pokazuje koliki je dio puta od prošle do sljedeće plaće prošao', () => {
      // 15. 11. → 15. 12. je 30 dana, 7. 12. je prošlo 22
      expect(slobodno(podaci, '2026-12-07').proteklo).toBeCloseTo(22 / 30);
    });

    it('je puna na dan plaće', () => {
      expect(slobodno(podaci, '2026-12-15').proteklo).toBe(1);
    });
  });

  describe('Trošak', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // Tekući 800 €, Gotovina 50 €

    it('postoje početne Kategorije troškova', () => {
      expect(kategorijeTroskova(podaci).map((k) => k.naziv)).toEqual([
        'Hrana', 'Računi', 'Izlasci', 'Auto', 'Kućanstvo', 'Zdravlje', 'Odjeća', 'Pretplate', 'Razno',
      ]);
    });

    it('smanjuje Stanje svog Novčanika i Slobodno', () => {
      const nakon = dodajTrosak(podaci, { iznos: 250, kategorija: 'izlasci', novcanik: 'Tekući', kada: '2026-12-07T21:15' });
      expect(stanje(nakon, 'Tekući')).toBe(79_750);
      expect(stanje(nakon, 'Gotovina')).toBe(5_000);
      expect(slobodno(nakon, '2026-12-07').iznos).toBe(84_750);
    });

    it('može imati Opis; razmaci se uklanjaju, a prazan Opis znači da ga nema', () => {
      const t = { iznos: 1_450, kategorija: 'hrana', novcanik: 'Tekući', kada: '2026-12-07T13:10' } as const;
      let p = dodajTrosak(podaci, { ...t, opis: '  Ručak s kolegama ' });
      p = dodajTrosak(p, { ...t, opis: '   ' });
      p = dodajTrosak(p, t);
      expect(danasNovac(p, '2026-12-07').troskovi.map((x) => x.opis)).toEqual(['Ručak s kolegama', undefined, undefined]);
    });

    it('odbija Opis dulji od 80 znakova', () => {
      const t = { iznos: 1_450, kategorija: 'hrana', novcanik: 'Tekući', kada: '2026-12-07T13:10' } as const;
      expect(() => dodajTrosak(podaci, { ...t, opis: 'a'.repeat(81) })).toThrow('Opis može imati najviše 80 znakova.');
      expect(dodajTrosak(podaci, { ...t, opis: 'a'.repeat(80) }).stavke).toHaveLength(1);
    });

    it('s Gotovine smanjuje Gotovinu, a Tekući ostaje isti', () => {
      const nakon = dodajTrosak(podaci, { iznos: 1_000, kategorija: 'hrana', novcanik: 'Gotovina', kada: '2026-12-07T09:00' });
      expect(stanje(nakon, 'Gotovina')).toBe(4_000);
      expect(stanje(nakon, 'Tekući')).toBe(80_000);
    });

    it('odbija iznos koji nije pozitivan cijeli broj centi i nepoznatu Kategoriju', () => {
      const t = { iznos: 250, kategorija: 'izlasci', novcanik: 'Tekući', kada: '2026-12-07T21:15' } as const;
      expect(() => dodajTrosak(podaci, { ...t, iznos: 0 })).toThrow('Upiši iznos.');
      expect(() => dodajTrosak(podaci, { ...t, iznos: 2.5 })).toThrow('Upiši iznos.');
      expect(() => dodajTrosak(podaci, { ...t, kategorija: 'nepostojeca' })).toThrow('Odaberi Kategoriju.');
    });

    it('Danas u Novcu pokazuje današnje Troškove po vremenu i ukupno potrošeno', () => {
      let p = dodajTrosak(podaci, { iznos: 250, kategorija: 'izlasci', novcanik: 'Tekući', kada: '2026-12-07T21:15' });
      p = dodajTrosak(p, { iznos: 1_299, kategorija: 'hrana', novcanik: 'Gotovina', kada: '2026-12-07T08:05' });
      p = dodajTrosak(p, { iznos: 5_000, kategorija: 'auto', novcanik: 'Tekući', kada: '2026-12-06T18:00' });

      const danas = danasNovac(p, '2026-12-07');
      expect(danas.troskovi.map((t) => [t.kada, t.kategorija.naziv, t.iznos])).toEqual([
        ['2026-12-07T08:05', 'Hrana', 1_299],
        ['2026-12-07T21:15', 'Izlasci', 250],
      ]);
      expect(danas.potroseno).toBe(1_549);
    });
  });

  describe('dodavanje Kategorija', () => {
    const podaci = zapocni(noviPodaci(), pocetak);
    const nazivi = (p: typeof podaci) => kategorijeTroskova(p).map((k) => k.naziv);

    it('nova Kategorija dolazi iza početnih i u nju se može upisati Trošak', () => {
      const p = dodajKategoriju(podaci, { naziv: ' Hobi ', boja: '#ae3ec9' });
      expect(nazivi(p).slice(-2)).toEqual(['Razno', 'Hobi']);

      const hobi = kategorijeTroskova(p).at(-1)!;
      expect(hobi.boja).toBe('#ae3ec9');
      const sTroskom = dodajTrosak(p, { iznos: 900, kategorija: hobi.id, novcanik: 'Tekući', kada: '2026-12-07T18:00' });
      expect(danasNovac(sTroskom, '2026-12-07').troskovi[0].kategorija.naziv).toBe('Hobi');
    });

    it('svaka nova Kategorija ima svoj stalni id', () => {
      const p = dodajKategoriju(dodajKategoriju(podaci, { naziv: 'Hobi', boja: '#ae3ec9' }), { naziv: 'Sport', boja: '#2b8a3e' });
      const ids = kategorijeTroskova(p).map((k) => k.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('odbija Kategoriju bez naziva ili s nazivom koji već postoji', () => {
      expect(() => dodajKategoriju(podaci, { naziv: '  ', boja: '#ae3ec9' })).toThrow('Upiši naziv Kategorije.');
      expect(() => dodajKategoriju(podaci, { naziv: 'hrana', boja: '#ae3ec9' })).toThrow('Kategorija Hrana već postoji.');
      const p = dodajKategoriju(podaci, { naziv: 'Hobi', boja: '#ae3ec9' });
      expect(() => dodajKategoriju(p, { naziv: 'HOBI', boja: '#ae3ec9' })).toThrow('Kategorija Hobi već postoji.');
    });

    it('naziv se sređuje (višestruki razmaci postaju jedan) i nalazi se bez obzira na velika i mala slova', () => {
      const p = dodajKategoriju(podaci, { naziv: '  Ho   bi ', boja: '#ae3ec9' });
      expect(kategorijaPoNazivu(p, 'ho bi')?.naziv).toBe('Ho bi');
      expect(() => dodajKategoriju(p, { naziv: 'HO  BI', boja: '#ae3ec9' })).toThrow('Kategorija Ho bi već postoji.');
      expect(kategorijaPoNazivu(p, 'Sport')).toBeUndefined();
    });

    it('odbija naziv dulji od 20 znakova', () => {
      expect(() => dodajKategoriju(podaci, { naziv: 'a'.repeat(21), boja: '#ae3ec9' })).toThrow(
        'Naziv Kategorije može imati najviše 20 znakova.',
      );
    });
  });

  describe('uređivanje Troška', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // Tekući 800 €, Gotovina 50 €
    const sTroskom = dodajTrosak(podaci, {
      iznos: 1_450, kategorija: 'hrana', novcanik: 'Tekući', kada: '2026-12-07T13:10',
    });
    const id = danasNovac(sTroskom, '2026-12-07').troskovi[0].id;

    it('mijenja iznos, Novčanik, Kategoriju i Opis, a zadržava id i vrijeme', () => {
      const p = urediTrosak(sTroskom, id, { iznos: 2_000, kategorija: 'izlasci', novcanik: 'Gotovina', opis: ' Kino ' });
      const [t] = danasNovac(p, '2026-12-07').troskovi;
      expect(t).toMatchObject({ id, kada: '2026-12-07T13:10', iznos: 2_000, novcanik: 'Gotovina', opis: 'Kino' });
      expect(t.kategorija.naziv).toBe('Izlasci');
      expect(p.stavke).toHaveLength(1);
    });

    it('Trošak prebačen s Tekućeg na Gotovinu vraća novac na Tekući i skida ga s Gotovine', () => {
      expect(stanje(sTroskom, 'Tekući')).toBe(78_550);
      const p = urediTrosak(sTroskom, id, { iznos: 1_450, kategorija: 'hrana', novcanik: 'Gotovina' });
      expect(stanje(p, 'Tekući')).toBe(80_000);
      expect(stanje(p, 'Gotovina')).toBe(3_550);
      expect(slobodno(p, '2026-12-07').iznos).toBe(83_550);
    });

    it('brisanjem Opisa Trošak ostaje bez Opisa', () => {
      const sOpisom = urediTrosak(sTroskom, id, { iznos: 1_450, kategorija: 'hrana', novcanik: 'Tekući', opis: 'Ručak' });
      const bez = urediTrosak(sOpisom, id, { iznos: 1_450, kategorija: 'hrana', novcanik: 'Tekući', opis: '' });
      expect(danasNovac(bez, '2026-12-07').troskovi[0].opis).toBeUndefined();
    });

    it('vrijede ista pravila kao pri dodavanju, a nepostojeći Trošak se ne može urediti', () => {
      const t = { iznos: 1_450, kategorija: 'hrana', novcanik: 'Tekući' } as const;
      expect(() => urediTrosak(sTroskom, id, { ...t, iznos: 0 })).toThrow('Upiši iznos.');
      expect(() => urediTrosak(sTroskom, id, { ...t, kategorija: 'nepostojeca' })).toThrow('Odaberi Kategoriju.');
      expect(() => urediTrosak(sTroskom, id, { ...t, opis: 'a'.repeat(81) })).toThrow('Opis može imati najviše 80 znakova.');
      expect(() => urediTrosak(sTroskom, 'nema', t)).toThrow();
    });
  });

  describe('brisanje Troška', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // Tekući 800 €, Gotovina 50 €
    const sTroskom = dodajTrosak(podaci, {
      iznos: 1_450, kategorija: 'hrana', novcanik: 'Gotovina', kada: '2026-12-07T13:10', opis: 'Ručak',
    });
    const id = danasNovac(sTroskom, '2026-12-07').troskovi[0].id;

    it('obrisani Trošak nestaje, a Stanje Novčanika i Slobodno se vraćaju', () => {
      const p = obrisiTrosak(sTroskom, id);
      expect(danasNovac(p, '2026-12-07').troskovi).toEqual([]);
      expect(stanje(p, 'Gotovina')).toBe(5_000);
      expect(slobodno(p, '2026-12-07').iznos).toBe(85_000);
    });

    it('vraćeni Trošak je isti kao prije brisanja, sa svim učincima', () => {
      const obrisani = trosak(sTroskom, id)!;
      const p = vratiTrosak(obrisiTrosak(sTroskom, id), obrisani);
      expect(danasNovac(p, '2026-12-07')).toEqual(danasNovac(sTroskom, '2026-12-07'));
      expect(stanje(p, 'Gotovina')).toBe(3_550);
    });

    it('novi Trošak nakon brisanja ne dobiva id obrisanog, pa se obrisani može vratiti', () => {
      const obrisani = trosak(sTroskom, id)!;
      let p = obrisiTrosak(sTroskom, id);
      p = dodajTrosak(p, { iznos: 300, kategorija: 'razno', novcanik: 'Tekući', kada: '2026-12-07T14:00' });
      p = vratiTrosak(p, obrisani);
      expect(danasNovac(p, '2026-12-07').troskovi.map((t) => t.iznos)).toEqual([1_450, 300]);
    });

    it('ne briše nepostojeći Trošak i ne vraća Trošak koji već postoji', () => {
      expect(() => obrisiTrosak(sTroskom, 'nema')).toThrow();
      expect(() => vratiTrosak(sTroskom, trosak(sTroskom, id)!)).toThrow();
    });

    it('i vraćeni Trošak mora poštovati pravila', () => {
      const p = obrisiTrosak(sTroskom, id);
      expect(() => vratiTrosak(p, { ...trosak(sTroskom, id)!, iznos: 0 })).toThrow('Upiši iznos.');
    });
  });
});

import { describe, expect, it } from 'vitest';
import {
  danasFinancije,
  dodajKategoriju,
  urediKategoriju,
  zabiljeziIzvoz,
  trebaPodsjetitiNaIzvoz,
  smijeSePreimenovati,
  kategorijaPoNazivu,
  dodajStavku,
  jePostavljeno,
  kategorijeTroskova,
  noviPodaci,
  slobodno,
  stanje,
  zapocni,
  kategorijeVrste,
  obrisiStavku,
  dodajObavezu,
  dodajDogadaj,
  crtaDanas,
  sljedeciDogadajDanas,
  urediDogadaj,
  obrisiDogadaj,
  vratiDogadaj,
  oznaciGotovom,
  urediObavezu,
  obrisiObavezu,
  vratiObavezu,
  ponistiGotovo,
  planoviDanas,
  pregledPlanova,
  pregledFinancija,
  potvrdiPlacu,
  stavka,
  urediStavku,
  vratiStavku,
  type PrvoPokretanje,
  type StavkaZaPrikaz,
} from './index';

/** Naziv Kategorije Troška ili Prihoda (Prijenos je nema). */
const nazivKategorije = (s: StavkaZaPrikaz) => ('kategorija' in s ? s.kategorija.naziv : undefined);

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
        'Hrana',
        'Računi',
        'Izlasci',
        'Auto',
        'Kućanstvo',
        'Zdravlje',
        'Odjeća',
        'Pretplate',
        'Dugovanja',
        'Razno',
      ]);
    });

    it('smanjuje Stanje svog Novčanika i Slobodno', () => {
      const nakon = dodajStavku(podaci, {
        vrsta: 'Trošak',
        iznos: 250,
        kategorija: 'izlasci',
        novcanik: 'Tekući',
        kada: '2026-12-07T21:15',
      });
      expect(stanje(nakon, 'Tekući')).toBe(79_750);
      expect(stanje(nakon, 'Gotovina')).toBe(5_000);
      expect(slobodno(nakon, '2026-12-07').iznos).toBe(84_750);
    });

    it('može imati Opis; razmaci se uklanjaju, a prazan Opis znači da ga nema', () => {
      const t = {
        vrsta: 'Trošak',
        iznos: 1_450,
        kategorija: 'hrana',
        novcanik: 'Tekući',
        kada: '2026-12-07T13:10',
      } as const;
      let p = dodajStavku(podaci, { ...t, opis: '  Ručak s kolegama ' });
      p = dodajStavku(p, { ...t, opis: '   ' });
      p = dodajStavku(p, t);
      expect(danasFinancije(p, '2026-12-07').stavke.map((x) => x.opis)).toEqual([
        'Ručak s kolegama',
        undefined,
        undefined,
      ]);
    });

    it('odbija Opis dulji od 80 znakova', () => {
      const t = {
        vrsta: 'Trošak',
        iznos: 1_450,
        kategorija: 'hrana',
        novcanik: 'Tekući',
        kada: '2026-12-07T13:10',
      } as const;
      expect(() => dodajStavku(podaci, { ...t, opis: 'a'.repeat(81) })).toThrow('Opis može imati najviše 80 znakova.');
      expect(dodajStavku(podaci, { ...t, opis: 'a'.repeat(80) }).stavke).toHaveLength(1);
    });

    it('s Gotovine smanjuje Gotovinu, a Tekući ostaje isti', () => {
      const nakon = dodajStavku(podaci, {
        vrsta: 'Trošak',
        iznos: 1_000,
        kategorija: 'hrana',
        novcanik: 'Gotovina',
        kada: '2026-12-07T09:00',
      });
      expect(stanje(nakon, 'Gotovina')).toBe(4_000);
      expect(stanje(nakon, 'Tekući')).toBe(80_000);
    });

    it('odbija iznos koji nije pozitivan cijeli broj centi i nepoznatu Kategoriju', () => {
      const t = {
        vrsta: 'Trošak',
        iznos: 250,
        kategorija: 'izlasci',
        novcanik: 'Tekući',
        kada: '2026-12-07T21:15',
      } as const;
      expect(() => dodajStavku(podaci, { ...t, iznos: 0 })).toThrow('Upiši iznos.');
      expect(() => dodajStavku(podaci, { ...t, iznos: 2.5 })).toThrow('Upiši iznos.');
      expect(() => dodajStavku(podaci, { ...t, kategorija: 'nepostojeca' })).toThrow('Odaberi Kategoriju.');
    });

    it('Današnje Financije pokazuju današnje Troškove po vremenu i ukupno potrošeno', () => {
      let p = dodajStavku(podaci, {
        vrsta: 'Trošak',
        iznos: 250,
        kategorija: 'izlasci',
        novcanik: 'Tekući',
        kada: '2026-12-07T21:15',
      });
      p = dodajStavku(p, {
        vrsta: 'Trošak',
        iznos: 1_299,
        kategorija: 'hrana',
        novcanik: 'Gotovina',
        kada: '2026-12-07T08:05',
      });
      p = dodajStavku(p, {
        vrsta: 'Trošak',
        iznos: 5_000,
        kategorija: 'auto',
        novcanik: 'Tekući',
        kada: '2026-12-06T18:00',
      });

      const danas = danasFinancije(p, '2026-12-07');
      expect(danas.stavke.map((t) => [t.kada, nazivKategorije(t), t.iznos])).toEqual([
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
      const sTroskom = dodajStavku(p, {
        vrsta: 'Trošak',
        iznos: 900,
        kategorija: hobi.id,
        novcanik: 'Tekući',
        kada: '2026-12-07T18:00',
      });
      expect(nazivKategorije(danasFinancije(sTroskom, '2026-12-07').stavke[0])).toBe('Hobi');
    });

    it('svaka nova Kategorija ima svoj stalni id', () => {
      const p = dodajKategoriju(dodajKategoriju(podaci, { naziv: 'Hobi', boja: '#ae3ec9' }), {
        naziv: 'Sport',
        boja: '#2b8a3e',
      });
      const ids = kategorijeTroskova(p).map((k) => k.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('odbija Kategoriju bez naziva ili s nazivom koji već postoji', () => {
      expect(() => dodajKategoriju(podaci, { naziv: '  ', boja: '#ae3ec9' })).toThrow('Upiši naziv Kategorije.');
      expect(() => dodajKategoriju(podaci, { naziv: 'hrana', boja: '#ae3ec9' })).toThrow(
        'Kategorija Hrana već postoji.',
      );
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

  describe('uređivanje Kategorija', () => {
    const podaci = zapocni(noviPodaci(), pocetak);
    const hrana = (p: typeof podaci) => kategorijeTroskova(p).find((k) => k.id === 'hrana')!;

    it('preimenovana i obojena Kategorija zadržava svoje Stavke i mjesto u popisu', () => {
      const sTroskom = dodajStavku(podaci, {
        vrsta: 'Trošak',
        iznos: 500,
        kategorija: 'hrana',
        novcanik: 'Tekući',
        kada: '2026-12-07T12:00',
      });
      const p = urediKategoriju(sTroskom, 'hrana', { naziv: '  Namirnice ', boja: '#37b24d' });
      expect(hrana(p)).toEqual({ id: 'hrana', naziv: 'Namirnice', boja: '#37b24d' });
      expect(kategorijeTroskova(p).map((k) => k.id)).toEqual(kategorijeTroskova(podaci).map((k) => k.id));
      expect(nazivKategorije(danasFinancije(p, '2026-12-07').stavke[0])).toBe('Namirnice');
      expect(stanje(p, 'Tekući')).toBe(stanje(sTroskom, 'Tekući'));
    });

    it('i dodana Kategorija se može preimenovati', () => {
      const p = dodajKategoriju(podaci, { naziv: 'Hobi', boja: '#ae3ec9' });
      const { id } = kategorijaPoNazivu(p, 'Hobi')!;
      const uredjeno = urediKategoriju(p, id, { naziv: 'Sport', boja: '#1c7ed6' });
      expect(kategorijeTroskova(uredjeno).at(-1)).toEqual({ id, naziv: 'Sport', boja: '#1c7ed6' });
    });

    it('naziv mora biti upisan i ne smije biti tuđi; vlastiti naziv drukčijim slovima je u redu', () => {
      expect(() => urediKategoriju(podaci, 'hrana', { naziv: ' ', boja: '#000' })).toThrow('Upiši naziv Kategorije.');
      expect(() => urediKategoriju(podaci, 'hrana', { naziv: 'auto', boja: '#000' })).toThrow(
        'Kategorija Auto već postoji.',
      );
      expect(hrana(urediKategoriju(podaci, 'hrana', { naziv: 'HRANA', boja: '#000' })).naziv).toBe('HRANA');
    });

    it('Razno, Računi i Pretplate zadržavaju naziv (pune se same), ali im se može promijeniti boja', () => {
      expect(() => urediKategoriju(podaci, 'razno', { naziv: 'Ostalo', boja: '#868e96' })).toThrow(
        'Razno se ne može preimenovati.',
      );
      expect(() => urediKategoriju(podaci, 'racuni', { naziv: 'Struja', boja: '#000' })).toThrow(
        'Računi se ne može preimenovati.',
      );
      expect(smijeSePreimenovati('pretplate')).toBe(false);
      expect(smijeSePreimenovati('hrana')).toBe(true);
      const p = urediKategoriju(podaci, 'razno', { naziv: 'Razno', boja: '#000000' });
      expect(kategorijaPoNazivu(p, 'Razno')?.boja).toBe('#000000');
    });

    it('nepostojeća Kategorija je greška', () => {
      expect(() => urediKategoriju(podaci, 'nema', { naziv: 'X', boja: '#000' })).toThrow(
        'Kategorija nema ne postoji.',
      );
    });
  });

  describe('podsjetnik na izvoz', () => {
    const podaci = zapocni(noviPodaci(), pocetak, '2026-12-01');

    it('prvih 7 dana od početka ne podsjeća; poslije, dok nema izvoza, podsjeća', () => {
      expect(trebaPodsjetitiNaIzvoz(podaci, '2026-12-08')).toBe(false);
      expect(trebaPodsjetitiNaIzvoz(podaci, '2026-12-09')).toBe(true);
    });

    it('podsjeća kad je zadnji izvoz stariji od 7 dana', () => {
      const p = zabiljeziIzvoz(podaci, '2026-12-09T20:15');
      expect(p.zadnjiIzvoz).toBe('2026-12-09T20:15');
      expect(trebaPodsjetitiNaIzvoz(p, '2026-12-16')).toBe(false);
      expect(trebaPodsjetitiNaIzvoz(p, '2026-12-17')).toBe(true);
    });
  });

  describe('uređivanje Troška', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // Tekući 800 €, Gotovina 50 €
    const sTroskom = dodajStavku(podaci, {
      vrsta: 'Trošak',
      iznos: 1_450,
      kategorija: 'hrana',
      novcanik: 'Tekući',
      kada: '2026-12-07T13:10',
    });
    const id = danasFinancije(sTroskom, '2026-12-07').stavke[0].id;

    it('mijenja iznos, Novčanik, Kategoriju i Opis, a zadržava id i vrijeme', () => {
      const p = urediStavku(sTroskom, id, {
        vrsta: 'Trošak',
        iznos: 2_000,
        kategorija: 'izlasci',
        novcanik: 'Gotovina',
        opis: ' Kino ',
      });
      const [t] = danasFinancije(p, '2026-12-07').stavke;
      expect(t).toMatchObject({ id, kada: '2026-12-07T13:10', iznos: 2_000, novcanik: 'Gotovina', opis: 'Kino' });
      expect(nazivKategorije(t)).toBe('Izlasci');
      expect(p.stavke).toHaveLength(1);
    });

    it('Trošak prebačen s Tekućeg na Gotovinu vraća novac na Tekući i skida ga s Gotovine', () => {
      expect(stanje(sTroskom, 'Tekući')).toBe(78_550);
      const p = urediStavku(sTroskom, id, { vrsta: 'Trošak', iznos: 1_450, kategorija: 'hrana', novcanik: 'Gotovina' });
      expect(stanje(p, 'Tekući')).toBe(80_000);
      expect(stanje(p, 'Gotovina')).toBe(3_550);
      expect(slobodno(p, '2026-12-07').iznos).toBe(83_550);
    });

    it('brisanjem Opisa Trošak ostaje bez Opisa', () => {
      const sOpisom = urediStavku(sTroskom, id, {
        vrsta: 'Trošak',
        iznos: 1_450,
        kategorija: 'hrana',
        novcanik: 'Tekući',
        opis: 'Ručak',
      });
      const bez = urediStavku(sOpisom, id, {
        vrsta: 'Trošak',
        iznos: 1_450,
        kategorija: 'hrana',
        novcanik: 'Tekući',
        opis: '',
      });
      expect(danasFinancije(bez, '2026-12-07').stavke[0].opis).toBeUndefined();
    });

    it('vrijede ista pravila kao pri dodavanju, a nepostojeći Trošak se ne može urediti', () => {
      const t = { vrsta: 'Trošak', iznos: 1_450, kategorija: 'hrana', novcanik: 'Tekući' } as const;
      expect(() => urediStavku(sTroskom, id, { ...t, iznos: 0 })).toThrow('Upiši iznos.');
      expect(() => urediStavku(sTroskom, id, { ...t, kategorija: 'nepostojeca' })).toThrow('Odaberi Kategoriju.');
      expect(() => urediStavku(sTroskom, id, { ...t, opis: 'a'.repeat(81) })).toThrow(
        'Opis može imati najviše 80 znakova.',
      );
      expect(() => urediStavku(sTroskom, 'nema', t)).toThrow();
    });
  });

  describe('brisanje Troška', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // Tekući 800 €, Gotovina 50 €
    const sTroskom = dodajStavku(podaci, {
      vrsta: 'Trošak',
      iznos: 1_450,
      kategorija: 'hrana',
      novcanik: 'Gotovina',
      kada: '2026-12-07T13:10',
      opis: 'Ručak',
    });
    const id = danasFinancije(sTroskom, '2026-12-07').stavke[0].id;

    it('obrisani Trošak nestaje, a Stanje Novčanika i Slobodno se vraćaju', () => {
      const p = obrisiStavku(sTroskom, id);
      expect(danasFinancije(p, '2026-12-07').stavke).toEqual([]);
      expect(stanje(p, 'Gotovina')).toBe(5_000);
      expect(slobodno(p, '2026-12-07').iznos).toBe(85_000);
    });

    it('vraćeni Trošak je isti kao prije brisanja, sa svim učincima', () => {
      const obrisani = stavka(sTroskom, id)!;
      const p = vratiStavku(obrisiStavku(sTroskom, id), obrisani);
      expect(danasFinancije(p, '2026-12-07')).toEqual(danasFinancije(sTroskom, '2026-12-07'));
      expect(stanje(p, 'Gotovina')).toBe(3_550);
    });

    it('novi Trošak nakon brisanja ne dobiva id obrisanog, pa se obrisani može vratiti', () => {
      const obrisani = stavka(sTroskom, id)!;
      let p = obrisiStavku(sTroskom, id);
      p = dodajStavku(p, {
        vrsta: 'Trošak',
        iznos: 300,
        kategorija: 'razno',
        novcanik: 'Tekući',
        kada: '2026-12-07T14:00',
      });
      p = vratiStavku(p, obrisani);
      expect(danasFinancije(p, '2026-12-07').stavke.map((t) => t.iznos)).toEqual([1_450, 300]);
    });

    it('ne briše nepostojeći Trošak i ne vraća Trošak koji već postoji', () => {
      expect(() => obrisiStavku(sTroskom, 'nema')).toThrow();
      expect(() => vratiStavku(sTroskom, stavka(sTroskom, id)!)).toThrow();
    });

    it('i vraćeni Trošak mora poštovati pravila', () => {
      const p = obrisiStavku(sTroskom, id);
      expect(() => vratiStavku(p, { ...stavka(sTroskom, id)!, iznos: 0 })).toThrow('Upiši iznos.');
    });
  });

  describe('Prihod', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // Tekući 800 €, Gotovina 50 €, Štedni 2.000 €

    it('Kategorije prihoda su Plaća, Dugovanja i Razno', () => {
      expect(kategorijeVrste(podaci, 'Prihod').map((k) => k.naziv)).toEqual(['Plaća', 'Dugovanja', 'Razno']);
    });

    it('povećava Stanje odabranog Novčanika i Slobodno', () => {
      const p = dodajStavku(podaci, {
        vrsta: 'Prihod',
        iznos: 10_000,
        kategorija: 'prihod-razno',
        novcanik: 'Gotovina',
        kada: '2026-12-07T10:00',
      });
      expect(stanje(p, 'Gotovina')).toBe(15_000);
      expect(stanje(p, 'Tekući')).toBe(80_000);
      expect(slobodno(p, '2026-12-07').iznos).toBe(95_000);
    });

    it('Prihod u Štedni ne mijenja Slobodno', () => {
      const p = dodajStavku(podaci, {
        vrsta: 'Prihod',
        iznos: 10_000,
        kategorija: 'prihod-razno',
        novcanik: 'Štedni',
        kada: '2026-12-07T10:00',
      });
      expect(stanje(p, 'Štedni')).toBe(210_000);
      expect(slobodno(p, '2026-12-07').iznos).toBe(85_000);
    });

    it('prima samo Kategorije prihoda, a vrijede ista pravila za iznos i Opis', () => {
      const t = {
        vrsta: 'Prihod',
        iznos: 10_000,
        kategorija: 'prihod-placa',
        novcanik: 'Tekući',
        kada: '2026-12-07T10:00',
      } as const;
      expect(() => dodajStavku(podaci, { ...t, kategorija: 'hrana' })).toThrow('Odaberi Kategoriju.');
      expect(() => dodajStavku(podaci, { ...t, iznos: 0 })).toThrow('Upiši iznos.');
      expect(() => dodajStavku(podaci, { ...t, opis: 'a'.repeat(81) })).toThrow('Opis može imati najviše 80 znakova.');
    });

    it('Trošak ne prima Kategoriju prihoda', () => {
      expect(() =>
        dodajStavku(podaci, {
          vrsta: 'Trošak',
          iznos: 100,
          kategorija: 'prihod-placa',
          novcanik: 'Tekući',
          kada: '2026-12-07T10:00',
        }),
      ).toThrow('Odaberi Kategoriju.');
    });

    it('može se urediti, obrisati i vratiti', () => {
      let p = dodajStavku(podaci, {
        vrsta: 'Prihod',
        iznos: 10_000,
        kategorija: 'prihod-razno',
        novcanik: 'Tekući',
        kada: '2026-12-07T10:00',
      });
      const id = p.stavke[0].id;
      p = urediStavku(p, id, {
        vrsta: 'Prihod',
        iznos: 20_000,
        kategorija: 'prihod-placa',
        novcanik: 'Gotovina',
        opis: 'Honorar',
      });
      expect(stavka(p, id)).toMatchObject({
        vrsta: 'Prihod',
        iznos: 20_000,
        kategorija: 'prihod-placa',
        novcanik: 'Gotovina',
        opis: 'Honorar',
        kada: '2026-12-07T10:00',
      });
      expect(stanje(p, 'Gotovina')).toBe(25_000);
      const obrisani = stavka(p, id)!;
      const bez = obrisiStavku(p, id);
      expect(stanje(bez, 'Gotovina')).toBe(5_000);
      expect(stanje(vratiStavku(bez, obrisani), 'Gotovina')).toBe(25_000);
    });

    it('uređivanje ne mijenja vrstu Stavke', () => {
      const p = dodajStavku(podaci, {
        vrsta: 'Prihod',
        iznos: 10_000,
        kategorija: 'prihod-razno',
        novcanik: 'Tekući',
        kada: '2026-12-07T10:00',
      });
      expect(() =>
        urediStavku(p, p.stavke[0].id, { vrsta: 'Trošak', iznos: 100, kategorija: 'hrana', novcanik: 'Tekući' }),
      ).toThrow();
    });
  });

  describe('Prijenos', () => {
    const podaci = zapocni(noviPodaci(), pocetak); // Tekući 800 €, Gotovina 50 €, Štedni 2.000 €
    const prijenos = { vrsta: 'Prijenos', iznos: 20_000, iz: 'Tekući', u: 'Štedni', kada: '2026-12-07T11:00' } as const;

    it('smanjuje jedan, a povećava drugi Novčanik', () => {
      const p = dodajStavku(podaci, prijenos);
      expect(stanje(p, 'Tekući')).toBe(60_000);
      expect(stanje(p, 'Štedni')).toBe(220_000);
      expect(stanje(p, 'Gotovina')).toBe(5_000);
    });

    it('Prijenos u Štedni smanjuje Slobodno, a između Tekućeg i Gotovine ga ne mijenja', () => {
      expect(slobodno(dodajStavku(podaci, prijenos), '2026-12-07').iznos).toBe(65_000);
      const podizanje = dodajStavku(podaci, { ...prijenos, u: 'Gotovina' });
      expect(slobodno(podizanje, '2026-12-07').iznos).toBe(85_000);
      const izStednje = dodajStavku(podaci, { ...prijenos, iz: 'Štedni', u: 'Tekući' });
      expect(slobodno(izStednje, '2026-12-07').iznos).toBe(105_000);
    });

    it('nije ni Trošak ni Prihod: ne ulazi u potrošeno', () => {
      const p = dodajStavku(podaci, prijenos);
      expect(danasFinancije(p, '2026-12-07').potroseno).toBe(0);
    });

    it('Prijenos u Štedni je Štednja, ostali Prijenosi nisu', () => {
      let p = dodajStavku(podaci, prijenos);
      p = dodajStavku(p, { ...prijenos, u: 'Gotovina', kada: '2026-12-07T12:00' });
      const [stednja, podizanje] = danasFinancije(p, '2026-12-07').stavke;
      expect(stednja).toMatchObject({ vrsta: 'Prijenos', stednja: true });
      expect(podizanje).toMatchObject({ vrsta: 'Prijenos', stednja: false });
    });

    it('odbija Prijenos u isti Novčanik i iznos koji nije pozitivan', () => {
      expect(() => dodajStavku(podaci, { ...prijenos, u: 'Tekući' })).toThrow('Odaberi dva različita Novčanika.');
      expect(() => dodajStavku(podaci, { ...prijenos, iznos: 0 })).toThrow('Upiši iznos.');
    });

    it('može se urediti uz ista pravila', () => {
      const p = dodajStavku(podaci, prijenos);
      const id = p.stavke[0].id;
      const uredjen = urediStavku(p, id, {
        vrsta: 'Prijenos',
        iznos: 1_000,
        iz: 'Tekući',
        u: 'Gotovina',
        opis: 'Bankomat',
      });
      expect(stavka(uredjen, id)).toMatchObject({
        iznos: 1_000,
        u: 'Gotovina',
        opis: 'Bankomat',
        kada: '2026-12-07T11:00',
      });
      expect(stanje(uredjen, 'Štedni')).toBe(200_000);
      expect(() => urediStavku(p, id, { vrsta: 'Prijenos', iznos: 1_000, iz: 'Gotovina', u: 'Gotovina' })).toThrow(
        'Odaberi dva različita Novčanika.',
      );
    });
  });

  it('Današnje Financije pokazuju Troškove, Prihode i Prijenose zajedno po vremenu', () => {
    let p = zapocni(noviPodaci(), pocetak);
    p = dodajStavku(p, {
      vrsta: 'Trošak',
      iznos: 250,
      kategorija: 'izlasci',
      novcanik: 'Tekući',
      kada: '2026-12-07T21:15',
    });
    p = dodajStavku(p, {
      vrsta: 'Prihod',
      iznos: 5_000,
      kategorija: 'prihod-razno',
      novcanik: 'Gotovina',
      kada: '2026-12-07T09:00',
    });
    p = dodajStavku(p, { vrsta: 'Prijenos', iznos: 10_000, iz: 'Tekući', u: 'Štedni', kada: '2026-12-07T12:00' });
    const danas = danasFinancije(p, '2026-12-07');
    expect(danas.stavke.map((s) => s.vrsta)).toEqual(['Prihod', 'Prijenos', 'Trošak']);
    expect(danas.potroseno).toBe(250);
  });

  describe('Pregled', () => {
    // Utorak 8. 12. 2026; plaća stiže 15., pa Plaćni mjesec traje od 15. 11.
    const danas = '2026-12-08';
    const trosak = (iznos: number, kada: string) =>
      ({ vrsta: 'Trošak', iznos, kategorija: 'hrana', novcanik: 'Tekući', kada }) as const;
    const saStavkama = (...stavke: Parameters<typeof dodajStavku>[1][]) =>
      stavke.reduce(dodajStavku, zapocni(noviPodaci(), pocetak));

    it('Danas: potrošeno, prihodi i Štednja samo od danas; Prijenos nije ni potrošeno ni prihod', () => {
      const p = saStavkama(
        trosak(1_200, '2026-12-08T09:00'),
        trosak(5_000, '2026-12-07T09:00'),
        { vrsta: 'Prihod', iznos: 10_000, kategorija: 'prihod-razno', novcanik: 'Gotovina', kada: '2026-12-08T10:00' },
        { vrsta: 'Prijenos', iznos: 20_000, iz: 'Tekući', u: 'Štedni', kada: '2026-12-08T11:00' },
        { vrsta: 'Prijenos', iznos: 3_000, iz: 'Tekući', u: 'Gotovina', kada: '2026-12-08T12:00' },
      );
      expect(pregledFinancija(p, danas, 'Danas')).toEqual({
        slobodno: 68_800, // 850 € − 62 € + 100 € − 200 € u Štedni
        potroseno: 1_200,
        prihodi: 10_000,
        stednja: 20_000,
      });
    });

    describe('razdoblja (potrošeno)', () => {
      const p = saStavkama(
        trosak(1, '2025-12-31T12:00'),
        trosak(10, '2026-01-01T08:00'),
        trosak(20, '2026-11-14T12:00'), // dan prije prošle plaće
        trosak(40, '2026-11-15T12:00'), // dan prošle plaće
        trosak(80, '2026-12-06T12:00'), // nedjelja
        trosak(160, '2026-12-07T12:00'), // ponedjeljak
        trosak(320, '2026-12-08T12:00'),
      );
      const potroseno = (razdoblje: Parameters<typeof pregledFinancija>[2], dan = danas) =>
        pregledFinancija(p, dan, razdoblje).potroseno;

      it('Tjedan počinje u ponedjeljak', () => {
        expect(potroseno('Tjedan')).toBe(480);
        expect(potroseno('Tjedan', '2026-12-06')).toBe(80);
      });

      it('Mjesec je Plaćni mjesec: od potvrđene plaće (15. 11.), ne od 1. u mjesecu', () => {
        const sPlacom = potvrdiPlacu(p, 135_000, '2026-11-15T08:00');
        expect(pregledFinancija(sPlacom, danas, 'Mjesec').potroseno).toBe(600);
        // dok nova plaća nije potvrđena, prethodni Plaćni mjesec traje dalje
        expect(pregledFinancija(sPlacom, '2026-12-16', 'Mjesec').potroseno).toBe(600);
      });

      it('Godina je kalendarska: od 1. siječnja', () => {
        expect(potroseno('Godina')).toBe(630);
      });
    });
  });

  describe('Obaveze', () => {
    const danas = '2026-12-08';
    const podaci = zapocni(noviPodaci(), pocetak);
    const nazivi = (o: readonly { naziv: string }[]) => o.map((x) => x.naziv);

    it('Obaveza s rokom danas ili ranije je u „Za napraviti“, kasnija nije', () => {
      const p = [
        { naziv: 'Platiti vrtić', rok: '2026-12-08' },
        { naziv: 'Vratiti knjigu', rok: '2026-12-10' },
      ].reduce(dodajObavezu, podaci);
      expect(nazivi(planoviDanas(p, danas).zaNapraviti)).toEqual(['Platiti vrtić']);
      expect(planoviDanas(p, danas).sljedeciDani).toMatchObject([
        { dan: '2026-12-10', stavke: [{ obaveza: { naziv: 'Vratiti knjigu' } }] },
      ]);
      expect(planoviDanas(p, danas)).toMatchObject({ gotovo: 0, kasni: 0 });
      expect(nazivi(planoviDanas(p, '2026-12-10').zaNapraviti)).toEqual(['Platiti vrtić', 'Vratiti knjigu']);
    });

    it('zakašnjela Obaveza kasni i ostaje u „Za napraviti“ dok se ne riješi', () => {
      const p = dodajObavezu(podaci, { naziv: 'Platiti vrtić', rok: '2026-12-05' });
      const [o] = planoviDanas(p, danas).zaNapraviti;
      expect(o).toMatchObject({ naziv: 'Platiti vrtić', kasni: true });
      expect(planoviDanas(p, '2027-01-20').zaNapraviti).toHaveLength(1);
      expect(planoviDanas(p, '2026-12-05').zaNapraviti[0].kasni).toBe(false); // na dan roka ne kasni
      expect(planoviDanas(p, danas).kasni).toBe(1);
    });

    it('kvačica označava gotovo (danas ostaje vidljiva) i može se poništiti', () => {
      const p = dodajObavezu(podaci, { naziv: 'Platiti vrtić', rok: '2026-12-05' });
      const id = planoviDanas(p, danas).zaNapraviti[0].id;

      const gotova = oznaciGotovom(p, id, '2026-12-08T09:30');
      expect(planoviDanas(gotova, danas).zaNapraviti[0]).toMatchObject({ gotova: '2026-12-08T09:30', kasni: false });
      expect(planoviDanas(gotova, danas)).toMatchObject({ gotovo: 1, kasni: 0 });
      expect(planoviDanas(gotova, '2026-12-09').zaNapraviti).toEqual([]); // sutra je više nema

      const vracena = ponistiGotovo(gotova, id);
      expect(planoviDanas(vracena, danas).zaNapraviti[0]).toMatchObject({ kasni: true });
      expect(planoviDanas(vracena, danas).zaNapraviti[0].gotova).toBeUndefined();
    });

    it('Obaveza može biti bez roka; tada nikad ne kasni', () => {
      const p = dodajObavezu(podaci, { naziv: 'Odnijeti jaknu na čišćenje' });
      expect(planoviDanas(p, danas)).toMatchObject({ zaNapraviti: [], sljedeciDani: [], kasnije: [] });
      expect(planoviDanas(p, '2027-06-01').bezRoka).toMatchObject([
        { naziv: 'Odnijeti jaknu na čišćenje', kasni: false },
      ]);
    });

    it('Pregled: koliko je Obaveza gotovo u razdoblju i koliko ih sada kasni', () => {
      let p = [
        { naziv: 'Platiti vrtić', rok: '2026-11-19' },
        { naziv: 'Vratiti knjigu', rok: '2026-12-07' },
        { naziv: 'Kupiti poklon', rok: '2026-12-08' },
        { naziv: 'Nazvati mamu' },
      ].reduce(dodajObavezu, podaci);
      const id = (naziv: string) => p.obaveze!.find((o) => o.naziv === naziv)!.id;
      p = oznaciGotovom(p, id('Platiti vrtić'), '2026-11-20T18:00'); // u Plaćnom mjesecu, ali ne u prosincu
      p = oznaciGotovom(p, id('Nazvati mamu'), '2026-12-08T09:00');

      expect(pregledPlanova(p, danas, 'Danas')).toEqual({ gotovo: 1, kasni: 1 });
      expect(pregledPlanova(p, danas, 'Tjedan')).toEqual({ gotovo: 1, kasni: 1 });
      expect(pregledPlanova(p, danas, 'Mjesec')).toEqual({ gotovo: 1, kasni: 1 }); // Mjesec za plan je kalendarski
      expect(pregledPlanova(p, danas, 'Godina')).toEqual({ gotovo: 2, kasni: 1 });
    });

    it('Obaveza se može urediti (naziv i rok), a gotovost ostaje', () => {
      let p = dodajObavezu(podaci, { naziv: 'Platiti vrtić', rok: '2026-12-08' });
      const id = p.obaveze![0].id;
      p = oznaciGotovom(p, id, '2026-12-08T09:00');
      p = urediObavezu(p, id, { naziv: 'Platiti vrtić za siječanj', rok: '2026-12-08' });
      expect(planoviDanas(p, danas).zaNapraviti).toMatchObject([
        { naziv: 'Platiti vrtić za siječanj', gotova: '2026-12-08T09:00' },
      ]);

      p = urediObavezu(p, id, { naziv: 'Platiti vrtić za siječanj' }); // makni rok
      expect(planoviDanas(p, danas).bezRoka).toHaveLength(1);
      expect(() => urediObavezu(p, id, { naziv: ' ' })).toThrow('Upiši naziv Obaveze.');
    });

    it('obrisana Obaveza nestaje, a Poništi je vraća točno kakva je bila', () => {
      let p = dodajObavezu(podaci, { naziv: 'Platiti vrtić', rok: '2026-12-05' });
      const obrisana = p.obaveze![0];
      p = obrisiObavezu(p, obrisana.id);
      expect(planoviDanas(p, danas).zaNapraviti).toEqual([]);
      p = vratiObavezu(p, obrisana);
      expect(p.obaveze).toEqual([obrisana]);
    });

    it('Poništi iz popisa (s izračunatim „kasni“) sprema samo Obavezu', () => {
      let p = dodajObavezu(podaci, { naziv: 'Platiti vrtić', rok: '2026-12-05' });
      const izPopisa = planoviDanas(p, danas).zaNapraviti[0];
      expect(izPopisa.kasni).toBe(true);
      p = vratiObavezu(obrisiObavezu(p, izPopisa.id), izPopisa);
      expect(p.obaveze).toEqual([{ id: izPopisa.id, naziv: 'Platiti vrtić', rok: '2026-12-05' }]);
    });

    it('naziv je obavezan, sređen i najviše 60 znakova', () => {
      expect(() => dodajObavezu(podaci, { naziv: '   ' })).toThrow('Upiši naziv Obaveze.');
      expect(() => dodajObavezu(podaci, { naziv: 'a'.repeat(61) })).toThrow(
        'Naziv Obaveze može imati najviše 60 znakova.',
      );
      expect(nazivi(planoviDanas(dodajObavezu(podaci, { naziv: '  Nazvati   mamu ' }), danas).bezRoka)).toEqual([
        'Nazvati mamu',
      ]);
    });
  });

  describe('Događaji', () => {
    const podaci = zapocni(noviPodaci(), pocetak);
    const opisCrte = (p: typeof podaci, sada: string) =>
      crtaDanas(p, sada).map((x) =>
        x.vrsta === 'sada' ? 'sada' : `${x.dogadaj.sat ?? 'cijeli dan'} ${x.dogadaj.naziv}`,
      );

    it('Događaj je na svom danu i satu; „sada“ je između prošlih i budućih', () => {
      const p = [
        { naziv: 'Padel', dan: '2026-12-08', sat: '18:00' },
        { naziv: 'Sastanak', dan: '2026-12-08', sat: '09:30' },
        { naziv: 'Rođendan', dan: '2026-12-08' }, // cijeli dan
        { naziv: 'Teretana', dan: '2026-12-09', sat: '07:00' },
      ].reduce(dodajDogadaj, podaci);

      expect(opisCrte(p, '2026-12-08T10:15')).toEqual(['cijeli dan Rođendan', '09:30 Sastanak', 'sada', '18:00 Padel']);
      expect(opisCrte(p, '2026-12-08T08:00')).toEqual(['cijeli dan Rođendan', 'sada', '09:30 Sastanak', '18:00 Padel']);
      expect(opisCrte(p, '2026-12-08T18:00')).toEqual(['cijeli dan Rođendan', '09:30 Sastanak', '18:00 Padel', 'sada']);
      expect(opisCrte(p, '2026-12-09T06:00')).toEqual(['sada', '07:00 Teretana']);
    });

    it('sljedeći današnji Događaj je prvi iza „sada“ (Događaj za cijeli dan to nije)', () => {
      const p = [
        { naziv: 'Rođendan', dan: '2026-12-08' },
        { naziv: 'Sastanak', dan: '2026-12-08', sat: '09:30' },
        { naziv: 'Padel', dan: '2026-12-08', sat: '18:00' },
      ].reduce(dodajDogadaj, podaci);
      expect(sljedeciDogadajDanas(p, '2026-12-08T10:15')?.naziv).toBe('Padel');
      expect(sljedeciDogadajDanas(p, '2026-12-08T08:00')?.naziv).toBe('Sastanak');
      expect(sljedeciDogadajDanas(p, '2026-12-08T18:00')).toBeUndefined();
    });

    it('ispod danas: sljedeća tri dana s Događajima i Obavezama, pa sve kasnije', () => {
      let p = [
        { naziv: 'Teretana', dan: '2026-12-09', sat: '07:00' },
        { naziv: 'Padel', dan: '2026-12-11', sat: '19:00' },
        { naziv: 'Rođendan', dan: '2026-12-20' },
        { naziv: 'Jučerašnji sastanak', dan: '2026-12-07', sat: '10:00' },
      ].reduce(dodajDogadaj, podaci);
      p = [
        { naziv: 'Vratiti knjigu', rok: '2026-12-09' },
        { naziv: 'Registrirati auto', rok: '2026-12-15' },
      ].reduce(dodajObavezu, p);

      const { sljedeciDani, kasnije } = planoviDanas(p, '2026-12-08');
      const opis = (x: (typeof kasnije)[number]) => (x.vrsta === 'Događaj' ? x.dogadaj.naziv : x.obaveza.naziv);
      expect(sljedeciDani.map((d) => [d.dan, d.stavke.map(opis)])).toEqual([
        ['2026-12-09', ['Teretana', 'Vratiti knjigu']],
        ['2026-12-11', ['Padel']],
      ]); // dan bez ičega (10. 12.) se preskače
      expect(kasnije.map(opis)).toEqual(['Registrirati auto', 'Rođendan']);
    });

    it('Događaj se može urediti i obrisati (Poništi ga vraća)', () => {
      let p = dodajDogadaj(podaci, { naziv: 'Padel', dan: '2026-12-08', sat: '18:00' });
      const padel = p.dogadaji![0];
      p = urediDogadaj(p, padel.id, { naziv: 'Padel s Markom', dan: '2026-12-08' }); // sada cijeli dan
      expect(p.dogadaji).toEqual([{ id: padel.id, naziv: 'Padel s Markom', dan: '2026-12-08' }]);
      const obrisan = p.dogadaji![0];
      p = obrisiDogadaj(p, obrisan.id);
      expect(crtaDanas(p, '2026-12-08T10:00')).toEqual([]);
      expect(vratiDogadaj(p, obrisan).dogadaji).toEqual([obrisan]);
    });

    it('naziv je obavezan i najviše 60 znakova; sat je HH:MM', () => {
      const d = { naziv: 'Padel', dan: '2026-12-08' };
      expect(() => dodajDogadaj(podaci, { ...d, naziv: ' ' })).toThrow('Upiši naziv Događaja.');
      expect(() => dodajDogadaj(podaci, { ...d, naziv: 'a'.repeat(61) })).toThrow(
        'Naziv Događaja može imati najviše 60 znakova.',
      );
      expect(() => dodajDogadaj(podaci, { ...d, sat: '25:00' })).toThrow('Upiši sat kao 18:30.');
    });

    it('bez današnjih Događaja crta je prazna', () => {
      expect(crtaDanas(podaci, '2026-12-08T10:00')).toEqual([]);
    });
  });
});

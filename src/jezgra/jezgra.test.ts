import { describe, expect, it } from 'vitest';
import { jePostavljeno, noviPodaci, slobodno, stanje, zapocni, type PrvoPokretanje } from './index';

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
});

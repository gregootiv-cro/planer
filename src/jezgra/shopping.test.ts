import { describe, expect, it } from 'vitest';
import {
  dodajArtikl,
  dodajDucan,
  noviPodaci,
  obrisiArtikl,
  obrisiDucan,
  obrisiKupljeno,
  oznaciKupljeno,
  shoppingLista,
  vratiDucan,
} from './index';

const prazno = noviPodaci();
const ducan = (p: typeof prazno, naziv: string) => shoppingLista(p).ducani.find((d) => d.naziv === naziv)!;

function sKonzumomIIkeom() {
  let p = dodajDucan(dodajDucan(prazno, ' Konzum '), 'IKEA');
  for (const a of ['mlijeko', 'jaja', 'kruh']) p = dodajArtikl(p, ducan(p, 'Konzum').id, a);
  for (const a of ['polica', 'ogledalo']) p = dodajArtikl(p, ducan(p, 'IKEA').id, a);
  return p;
}

describe('Shopping lista', () => {
  it('na početku je prazna', () => {
    expect(shoppingLista(prazno)).toEqual({ ducani: [], zaKupiti: 0 });
  });

  it('Artikli se dijele po Dućanima, redom kojim su dodani', () => {
    const p = sKonzumomIIkeom();
    const lista = shoppingLista(p);
    expect(lista.ducani.map((d) => [d.naziv, d.artikli.map((a) => a.naziv)])).toEqual([
      ['Konzum', ['mlijeko', 'jaja', 'kruh']],
      ['IKEA', ['polica', 'ogledalo']],
    ]);
    expect(lista.zaKupiti).toBe(5);
  });

  it('kvačica označava kupljeno i može se maknuti; kupljeno ide na kraj Dućana', () => {
    let p = sKonzumomIIkeom();
    const mlijeko = ducan(p, 'Konzum').artikli[0];
    p = oznaciKupljeno(p, mlijeko.id, true);
    expect(ducan(p, 'Konzum').artikli.map((a) => [a.naziv, a.kupljeno])).toEqual([
      ['jaja', false],
      ['kruh', false],
      ['mlijeko', true],
    ]);
    expect(shoppingLista(p).zaKupiti).toBe(4);
    p = oznaciKupljeno(p, mlijeko.id, false);
    expect(shoppingLista(p).zaKupiti).toBe(5);
  });

  it('„Makni kupljeno“ briše sve označene Artikle; Artikl i Dućan se mogu obrisati', () => {
    let p = sKonzumomIIkeom();
    const [mlijeko, jaja] = ducan(p, 'Konzum').artikli;
    p = obrisiKupljeno(oznaciKupljeno(oznaciKupljeno(p, mlijeko.id, true), jaja.id, true));
    expect(ducan(p, 'Konzum').artikli.map((a) => a.naziv)).toEqual(['kruh']);
    p = obrisiArtikl(p, ducan(p, 'Konzum').artikli[0].id);
    expect(ducan(p, 'Konzum').artikli).toEqual([]);

    const ikea = shoppingLista(p).ducani[1];
    const bezIkee = obrisiDucan(p, ikea.id);
    expect(shoppingLista(bezIkee).ducani.map((d) => d.naziv)).toEqual(['Konzum']);
    expect(shoppingLista(vratiDucan(bezIkee, ikea, 1))).toEqual(shoppingLista(p));
  });

  it('naziv Dućana mora biti upisan i jedinstven; prazan Artikl se odbija', () => {
    const p = dodajDucan(prazno, 'Konzum');
    expect(() => dodajDucan(p, '  ')).toThrow('Upiši naziv Dućana.');
    expect(() => dodajDucan(p, 'konzum')).toThrow('Dućan Konzum već postoji.');
    expect(() => dodajArtikl(p, ducan(p, 'Konzum').id, ' ')).toThrow('Upiši što trebaš kupiti.');
  });
});

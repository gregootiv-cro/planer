import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { dodajStavku, noviPodaci, zapocni, type PodaciJezgre } from '../jezgra';
import { indexedDbSpremiste, memorijskoSpremiste, type Spremiste } from './index';

let brojac = 0;
const novoIme = () => `planer-test-${++brojac}`;
const izvedbe: Record<string, () => Spremiste> = {
  'u memoriji': () => memorijskoSpremiste(),
  IndexedDB: () => indexedDbSpremiste(novoIme()),
};

const postavljeno = zapocni(noviPodaci(), {
  pocetnaStanja: { Tekući: 80_000, Gotovina: 5_000, Štedni: 200_000 },
  placa: { iznos: 135_000, dan: 15 },
});
const sTroskom = (iznos: number): PodaciJezgre =>
  dodajStavku(postavljeno, {
    vrsta: 'Trošak',
    iznos,
    kategorija: 'hrana',
    novcanik: 'Tekući',
    kada: '2026-12-07T12:00',
  });

describe.each(Object.entries(izvedbe))('Spremište (%s)', (_ime, stvori) => {
  it('prije prvog spremanja nema podataka', async () => {
    expect(await stvori().ucitaj()).toBeNull();
  });

  it('spremljene podatke učita natrag', async () => {
    const spremiste = stvori();
    await spremiste.spremi(sTroskom(250));
    expect(await spremiste.ucitaj()).toEqual(sTroskom(250));
  });

  it('novije spremanje zamjenjuje starije', async () => {
    const spremiste = stvori();
    await spremiste.spremi(sTroskom(250));
    await spremiste.spremi(sTroskom(990));
    expect(await spremiste.ucitaj()).toEqual(sTroskom(990));
  });
});

it('IndexedDB podaci prežive ponovno otvaranje (npr. nakon nove verzije aplikacije)', async () => {
  const ime = novoIme();
  await indexedDbSpremiste(ime).spremi(sTroskom(250));
  expect(await indexedDbSpremiste(ime).ucitaj()).toEqual(sTroskom(250));
});

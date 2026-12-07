import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { PodaciJezgre } from '../jezgra';
import { indexedDbSpremiste, memorijskoSpremiste, type Spremiste } from './index';

let brojac = 0;
const novoIme = () => `planer-test-${++brojac}`;
const izvedbe: Record<string, () => Spremiste> = {
  'u memoriji': () => memorijskoSpremiste(),
  IndexedDB: () => indexedDbSpremiste(novoIme()),
};

describe.each(Object.entries(izvedbe))('Spremište (%s)', (_ime, stvori) => {
  it('prije prvog spremanja nema podataka', async () => {
    expect(await stvori().ucitaj()).toBeNull();
  });

  it('spremljene podatke učita natrag', async () => {
    const spremiste = stvori();
    const podaci: PodaciJezgre = { stavke: [{ id: 'a' }, { id: 'b' }] };
    await spremiste.spremi(podaci);
    expect(await spremiste.ucitaj()).toEqual(podaci);
  });

  it('novije spremanje zamjenjuje starije', async () => {
    const spremiste = stvori();
    await spremiste.spremi({ stavke: [{ id: 'a' }] });
    await spremiste.spremi({ stavke: [{ id: 'b' }] });
    expect(await spremiste.ucitaj()).toEqual({ stavke: [{ id: 'b' }] });
  });
});

it('IndexedDB podaci prežive ponovno otvaranje (npr. nakon nove verzije aplikacije)', async () => {
  const ime = novoIme();
  await indexedDbSpremiste(ime).spremi({ stavke: [{ id: 'a' }] });
  expect(await indexedDbSpremiste(ime).ucitaj()).toEqual({ stavke: [{ id: 'a' }] });
});

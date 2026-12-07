import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { StanjeJezgre } from '../jezgra';
import { indexedDbSpremiste, memorijskoSpremiste, type Spremiste } from './index';

let brojac = 0;
const izvedbe: Record<string, () => Spremiste> = {
  'u memoriji': () => memorijskoSpremiste(),
  IndexedDB: () => indexedDbSpremiste(`planer-test-${++brojac}`),
};

describe.each(Object.entries(izvedbe))('Spremište (%s)', (_ime, stvori) => {
  it('prije prvog spremanja nema stanja', async () => {
    expect(await stvori().ucitaj()).toBeNull();
  });

  it('spremljeno stanje učita natrag', async () => {
    const spremiste = stvori();
    const stanje: StanjeJezgre = { stavke: [{ id: 'a' }, { id: 'b' }] };
    await spremiste.spremi(stanje);
    expect(await spremiste.ucitaj()).toEqual(stanje);
  });

  it('novije spremanje zamjenjuje starije', async () => {
    const spremiste = stvori();
    await spremiste.spremi({ stavke: [{ id: 'a' }] });
    await spremiste.spremi({ stavke: [{ id: 'b' }] });
    expect(await spremiste.ucitaj()).toEqual({ stavke: [{ id: 'b' }] });
  });
});

it('IndexedDB stanje preživi ponovno otvaranje (npr. nakon nove verzije aplikacije)', async () => {
  const ime = `planer-test-${++brojac}`;
  await indexedDbSpremiste(ime).spremi({ stavke: [{ id: 'a' }] });
  expect(await indexedDbSpremiste(ime).ucitaj()).toEqual({ stavke: [{ id: 'a' }] });
});

import { describe, expect, it } from 'vitest';
import { novoStanje } from './index';

describe('Jezgra', () => {
  it('novo stanje nema nijedne Stavke', () => {
    expect(novoStanje().stavke).toEqual([]);
  });
});

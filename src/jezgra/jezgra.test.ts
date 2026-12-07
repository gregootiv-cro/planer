import { describe, expect, it } from 'vitest';
import { noviPodaci } from './index';

describe('Jezgra', () => {
  it('novi podaci nemaju nijedne Stavke', () => {
    expect(noviPodaci().stavke).toEqual([]);
  });
});

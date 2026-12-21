import { describe, it, expect } from 'vitest';
import { mockShipping } from './mock';
import { locations } from '@/content/mock';

describe('mockShipping.quote', () => {
  it('returns the known rate for a province in the table', async () => {
    const options = await mockShipping.quote({ province: 'Hồ Chí Minh' });
    expect(options).toEqual([
      { id: 'standard', label: 'Standard', fee: 30_000, etaDays: 2 },
      { id: 'express', label: 'Express', fee: 50_000, etaDays: 1 },
    ]);
  });

  it('returns a sane default rather than throwing for an unknown province', async () => {
    const options = await mockShipping.quote({ province: 'Nowhere' });
    expect(options).toEqual([{ id: 'standard', label: 'Standard', fee: 30_000, etaDays: 5 }]);
  });

  it.each(Object.keys(locations))('offers both options in %s', async (province) => {
    expect((await mockShipping.quote({ province })).map((o) => o.id)).toEqual(['standard', 'express']);
  });
});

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
    expect(options.map((o) => o.id)).toEqual(['standard', 'express']);
  });

  it('keeps standard within the "2-3 ngày" the label promises, express within a day, everywhere', async () => {
    for (const province of [...Object.keys(locations), 'Nowhere']) {
      const [standard, express] = await mockShipping.quote({ province });
      expect(standard.etaDays).toBeGreaterThanOrEqual(2);
      expect(standard.etaDays).toBeLessThanOrEqual(3);
      expect(express.etaDays).toBe(1);
    }
  });

  it.each(Object.keys(locations))('offers both options in %s', async (province) => {
    expect((await mockShipping.quote({ province })).map((o) => o.id)).toEqual(['standard', 'express']);
  });
});

describe('mockShipping.options', () => {
  it.each(['vi', 'en'] as const)('lists the options on offer, with labels, in %s', async (locale) => {
    const options = await mockShipping.options(locale);
    expect(options.map((o) => o.id)).toEqual(['express', 'standard']);
    expect(options.every((o) => o.label.length > 0)).toBe(true);
  });

  it('offers the quoted ids and no others', async () => {
    const quoted = (await mockShipping.quote({ province: 'Hà Nội' })).map((o) => o.id).sort();
    expect((await mockShipping.options('vi')).map((o) => o.id).sort()).toEqual(quoted);
  });

  it('writes the Vietnamese labels as drawn', async () => {
    expect((await mockShipping.options('vi')).map((o) => o.label)).toEqual(['Hoả tốc (1-2 giờ)', 'Thường (2-3 ngày)']);
  });
});

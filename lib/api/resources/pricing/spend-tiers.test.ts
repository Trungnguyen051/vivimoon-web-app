import { describe, it, expect } from 'vitest';
import { spendTiersFor } from './spend-tiers';

describe('spendTiersFor', () => {
  it.each([
    [299_999, [false, false, false]],
    [300_000, [true, false, false]],
    [499_999, [true, false, false]],
    [500_000, [true, true, false]],
    [799_999, [true, true, false]],
    [800_000, [true, true, true]],
  ])('at %i reports the reached tiers', (amount, reached) => {
    const result = spendTiersFor(amount);
    expect(result.tiers.map((t) => t.reached)).toEqual(reached);
  });

  it('frees shipping from 300.000 and not below', () => {
    expect(spendTiersFor(299_999).freeShipping).toBe(false);
    expect(spendTiersFor(300_000).freeShipping).toBe(true);
  });

  it('takes 50.000 off from 800.000 and not below', () => {
    expect(spendTiersFor(799_999).discount).toBe(0);
    expect(spendTiersFor(800_000).discount).toBe(50_000);
  });
});

import { describe, it, expect } from 'vitest';
import { loyaltyMemberSchema } from './loyalty';
import { tiers } from '@/components/ui/tier';

const vilenser = { tier: 'vilenser', tiers, next: { tier: 'vip-vilenser', remaining: 2_850_000 }, topTierBenefit: 'Giảm 15% mọi đơn hàng' };
const ok = (m: object) => loyaltyMemberSchema.safeParse(m).success;

describe('loyaltyMemberSchema', () => {
  it('accepts a member below the top tier, and the top tier without a next one', () => {
    expect(ok(vilenser)).toBe(true);
    expect(ok({ ...vilenser, progress: 0.19 })).toBe(true);
    expect(ok({ ...vilenser, tier: 'svip-vilenser', next: undefined, tierUp: 'svip-vilenser' })).toBe(true);
  });

  it.each([
    ['a next tier that is not the one after', { ...vilenser, next: { tier: 'svip-vilenser', remaining: 1 } }],
    ['no next tier below the top', { ...vilenser, next: undefined }],
    ['a next tier on the top tier', { ...vilenser, tier: 'svip-vilenser' }],
    ['a tier-up to a tier the member is not on', { ...vilenser, tierUp: 'thuong' }],
    ['a progress above 1', { ...vilenser, progress: 1.2 }],
    ['a negative progress', { ...vilenser, progress: -0.1 }],
    ['a tier listed twice', { ...vilenser, tiers: ['thuong', 'vilenser', 'vilenser', 'svip-vilenser'] }],
    ['fewer than four tiers', { ...vilenser, tiers: tiers.slice(0, 3) }],
  ])('refuses %s', (_, member) => {
    expect(ok(member)).toBe(false);
  });
});

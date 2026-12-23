import { describe, it, expect } from 'vitest';
import { loyaltyClubSchema, loyaltyLookupSchema, loyaltyMemberSchema } from './loyalty';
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

const lookup = {
  phone: '0938123123', tier: 'vilenser', tiers: tiers.map((id, i) => ({ id, minSpend: i * 1_000_000 })), totalSpend: 1_200_000,
  updatedAt: '2026-11-12T02:30:00.000Z', next: { tier: 'vip-vilenser', remaining: 800_000, benefit: { vi: 'giảm 10%', en: '10% off' } },
};
const lookupOk = (l: object) => loyaltyLookupSchema.safeParse(l).success;

describe('loyaltyLookupSchema', () => {
  it('needs no name, month, progress or top-tier line', () => {
    expect(lookupOk(lookup)).toBe(true);
    expect(lookupOk({ ...lookup, tier: 'svip-vilenser', next: undefined })).toBe(true);
  });

  it.each([
    ['a next tier that is not the one after', { ...lookup, next: { ...lookup.next, tier: 'svip-vilenser' } }],
    ['no next tier below the top', { ...lookup, next: undefined }],
    ['a tier listed twice', { ...lookup, tiers: lookup.tiers.map((t) => ({ ...t, id: 'vilenser' })) }],
    ['a month that does not exist', { ...lookup, memberSince: '2025-13' }],
    ['an empty name', { ...lookup, name: '' }],
    ['a progress on the top tier', { ...lookup, tier: 'svip-vilenser', next: undefined, progress: 1 }],
    ['the top tier\'s line below it', { ...lookup, topTierBenefit: { vi: 'Giảm 15%', en: '15% off' } }],
    ['a benefit in one language', { ...lookup, next: { ...lookup.next, benefit: 'giảm 10%' } }],
    ['the top tier\'s line in one language', { ...lookup, tier: 'svip-vilenser', next: undefined, topTierBenefit: 'Giảm 15%' }],
    ['the tiers highest first', { ...lookup, tiers: tiers.toReversed().map((id, i) => ({ id, minSpend: i * 1_000_000 })), next: { ...lookup.next, tier: 'thuong' } }],
    ['a tier that starts no higher than the one before', { ...lookup, tiers: lookup.tiers.map((t) => ({ ...t, minSpend: 0 })) }],
  ])('refuses %s', (_, l) => {
    expect(lookupOk(l)).toBe(false);
  });
});

describe('loyaltyClubSchema', () => {
  const table = tiers.map((id, i) => ({ id, minSpend: i * 1_000_000, discountPercent: i * 5, birthdayOffer: { kind: 'general' } }));
  const lists = { moments: [], testimonials: [], faq: [] };
  const parses = (rows: object[], over: object = {}) => loyaltyClubSchema.safeParse({ tiers: rows, ...lists, ...over }).success;

  it('takes the four tiers, lowest first', () => expect(parses(table)).toBe(true));

  const text = { vi: 'Chữ', en: 'Words' };
  const items = {
    moments: { id: 'a', caption: text },
    testimonials: { id: 'a', name: 'Minh Anh', avatar: '/a.jpg', tier: 'vilenser', quote: text },
    faq: { id: 'a', question: text, answer: text },
  };
  it('refuses a fifth moment: the desktop row has room for four', () => {
    const moments = Array.from({ length: 5 }, (_, i) => ({ ...items.moments, id: `m${i}` }));
    expect(parses(table, { moments: moments.slice(1) })).toBe(true);
    expect(parses(table, { moments })).toBe(false);
  });
  it.each(Object.entries(items))('takes %s of one, a repeat under another id, and refuses a repeated id or none', (list, item) => {
    expect(parses(table, { [list]: [item, { ...item, id: 'b' }] })).toBe(true);
    expect(parses(table, { [list]: [item, item] })).toBe(false);
    expect(parses(table, { [list]: [{ ...item, id: undefined }] })).toBe(false);
  });

  it.each([
    ['a tier missing', table.slice(1)],
    ['a tier twice', [table[0], table[0], ...table.slice(2)]],
    ['two tiers in the wrong order', [{ ...table[0], id: tiers[1] }, { ...table[1], id: tiers[0] }, ...table.slice(2)]],
    ['a tier that starts no higher than the one before', table.map((row) => ({ ...row, minSpend: 0 }))],
    ['a discount over 100%', [{ ...table[0], discountPercent: 101 }, ...table.slice(1)]],
    ['a birthday offer of 0%', [{ ...table[0], birthdayOffer: { kind: 'percent', percent: 0 } }, ...table.slice(1)]],
  ])('refuses %s', (_, rows) => expect(parses(rows)).toBe(false));
});

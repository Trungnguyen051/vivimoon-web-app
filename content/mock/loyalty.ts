import type { LoyaltyLookup } from '@/lib/api/schemas/loyalty';

/**
 * Seeded total spend, keyed by Loyalty Phone, so the mock draws each Account Menu frame (Figma
 * 1290:27277, 1290:27831): Mai is Vilenser with 2.850.000₫ to go, Linh is on the top tier. The guest phone draws the
 * Loyalty Lookup's result (1007:3305).
 * It already holds the seed orders that were delivered. A phone not listed starts at 0₫ and draws the Thường frame.
 */
export const phoneSpend: Record<string, number> = {
  '0912345678': 2_150_000, // u-001
  '0987654321': 12_000_000, // u-002
  '0938123123': 6_250_000, // no account
};

/** What the Loyalty Lookup says of a phone whose seeded spend is older than the seed orders. An account or a newer order names its holder first. */
export const phoneHolder: Record<string, Pick<LoyaltyLookup, 'name' | 'shortName'> & Required<Pick<LoyaltyLookup, 'memberSince'>>> = {
  '0987654321': { memberSince: '2026-03' },
  '0938123123': { name: 'Nguyễn Minh Anh', shortName: 'Minh Anh', memberSince: '2025-03' },
};

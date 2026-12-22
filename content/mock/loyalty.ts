/**
 * Seeded total spend, keyed by Loyalty Phone, so the mock draws each Account Menu frame (Figma
 * 1290:27277, 1290:27831): Mai is Vilenser with 2.850.000₫ to go, Linh is on the top tier.
 * It already holds the seed orders that were delivered. A phone not listed starts at 0₫ and draws the Thường frame.
 */
export const memberSpend: Record<string, number> = {
  '0912345678': 2_150_000, // u-001
  '0987654321': 12_000_000, // u-002
};

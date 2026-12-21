/** A Spend Tier (GLOSSARY.md): a threshold in the cart's currency and what reaching it unlocks. Internal to the mock: no response field carries it. */
export interface SpendTier {
  threshold: number;
  reward: 'freeShipping' | 'gift' | 'discount';
  /** The amount off, for a `discount` tier. */
  value?: number;
  reached: boolean;
}

/**
 * PROVISIONAL (GLOSSARY.md "Spend Tier"): Vivimoon has not confirmed its real
 * promotion rules. Ascending by threshold, in ₫.
 */
export const SPEND_TIERS = [
  { threshold: 300_000, reward: 'freeShipping' },
  { threshold: 500_000, reward: 'gift' },
  { threshold: 800_000, reward: 'discount', value: 50_000 },
] as const satisfies readonly Omit<SpendTier, 'reached'>[];

/** The variant the 500.000₫ tier gives away: Khay đựng + dụng cụ. */
export const TIER_GIFT_VARIANT_ID = 'a-khay-dung-set';

/** Which tiers `amount` reaches and what the reached ones are worth. */
export function spendTiersFor(amount: number): {
  tiers: SpendTier[];
  freeShipping: boolean;
  gift: boolean;
  discount: number;
} {
  const tiers: SpendTier[] = SPEND_TIERS.map((t) => ({ ...t, reached: amount >= t.threshold }));
  const reached = (reward: SpendTier['reward']) => tiers.some((t) => t.reward === reward && t.reached);
  return {
    tiers,
    freeShipping: reached('freeShipping'),
    gift: reached('gift'),
    discount: tiers.reduce((sum, t) => sum + (t.reached && t.reward === 'discount' ? t.value ?? 0 : 0), 0),
  };
}

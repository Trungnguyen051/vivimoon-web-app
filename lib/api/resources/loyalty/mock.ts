import { phoneSpend as seedSpend, users as seedUsers } from '@/content/mock';
// The mock itself, not the resource index: auth's mock reaches back here through orders', and an index evaluated mid-cycle reads its mock before it exists.
import { mockAuth } from '@/lib/api/resources/auth/mock';
import { TIERS as TIER_IDS, type LoyaltyMember, type LoyaltyRead, type Tier } from '@/lib/api/schemas/loyalty';
import { phoneKey } from '@/lib/api/schemas/auth';

/**
 * The tier table, lowest first, at the thresholds the design draws (docs/backend-expectations.md,
 * "Loyalty Lookup"). PROVISIONAL, as the backend decides tiers, what counts as spend and when a
 * rise is announced: this mock counts the delivered orders' totals, per Loyalty Phone.
 */
const MIN_SPEND: Record<Tier, number> = { thuong: 0, vilenser: 1_500_000, 'vip-vilenser': 5_000_000, 'svip-vilenser': 10_000_000 };
const TIERS = TIER_IDS.map((tier) => ({ tier, minSpend: MIN_SPEND[tier] }));
const TOP_TIER_BENEFIT = 'Giảm 15% mọi đơn hàng · Miễn phí 1 đôi lens dịp sinh nhật';
const rankFor = (total: number) => TIERS.findLastIndex((t) => total >= t.minSpend);

// Total spend by normalised Loyalty Phone, and by userId the rank of the tier last announced. A seeded
// member has already been told their tier; any other account starts at Thường. Resets on every server restart.
let spend = new Map(Object.entries(seedSpend));
const seedAnnounced = () => new Map(seedUsers.map((u) => [u.id, rankFor(seedSpend[phoneKey(u.phone)] ?? 0)]));
let announced = seedAnnounced();

/** Test helper — restores the fixture state between cases. */
export function resetMockLoyaltyState(): void {
  spend = new Map(Object.entries(seedSpend));
  announced = seedAnnounced();
}

/** The Account Menu's part of the read; a rise is announced on the first read after it, and not again. */
function memberFor(userId: string, total: number): LoyaltyMember {
  const rank = rankFor(total);
  const next = TIERS[rank + 1];
  const risen = rank > (announced.get(userId) ?? 0);
  announced.set(userId, rank);
  return {
    tier: TIERS[rank].tier,
    tiers: TIERS.map((t) => t.tier),
    ...(next ? { next: { tier: next.tier, remaining: next.minSpend - total }, progress: (total - TIERS[rank].minSpend) / (next.minSpend - TIERS[rank].minSpend) } : {}),
    topTierBenefit: TOP_TIER_BENEFIT,
    ...(risen ? { tierUp: TIERS[rank].tier } : {}),
  };
}

// The two below are the mock backend's own, so they stay off `mockLoyalty`, the shape a real adapter has to match.

/** A Loyalty Phone's total spend: what decides its tier. */
export function spendOf(phone: string): number {
  return spend.get(phoneKey(phone)) ?? 0;
}

/**
 * Called by the orders mock when an order becomes delivered (ADR-0028, ADR-0044).
 * shortcut: nothing takes spend back, since no mock order returns after delivery; a backend does (ADR-0044).
 */
export function addSpend(phone: string, total: number): void {
  spend.set(phoneKey(phone), spendOf(phone) + total);
}

export const mockLoyalty = {
  /** The member's read, from their account phone's spend. It spends a pending tier-up notice, so only the loyalty route calls it. */
  async get(userId: string): Promise<LoyaltyRead> {
    const phone = (await mockAuth.getUserById(userId))?.phone;
    return { member: memberFor(userId, phone ? spendOf(phone) : 0) };
  },
};

export type Loyalty = typeof mockLoyalty;

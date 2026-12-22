import { phoneHolder, phoneSpend as seedSpend, users as seedUsers } from '@/content/mock';
// The mocks themselves, not the resource indexes: both reach back here, and an index evaluated mid-cycle reads its mock before it exists.
import { accountByPhone, lookupTokenOpens, mockAuth } from '@/lib/api/resources/auth/mock';
import { ordersToward } from '@/lib/api/resources/orders/mock';
import { TIERS as TIER_IDS, type LoyaltyLookup, type LoyaltyLookupRequest, type LoyaltyMember, type LoyaltyRead, type Tier } from '@/lib/api/schemas/loyalty';
import { phoneKey } from '@/lib/api/schemas/auth';

/**
 * The tier table, lowest first, at the thresholds the design draws (docs/backend-expectations.md,
 * "Loyalty Lookup"). PROVISIONAL, as the backend decides tiers, what counts as spend and when a
 * rise is announced: this mock counts the delivered orders' totals, per Loyalty Phone.
 */
const TIER_TERMS: Record<Tier, { minSpend: number; /** What reaching it gives, as "Còn … nữa để lên … — " goes on (Figma 1007:3392, from the tier table 1007:3034). */ benefit: string }> = {
  thuong: { minSpend: 0, benefit: 'ưu đãi sinh nhật theo chương trình chung' },
  vilenser: { minSpend: 1_500_000, benefit: 'giảm 5% mọi đơn và giảm 20% cho 01 đôi lens 6 tháng vào tháng sinh nhật' },
  'vip-vilenser': { minSpend: 5_000_000, benefit: 'giảm 10% mọi đơn và giảm 50% cho 01 đôi lens 6 tháng vào tháng sinh nhật' },
  'svip-vilenser': { minSpend: 10_000_000, benefit: 'giảm 15% mọi đơn và được tặng 01 đôi lens 6 tháng vào tháng sinh nhật' },
};
const TIERS = TIER_IDS.map((tier) => ({ tier, ...TIER_TERMS[tier] }));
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

/** From a total to the tier it holds, and the way to the next; the top tier has no next. */
function standingOf(total: number) {
  const rank = rankFor(total);
  const { tier, minSpend } = TIERS[rank];
  const next = TIERS[rank + 1];
  return {
    rank,
    tier,
    ...(next && {
      next: { tier: next.tier, remaining: next.minSpend - total, benefit: next.benefit },
      progress: (total - minSpend) / (next.minSpend - minSpend),
    }),
  };
}

/** The Account Menu's part of the read; a rise is announced on the first read after it, and not again. */
function memberFor(userId: string, total: number): LoyaltyMember {
  const { rank, tier, next, progress } = standingOf(total);
  const risen = rank > (announced.get(userId) ?? 0);
  announced.set(userId, rank);
  return {
    tier,
    tiers: TIERS.map((t) => t.tier),
    ...(next ? { next: { tier: next.tier, remaining: next.remaining }, progress } : {}),
    topTierBenefit: TOP_TIER_BENEFIT,
    ...(risen ? { tierUp: tier } : {}),
  };
}

const monthInVietnam = (date: string) => new Date(date).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).slice(0, 7);

/** Who a phone's result is for: the account with the phone, else the latest order's recipient. Nobody before a first delivered order. */
function holderOf(phone: string): Pick<LoyaltyLookup, 'name' | 'shortName' | 'memberSince'> {
  const orders = ordersToward(phone);
  const seeded = phoneHolder[phone];
  const first = orders.find((o) => o.status === 'delivered');
  const memberSince = seeded?.memberSince ?? (first && monthInVietnam(first.placedAt));
  if (!memberSince) return {};
  const latest = orders.at(-1);
  const { name, shortName } = accountByPhone(phone) ?? (latest ? { name: latest.address.recipient, shortName: undefined } : seeded) ?? {};
  return { memberSince, ...(name && { name }), ...(shortName && { shortName }) };
}

/** What the Loyalty Lookup says of one normalised phone, however it was unlocked. */
function resultOf(phone: string): LoyaltyLookup {
  const totalSpend = spendOf(phone);
  const { tier, next, progress } = standingOf(totalSpend);
  return {
    phone,
    ...holderOf(phone),
    tier,
    tiers: TIERS.map((t) => ({ id: t.tier, minSpend: t.minSpend })),
    totalSpend,
    updatedAt: new Date().toISOString(),
    ...(next ? { next, progress } : { topTierBenefit: TOP_TIER_BENEFIT }),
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

  /**
   * The Loyalty Lookup: one phone's result, for the member whose phone it is or for a live unlock of it. `null` is "not
   * verified", the same for every number. It leaves a pending tier-up notice alone.
   */
  async lookup({ phone, lookupToken }: LoyaltyLookupRequest, userId: string | null): Promise<LoyaltyLookup | null> {
    const key = phoneKey(phone);
    const own = userId ? (await mockAuth.getUserById(userId))?.phone : undefined;
    const allowed = (own && phoneKey(own) === key) || (lookupToken && lookupTokenOpens(lookupToken, key));
    if (!allowed) return null;
    return resultOf(key);
  },

  /** The member's own result, from their session alone; `null` with no such account. It leaves a pending tier-up notice alone too. */
  async ownLookup(userId: string): Promise<LoyaltyLookup | null> {
    const phone = (await mockAuth.getUserById(userId))?.phone;
    return phone ? resultOf(phoneKey(phone)) : null;
  },
};

export type Loyalty = typeof mockLoyalty;

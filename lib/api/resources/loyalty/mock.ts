import { loyaltyHistory as seedHistory, memberSpend as seedSpend } from '@/content/mock';
import { TIERS as TIER_IDS, type LoyaltyBalance, type LoyaltyEntry, type LoyaltyMember, type Tier } from '@/lib/api/schemas/loyalty';
import type { Order } from '@/lib/api/schemas/orders';
import { phoneKey } from '@/lib/api/schemas/auth';
import { pointsEarnedFor } from '@/lib/loyalty/rules';

// In-memory state, keyed by userId. Resets on every server restart — same
// mutable-mock-state precedent as lib/api/resources/orders/mock.ts.
let store: Record<string, LoyaltyEntry[]> = structuredClone(seedHistory);
// Held Points (ADR-0024), keyed by normalised phone.
let held = new Map<string, LoyaltyEntry[]>();
/**
 * The tier table, lowest first, at the thresholds the design draws (docs/backend-expectations.md,
 * "Loyalty Lookup"). PROVISIONAL, as the backend decides tiers, what counts as spend and when a
 * rise is announced: this mock counts every placed order's total.
 */
const MIN_SPEND: Record<Tier, number> = { thuong: 0, vilenser: 1_500_000, 'vip-vilenser': 5_000_000, 'svip-vilenser': 10_000_000 };
const TIERS = TIER_IDS.map((tier) => ({ tier, minSpend: MIN_SPEND[tier] }));
const TOP_TIER_BENEFIT = 'Giảm 15% mọi đơn hàng · Miễn phí 1 đôi lens dịp sinh nhật';
const rankFor = (total: number) => TIERS.findLastIndex((t) => total >= t.minSpend);

// Total spend, and the rank of the tier last announced, keyed by userId. A seeded
// member has already been told their tier; any other account starts at Thường.
let spend: Record<string, number> = { ...seedSpend };
const seedAnnounced = () => new Map(Object.entries(seedSpend).map(([id, total]) => [id, rankFor(total)]));
let announced = seedAnnounced();

/** Test helper — restores the fixture state between cases. */
export function resetMockLoyaltyState(): void {
  store = structuredClone(seedHistory);
  held = new Map();
  spend = { ...seedSpend };
  announced = seedAnnounced();
}

/** The Account Menu's part of the read; a rise is announced on the first read after it, and not again. */
function memberFor(userId: string): LoyaltyMember {
  const total = spend[userId] ?? 0;
  const rank = rankFor(total);
  const next = TIERS[rank + 1];
  const risen = rank > (announced.get(userId) ?? 0);
  announced.set(userId, rank);
  return {
    tier: TIERS[rank].tier,
    tiers: TIERS.map((t) => t.tier),
    ...(next ? { next: { tier: next.tier, remaining: next.minSpend - total } } : {}),
    topTierBenefit: TOP_TIER_BENEFIT,
    ...(risen ? { tierUp: TIERS[rank].tier } : {}),
  };
}

const balanceOf = (history: LoyaltyEntry[]) => history.reduce((sum, e) => sum + e.points, 0);

function historyFor(userId: string): LoyaltyEntry[] {
  return (store[userId] ??= []);
}

function randomEntryId(): string {
  return `loy-${Math.random().toString(36).slice(2, 10)}`;
}

function entry(points: number, order: Order): LoyaltyEntry {
  return { id: randomEntryId(), points, description: `Order ${order.code}`, orderId: order.id, createdAt: new Date().toISOString() };
}

/** Pricing's figure; an order placed before #204 has none, so it is earned by today's rule. */
const earnedBy = (order: Order) => order.totals.pointsToEarn ?? pointsEarnedFor(order.totals.total);

export const mockLoyalty = {
  /** The member's read: it spends a pending tier-up notice, so only the loyalty route calls it. */
  async get(userId: string): Promise<LoyaltyBalance> {
    const history = [...historyFor(userId)].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { balance: balanceOf(history), history, member: memberFor(userId) };
  },

  /** The points balance alone, for pricing; reading it announces nothing. */
  async balance(userId: string): Promise<number> {
    return balanceOf(historyFor(userId));
  },

  /**
   * Called by the orders mock once an order is placed (ADR-0028). Debits
   * the points the order spent and credits the points it earned, as two
   * history entries (GLOSSARY.md "Loyalty").
   */
  async award(userId: string, order: Order): Promise<LoyaltyEntry[]> {
    // shortcut: pricing checked the balance before placement, so two orders placed at once can overspend it; enforce in the real ledger.
    const entries = [-(order.totals.pointsUsed ?? 0), earnedBy(order)].filter((p) => p !== 0).map((p) => entry(p, order));
    historyFor(userId).push(...entries);
    spend[userId] = (spend[userId] ?? 0) + order.totals.total;
    return entries;
  },

  /** A guest order's points, held against its phone until an account verifies it (ADR-0024). */
  async hold(phone: string, order: Order): Promise<void> {
    const points = earnedBy(order);
    if (points === 0) return;
    const key = phoneKey(phone);
    held.set(key, [...(held.get(key) ?? []), entry(points, order)]);
  },

  /** Credits every Held Point for a phone the account just verified, then clears them, so they pay out once. */
  async claimHeld(phone: string, userId: string): Promise<number> {
    const key = phoneKey(phone);
    const entries = held.get(key) ?? [];
    held.delete(key);
    historyFor(userId).push(...entries);
    return entries.reduce((sum, e) => sum + e.points, 0);
  },
};

export type Loyalty = typeof mockLoyalty;

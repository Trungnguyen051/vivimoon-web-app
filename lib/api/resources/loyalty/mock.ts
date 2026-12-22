import { clubFaq, clubMoments, clubTestimonials, phoneHolder, phoneSpend as seedSpend, users as seedUsers } from '@/content/mock';
// The mocks themselves, not the resource indexes: both reach back here, and an index evaluated mid-cycle reads its mock before it exists.
import { accountByPhone, lookupTokenOpens, mockAuth } from '@/lib/api/resources/auth/mock';
import { ordersToward } from '@/lib/api/resources/orders/mock';
import { TIERS as TIER_IDS, type LoyaltyClub, type LoyaltyLookup, type LoyaltyLookupRequest, type LoyaltyMember, type LoyaltyRead, type Tier } from '@/lib/api/schemas/loyalty';
import { phoneKey } from '@/lib/api/schemas/auth';
import type { LocalizedText } from '@/lib/api/schemas/editorial';

/**
 * The tier table, lowest first, at the thresholds the design draws (docs/backend-expectations.md,
 * "Loyalty Lookup"). PROVISIONAL, as the backend decides tiers, what counts as spend and when a
 * rise is announced: this mock counts the delivered orders' totals, per Loyalty Phone.
 */
const TIER_TERMS: Record<Tier, Omit<LoyaltyClub['tiers'][number], 'id'>> = {
  thuong: { minSpend: 0, discountPercent: 0, birthdayOffer: { kind: 'general' } },
  vilenser: { minSpend: 1_500_000, discountPercent: 5, birthdayOffer: { kind: 'percent', percent: 20 } },
  'vip-vilenser': { minSpend: 5_000_000, discountPercent: 10, birthdayOffer: { kind: 'percent', percent: 50 } },
  'svip-vilenser': { minSpend: 10_000_000, discountPercent: 15, birthdayOffer: { kind: 'free' } },
};
const TIERS = TIER_IDS.map((id) => ({ id, ...TIER_TERMS[id] }));
/** What reaching a tier gives, as "Còn … nữa để lên … — " goes on (Figma 1007:3392), in the terms of the tier table. */
function benefitOf({ discountPercent, birthdayOffer }: (typeof TIERS)[number]): LocalizedText {
  const both = (vi: string, en: string) => ({ vi: `giảm ${discountPercent}% mọi đơn và ${vi}`, en: `${discountPercent}% off every order and ${en}` });
  switch (birthdayOffer.kind) {
    case 'general': return both('ưu đãi sinh nhật theo chương trình chung', "the general programme's birthday offer");
    case 'percent': return both(`giảm ${birthdayOffer.percent}% cho 01 đôi lens 6 tháng vào tháng sinh nhật`, `${birthdayOffer.percent}% off 01 pair of 6-month lenses in your birthday month`);
    case 'free': return both('được tặng 01 đôi lens 6 tháng vào tháng sinh nhật', '01 free pair of 6-month lenses in your birthday month');
    default: return birthdayOffer satisfies never;
  }
}
const TOP_TIER = TIERS[TIERS.length - 1];
/** The Account Menu's own line, as drawn for a free pair. */
const TOP_TIER_BENEFIT: LocalizedText = TOP_TIER.birthdayOffer.kind === 'free'
  ? {
      vi: `Giảm ${TOP_TIER.discountPercent}% mọi đơn hàng · Miễn phí 1 đôi lens dịp sinh nhật`,
      en: `${TOP_TIER.discountPercent}% off every order · 1 free pair of lenses for your birthday`,
    }
  : benefitOf(TOP_TIER);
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
  const { id: tier, minSpend } = TIERS[rank];
  const next = TIERS[rank + 1];
  return {
    rank,
    tier,
    ...(next && {
      next: { tier: next.id, remaining: next.minSpend - total, benefit: benefitOf(next) },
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
    tiers: [...TIER_IDS],
    ...(next ? { next: { tier: next.tier, remaining: next.remaining }, progress } : {}),
    topTierBenefit: TOP_TIER_BENEFIT.vi,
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
    tiers: TIERS.map(({ id, minSpend }) => ({ id, minSpend })),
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
  /** The member club's content, the same for everyone: a server read. */
  async club(): Promise<LoyaltyClub> {
    return { tiers: TIERS, moments: clubMoments, testimonials: clubTestimonials, faq: clubFaq(TIERS) };
  },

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

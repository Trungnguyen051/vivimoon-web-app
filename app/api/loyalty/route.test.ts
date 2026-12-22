import { describe, it, expect, beforeEach, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
  }),
}));

process.env.AUTH_COOKIE_SECRET = 'test-secret';

const { GET } = await import('./route');
const { signSession } = await import('@/lib/auth/cookie');
const { mockLoyalty, resetMockLoyaltyState } = await import('@/lib/api/resources/loyalty/mock');
const { tiers } = await import('@/components/ui/tier');
const { loyaltyBalanceSchema, tierSchema } = await import('@/lib/api/schemas/loyalty');
import type { Order } from '@/lib/api/schemas/orders';
import type { Tier } from '@/components/ui/tier';

// The four thresholds the design draws (docs/backend-expectations.md, "Loyalty Lookup").
const minSpend: Record<Tier, number> = { thuong: 0, vilenser: 1_500_000, 'vip-vilenser': 5_000_000, 'svip-vilenser': 10_000_000 };
const TOP_BENEFIT = 'Giảm 15% mọi đơn hàng · Miễn phí 1 đôi lens dịp sinh nhật';

/** Places an order of `total` for `userId` the way the orders mock does once one is placed. */
const spend = (userId: string, total: number) =>
  mockLoyalty.award(userId, { id: `order-${total}`, code: 'VVM-TEST', totals: { total, pointsToEarn: 0 } } as Order);
const member = async () => loyaltyBalanceSchema.parse((await (await GET()).json()).data).member;

function signIn(userId = 'u-001') { jar.set('vivimoon_session', signSession(userId)); }

describe('GET /api/loyalty', () => {
  beforeEach(() => { jar.clear(); resetMockLoyaltyState(); });

  it('401s without a session', async () => {
    const res = await GET();
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('unauthorized');
  });

  it('renders seeded balance and history for a demo user', async () => {
    signIn('u-001');
    const body = await (await GET()).json();
    expect(body.data.balance).toBe(15 + 25);
    expect(body.data.history).toHaveLength(2);
    // Most recent first.
    expect(body.data.history[0].orderId).toBe('order-seed-1');
  });

  it('is zero balance, empty history, not an error, for a user with none', async () => {
    signIn('u-no-history');
    const body = await (await GET()).json();
    expect(body.data).toMatchObject({ balance: 0, history: [] });
  });

  it('returns the four tiers in the kit\'s order, as ids', async () => {
    expect(tierSchema.options).toEqual(tiers);
    signIn('u-new');
    expect((await member()).tiers).toEqual(tiers);
  });

  it('carries the member part for each tier: the next tier and what is still needed, or the top tier\'s benefit line', async () => {
    for (const [i, tier] of tiers.entries()) {
      const userId = `u-at-${tier}`;
      if (minSpend[tier]) await spend(userId, minSpend[tier]);
      signIn(userId);
      const next = tiers[i + 1];
      expect(await member()).toEqual({
        tier,
        tiers,
        ...(next ? { next: { tier: next, remaining: minSpend[next] - minSpend[tier] }, progress: 0 } : {}),
        topTierBenefit: TOP_BENEFIT,
        ...(i > 0 ? { tierUp: tier } : {}),
      });
    }
  });

  it('reports progress as the share of the way from the member\'s tier to the next, and none on the top tier', async () => {
    signIn('u-halfway');
    await spend('u-halfway', minSpend.vilenser + (minSpend['vip-vilenser'] - minSpend.vilenser) / 2);
    expect((await member()).progress).toBe(0.5);
    signIn('u-001'); // seeded 2.150.000₫: 650.000₫ of the 3.500.000₫ between Vilenser and Vip Vilenser
    expect((await member()).progress).toBeCloseTo(650_000 / 3_500_000);
    signIn('u-002');
    expect((await member()).progress).toBeUndefined();
  });

  it('has members that draw each Account Menu frame: Thường, Vilenser and the top tier', async () => {
    signIn('u-brand-new');
    expect(await member()).toMatchObject({ tier: 'thuong', next: { tier: 'vilenser', remaining: 1_500_000 } });
    signIn('u-001');
    expect(await member()).toMatchObject({ tier: 'vilenser', next: { tier: 'vip-vilenser', remaining: 2_850_000 } });
    signIn('u-002');
    const top = await member();
    expect(top).toMatchObject({ tier: 'svip-vilenser', topTierBenefit: TOP_BENEFIT });
    expect(top.next).toBeUndefined();
  });

  it('announces a tier rise once, and not again', async () => {
    signIn('u-rising');
    expect((await member()).tierUp).toBeUndefined();
    await spend('u-rising', 1_600_000);
    expect((await member()).tierUp).toBe('vilenser');
    expect((await member()).tierUp).toBeUndefined();
  });

  it('keeps the notice for the member\'s read when the cart is priced after the rise', async () => {
    const { mockPricing } = await import('@/lib/api/resources/pricing/mock');
    signIn('u-pricing');
    await spend('u-pricing', 1_600_000);
    const priced = await mockPricing.priceCart(
      { lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, purchaseUnit: 'single', rx: { sph: -2.5 } }] },
      'u-pricing',
    );
    expect(priced.total).toBeGreaterThan(0);
    expect((await member()).tierUp).toBe('vilenser');
  });

  it('announces nothing for a seeded member who has not risen', async () => {
    for (const userId of ['u-001', 'u-002']) {
      signIn(userId);
      expect((await member()).tierUp).toBeUndefined();
    }
  });
});

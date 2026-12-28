import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mockOrders, resetMockOrdersState, OrderError, ORDER_ACTIONS } from './mock';
import { orders as seedOrders } from '@/content/mock';
import { mockLoyalty, resetMockLoyaltyState, spendOf } from '@/lib/api/resources/loyalty/mock';
import { mockAccount } from '@/lib/api/resources/account/mock';
import { resetMockAuthState } from '@/lib/api/resources/auth/mock';
import type { OrderAction, PlaceOrderRequest } from '@/lib/api/schemas/orders';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/orders/statuses';
import { ORDER_TABS, ORDERS_PAGE_SIZE, orderInTab } from '@/lib/orders/display-status';

// Every catalogue product is `requiresRx`, and pricing refuses a line for one
// without a prescription — so every real-variant fixture line carries this.
// Single lenses, so each line costs its listed per-lens price (ADR-0023).
const SINGLE = { purchaseUnit: 'single', rx: { sph: -2.5 } } as const;

// Same two known variants as lib/api/resources/pricing/mock.test.ts:
//   p-aqua-daily-30 (price 125.000 VND) x2 + p-hazel-monthly-brown-30 (price 100.000 VND) x1
const BASELINE_LINES = [
  { lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 2, ...SINGLE },
  { lineKey: 'l2', variantId: 'p-hazel-monthly-brown-30', quantity: 1, ...SINGLE },
];

// Known district (content/mock/shipping-rates.ts).
const ADDRESS = {
  recipient: 'Alice Nguyen',
  phone: '0900000000',
  line1: '1 Le Loi',
  ward: 'Bến Nghé',
  province: 'Hồ Chí Minh',
};

function req(overrides: Partial<PlaceOrderRequest> = {}): PlaceOrderRequest {
  return {
    lines: BASELINE_LINES,
    address: ADDRESS,
    email: 'alice@example.com',
    paymentMethod: 'qr',
    loyaltyPhone: '0911111111', shippingOptionId: 'standard',
    ...overrides,
  };
}

describe('mockOrders.place', () => {
  beforeEach(() => { resetMockOrdersState(); });

  it('re-prices server-side and stores the server total, ignoring a posted total', async () => {
    // An untyped body with a claimed total — placeOrderRequestSchema has no
    // such field, but the mock itself must not trust one even if handed it.
    const rigged = { ...req(), total: 1 } as unknown as PlaceOrderRequest;
    const order = await mockOrders.place(rigged, null);
    expect(order.totals.subtotal).toBe(350_000);
    expect(order.totals.total).toBeGreaterThan(1);
    expect(order.totals.currency).toBe('VND');
  });

  it('charges the Voucher picked in the cart, not the best one', async () => {
    const order = await mockOrders.place(req({ voucherCode: 'NEW30' }), null);
    expect(order.totals.discount).toBe(30_000);
  });

  it('carries the resolved rx and lineKey on each order line', async () => {
    // Direct-call fixture, so this is the post-parse Rx shape (left filled) —
    // priceLineInputSchema's actual parse (via parseBody) is what does that
    // fill-in for a real request; nothing runs it here.
    const rx = {
      sameBothEyes: true,
      right: { sph: -2.5 },
      left: { sph: -2.5 },
    };
    const order = await mockOrders.place(
      req({ lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, rx }] }),
      null,
    );
    expect(order.lines).toEqual([
      expect.objectContaining({ lineKey: 'l1', variantId: 'p-aqua-daily-30', rx }),
    ]);
  });

  it('accepts a guest order (no session) and carries the guest email', async () => {
    const order = await mockOrders.place(req({ email: 'guest@example.com' }), null);
    expect(order.userId).toBeUndefined();
    expect(order.guestEmail).toBe('guest@example.com');
  });

  it('attaches the user id for a logged-in order', async () => {
    const order = await mockOrders.place(req(), 'user-42');
    expect(order.userId).toBe('user-42');
    expect(order.guestEmail).toBeUndefined();
  });

  it('writes the success page\'s loyalty card: the tier-up for a member and a guest (ADR 0041)', async () => {
    const member = await mockOrders.place(req(), 'user-42');
    expect(member.loyaltyCard?.title).toBe('Bạn sắp lên hạng Vip Vilenser');
    const guest = await mockOrders.place(req(), null);
    expect(guest.loyaltyCard?.title).toBe('Bạn sắp lên hạng Vip Vilenser');
    expect(member).not.toHaveProperty('notificationChannel');
  });

  it('rejects an empty cart', async () => {
    await expect(mockOrders.place(req({ lines: [] }), null)).rejects.toMatchObject({
      code: 'validation_failed',
    });
    await expect(mockOrders.place(req({ lines: [] }), null)).rejects.toBeInstanceOf(OrderError);
  });

  it('gives each order a random, non-sequential code', async () => {
    const a = await mockOrders.place(req(), null);
    const b = await mockOrders.place(req(), null);
    expect(a.code).not.toBe(b.code);
    expect(a.code).not.toMatch(/^(order|vvm)-1$/i);
    expect(b.code).not.toMatch(/^(order|vvm)-2$/i);
  });

  it('stores the chosen payment method and the submitted address', async () => {
    const order = await mockOrders.place(req({ paymentMethod: 'ewallet' }), null);
    expect(order.payment.method).toBe('ewallet');
    expect(order.address).toEqual(ADDRESS);
  });

  it('refuses a prescription product line that carries no rx', async () => {
    await expect(
      mockOrders.place(req({ lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1 }] }), null),
    ).rejects.toMatchObject({ code: 'validation_failed' });
    // Nor the rest of a cart without it.
    const [whole] = req().lines;
    await expect(
      mockOrders.place(req({ lines: [whole, { lineKey: 'no-rx', variantId: 'p-aqua-daily-30', quantity: 1 }] }), null),
    ).rejects.toMatchObject({ code: 'validation_failed' });
  });

  // ADR-0012: pricing reports an unknown variant rather than throwing, so
  // placement is the layer that must refuse — never place a smaller order
  // than the cart the shopper submitted.
  it('refuses to place an order containing an unavailable line', async () => {
    await expect(
      mockOrders.place(req({ lines: [{ lineKey: 'l1', variantId: 'ghost', quantity: 1 }] }), null),
    ).rejects.toMatchObject({ code: 'validation_failed' });
  });

  it('refuses even when other lines in the same order price fine', async () => {
    await expect(
      mockOrders.place(
        req({
          lines: [
            { lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, ...SINGLE },
            { lineKey: 'l2', variantId: 'ghost', quantity: 1 },
          ],
        }),
        null,
      ),
    ).rejects.toMatchObject({ code: 'validation_failed' });
  });

  it("captures a discounted variant's original price on its line, at placement", async () => {
    // p-mystic-daily-violet-30: price 90.000, compareAtPrice 120.000 (content/mock/products.ts).
    const order = await mockOrders.place(
      req({ lines: [...BASELINE_LINES, { lineKey: 'l3', variantId: 'p-mystic-daily-violet-30', quantity: 1, ...SINGLE }] }),
      null,
    );
    const byKey = Object.fromEntries(order.lines.map((l) => [l.lineKey, l]));
    expect(byKey.l3.compareAtUnitPrice).toBe(120_000);
    expect(byKey.l1.compareAtUnitPrice).toBeUndefined();
  });

  it('records the Purchase Unit on each line, reading a unit-less Rx line as a pair (ADR-0023)', async () => {
    const pairRx = { sameBothEyes: true, right: { sph: -3 }, left: { sph: -3 } };
    const order = await mockOrders.place(
      req({
        lines: [
          { lineKey: 'single', variantId: 'p-mystic-daily-violet-30', quantity: 1, ...SINGLE },
          { lineKey: 'pair', variantId: 'p-mystic-daily-violet-30', quantity: 1, purchaseUnit: 'pair', rx: pairRx },
          { lineKey: 'legacy', variantId: 'p-mystic-daily-violet-30', quantity: 1, rx: pairRx },
        ],
      }),
      null,
    );
    const byKey = Object.fromEntries(order.lines.map((l) => [l.lineKey, l]));
    expect(byKey.single).toMatchObject({ purchaseUnit: 'single', rx: { sph: -2.5 }, unitPrice: 90_000, compareAtUnitPrice: 120_000 });
    // A pair's compare-at price is per pair too, like its unit price.
    expect(byKey.pair).toMatchObject({ purchaseUnit: 'pair', unitPrice: 180_000, compareAtUnitPrice: 240_000 });
    expect(byKey.legacy.purchaseUnit).toBe('pair');
  });

  it('charges the Shipping Option the shopper picked, and refuses one the province does not offer', async () => {
    // content/mock/shipping-rates.ts: standard = 30.000, express = 50.000; one 125.000 lens is under the free-shipping Spend Tier.
    const lines = [BASELINE_LINES[0]];
    expect((await mockOrders.place(req({ lines, shippingOptionId: 'standard' }), null)).totals.shipping).toBe(30_000);
    const express = await mockOrders.place(req({ lines, shippingOptionId: 'express' }), null);
    expect(express.totals.shipping).toBe(50_000);
    expect(express.shippingMethod).toBe('express');
    await expect(mockOrders.place(req({ lines, shippingOptionId: 'drone' }), null)).rejects.toThrow();
  });

  it('records the Gifts pricing gave at 0₫, and none when there are none', async () => {
    const order = await mockOrders.place(req({ lines: [{ lineKey: 't', variantId: 'p-torica-biweekly-6', quantity: 1, ...SINGLE }] }), null);
    expect(order.gifts).toEqual([
      expect.objectContaining({ variantId: 'a-kits-yeu-mat-1', name: 'Kits Yêu Mắt', quantity: 1, lineTotal: 0 }),
    ]);
    expect((await mockOrders.place(req({ lines: [BASELINE_LINES[0]] }), null)).gifts).toBeUndefined();
  });

  it('records the charged shipping option as the shipping method, with no carrier code yet', async () => {
    const order = await mockOrders.place(req(), null);
    expect(order.shippingMethod).toBe('standard');
    expect(order.carrierTrackingCode).toBeUndefined();
  });
});

describe('mockOrders.list', () => {
  beforeEach(() => { resetMockOrdersState(); });

  it('returns only the seeded orders belonging to the given user', async () => {
    const { orders } = await mockOrders.list('u-001');
    expect(orders.length).toBeGreaterThan(0);
    expect(orders.every((o) => o.userId === 'u-001')).toBe(true);
  });

  it('is empty for a user with no orders, with a count of 0 on every tab and one page', async () => {
    expect(await mockOrders.list('u-no-orders')).toEqual({
      orders: [], page: 1, pageCount: 1, counts: Object.fromEntries(ORDER_TABS.map((t) => [t, 0])),
    });
  });

  it('surfaces an order placed during the session immediately, most recent first', async () => {
    const placed = await mockOrders.place(req(), 'u-001');
    expect((await mockOrders.list('u-001')).orders[0].id).toBe(placed.id);
  });

  it("never returns another user's orders", async () => {
    const { orders } = await mockOrders.list('u-002');
    expect(orders.every((o) => o.userId === 'u-002')).toBe(true);
  });

  it('counts every tab, "all" included, by the display mapping', async () => {
    // u-001's seeded orders fit on one page, so the "all" page is the whole history.
    const { orders, counts } = await mockOrders.list('u-001');
    for (const tab of ORDER_TABS) expect(counts[tab]).toBe(orders.filter((o) => orderInTab(o.status, tab)).length);
  });

  it.each(ORDER_TABS)('lists only the orders of the %s tab', async (tab) => {
    const { orders, counts } = await mockOrders.list('u-001', { tab });
    expect(orders.length).toBe(counts[tab]);
    expect(orders.every((o) => orderInTab(o.status, tab))).toBe(true);
  });

  it('pages by 10, newest first, and clamps a page past the end to the last one', async () => {
    for (let i = 0; i < 12; i++) await mockOrders.place(req(), 'u-001');
    const first = await mockOrders.list('u-001');
    const total = first.counts.all;
    expect(first.pageCount).toBe(Math.ceil(total / ORDERS_PAGE_SIZE));
    expect(first.orders).toHaveLength(ORDERS_PAGE_SIZE);
    const last = await mockOrders.list('u-001', { page: 99 });
    expect(last.page).toBe(first.pageCount);
    expect(last.orders).toHaveLength(total - (first.pageCount - 1) * ORDERS_PAGE_SIZE);
    const everyId = [...first.orders, ...(await mockOrders.list('u-001', { page: 2 })).orders].map((o) => o.placedAt);
    expect(everyId).toEqual([...everyId].sort().reverse());
  });
});

// The backend's rule: written out per status here so a change to it is a visible edit of this table.
const ALLOWED: Record<OrderStatus, OrderAction[]> = {
  placed: ['cancel'], confirmed: ['cancel', 'buy-again'], packed: ['cancel', 'buy-again'],
  shipped: ['received'], out_for_delivery: ['received'],
  delivered: ['return', 'buy-again'], cancelled: ['buy-again'], returned: [],
};

describe('the Order Actions an order carries', () => {
  beforeEach(() => resetMockOrdersState());

  it.each(ORDER_STATUSES)('a %s order allows its status\'s actions', async (status) => {
    const order = (await mockOrders.list('u-001')).orders.find((o) => o.status === status)
      ?? (await mockOrders.list('u-002')).orders.find((o) => o.status === status);
    expect(order, `the seeds hold a ${status} order`).toBeDefined();
    // The list offers no buy-again while the order can still be cancelled (note 1355:26380); the detail does.
    expect(order!.actions).toEqual(ALLOWED[status].includes('cancel') ? ['cancel'] : ALLOWED[status]);
    expect((await mockOrders.get(order!.id))!.actions).toEqual(ALLOWED[status]);
  });

  it('a placed order allows cancel the moment it is placed', async () => {
    expect((await mockOrders.place(req(), 'u-001')).actions).toEqual(['cancel']);
  });

  it('sends the sales channel "Website" on a seeded order and on a placed one (ADR 0041)', async () => {
    expect((await mockOrders.get('order-seed-1'))!.salesChannel).toBe('Website');
    expect((await mockOrders.place(req(), 'u-001')).salesChannel).toBe('Website');
  });

  it('never offers the retired review action', () => {
    expect(Object.values(ORDER_ACTIONS).flat()).not.toContain('review');
  });
});

describe('mockOrders.cancel', () => {
  beforeEach(() => resetMockOrdersState());

  it('moves a placed order to cancelled and reads back its new actions', async () => {
    const cancelled = await mockOrders.cancel('order-seed-1');
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.actions).toEqual(['buy-again']);
    expect((await mockOrders.get('order-seed-1'))?.status).toBe('cancelled');
  });

  it.each(ORDER_STATUSES)('a %s order is cancelled exactly when it allows cancel', async (status) => {
    const { orders } = await mockOrders.list('u-001');
    const seeded = [...orders, ...(await mockOrders.list('u-002')).orders].find((o) => o.status === status)!;
    if (ALLOWED[status].includes('cancel')) await expect(mockOrders.cancel(seeded.id)).resolves.toMatchObject({ status: 'cancelled' });
    else await expect(mockOrders.cancel(seeded.id)).rejects.toMatchObject({ code: 'conflict' });
  });
});

// The backend does these as part of placing an order; the mock stands in for it (ADR-0028).
describe('mockOrders.place follow-on steps', () => {
  beforeEach(() => { resetMockOrdersState(); resetMockLoyaltyState(); resetMockAuthState(); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('saves the method a member paid with', async () => {
    await mockOrders.place(req({ paymentMethod: 'ewallet' }), 'u-001');
    expect((await mockAccount.get('u-001')).preferredPaymentMethod).toBe('ewallet');
    await mockOrders.place(req({ paymentMethod: 'cod' }), null);
    expect((await mockAccount.get('u-001')).preferredPaymentMethod).toBe('ewallet');
  });

  it('still places the order when a follow-on step fails', async () => {
    vi.spyOn(mockAccount, 'update').mockRejectedValue(new Error('identity down'));
    const mine = await mockOrders.place(req(), 'u-001');
    expect(await mockOrders.get(mine.id)).toEqual(mine);
  });
});

// One total spend per Loyalty Phone: an order counts once, when it becomes delivered (Figma note 1290:26063).
describe('spend toward the tier', () => {
  beforeEach(() => { resetMockOrdersState(); resetMockLoyaltyState(); resetMockAuthState(); });

  const LOYALTY_PHONE = '0911111111';
  /** An order the backend has since sent out, the one state the mock can't reach by itself. */
  async function sentOut(overrides: Partial<PlaceOrderRequest> = {}, userId: string | null = null, status: OrderStatus = 'shipped') {
    const placed = await mockOrders.place(req(overrides), userId);
    (await mockOrders.findByCode(placed.code))!.status = status;
    return placed;
  }

  it.each(ORDER_STATUSES)('confirming a %s order counts its total exactly once, only when it becomes delivered', async (status) => {
    const order = await sentOut({}, null, status);
    await mockOrders.received(order.id).catch(() => {});
    await mockOrders.received(order.id).catch(() => {});
    expect(spendOf(LOYALTY_PHONE)).toBe(ORDER_ACTIONS[status].includes('received') ? order.totals.total : 0);
  });

  it('counts nothing on placement, or for a cancelled order', async () => {
    const order = await mockOrders.place(req(), null);
    expect(spendOf(LOYALTY_PHONE)).toBe(0);
    await mockOrders.cancel(order.id);
    expect(spendOf(LOYALTY_PHONE)).toBe(0);
  });

  it("counts toward the Loyalty Phone, not the recipient's or the account's", async () => {
    const before = spendOf('0912345678');
    const order = await sentOut({}, 'u-001');
    await mockOrders.received(order.id);
    expect(spendOf(LOYALTY_PHONE)).toBe(order.totals.total);
    expect(spendOf(ADDRESS.phone)).toBe(0);
    expect(spendOf('0912345678')).toBe(before);
  });

  it('counts an older order with no Loyalty Phone toward its recipient', async () => {
    const before = spendOf('0912345678');
    const seeded = (await mockOrders.get('order-seed-3'))!;
    await mockOrders.received(seeded.id);
    expect(spendOf(seeded.address.phone)).toBe(before + seeded.totals.total);
  });

  it("raises a member's tier when the delivered order takes their phone past a threshold", async () => {
    const order = await sentOut({ lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 20, ...SINGLE }], loyaltyPhone: '0901 234 567' }, 'u-003');
    expect((await mockLoyalty.get('u-003')).member.tier).toBe('thuong');
    await mockOrders.received(order.id);
    expect((await mockLoyalty.get('u-003')).member).toMatchObject({ tier: 'vilenser', tierUp: 'vilenser' });
  });
});

describe('the seeded payments', () => {
  it('are paid once the shop has confirmed the order, or at the door in cash', () => {
    for (const { code, status, payment } of seedOrders) {
      if (status === 'cancelled') continue;
      const taken = payment.method === 'cod' ? status === 'delivered' || status === 'returned' : status !== 'placed';
      expect([code, payment.status]).toEqual([code, taken ? 'paid' : 'pending']);
    }
  });
});

describe('mockOrders.received', () => {
  beforeEach(() => resetMockOrdersState());

  it('moves a shipped order to delivered and reads back its new actions', async () => {
    const delivered = await mockOrders.received('order-seed-3');
    expect(delivered.status).toBe('delivered');
    expect(delivered.actions).toEqual(['return', 'buy-again']);
    expect((await mockOrders.get('order-seed-3'))?.status).toBe('delivered');
  });

  it('takes the payment of a cash-on-delivery order', async () => {
    const placed = await mockOrders.place(req({ paymentMethod: 'cod' }), null);
    expect(placed.payment.status).toBe('pending');
    (await mockOrders.findByCode(placed.code))!.status = 'shipped';
    await mockOrders.received(placed.id);
    expect((await mockOrders.findByCode(placed.code))!.payment.status).toBe('paid');
  });

  // The app places e-wallet orders and confirms no payment for them, so only cash settles at the door.
  it('leaves any other payment as it was', async () => {
    const placed = await mockOrders.place(req({ paymentMethod: 'ewallet' }), null);
    (await mockOrders.findByCode(placed.code))!.status = 'shipped';
    expect((await mockOrders.received(placed.id)).payment.status).toBe('pending');
  });

  it.each(ORDER_STATUSES)('a %s order is marked received exactly when it allows received', async (status) => {
    const { orders } = await mockOrders.list('u-001');
    const seeded = [...orders, ...(await mockOrders.list('u-002')).orders].find((o) => o.status === status)!;
    if (ALLOWED[status].includes('received')) await expect(mockOrders.received(seeded.id)).resolves.toMatchObject({ status: 'delivered' });
    else await expect(mockOrders.received(seeded.id)).rejects.toMatchObject({ code: 'conflict' });
  });

  it('an unknown order is not found', async () => {
    await expect(mockOrders.received('nope')).rejects.toMatchObject({ code: 'not_found' });
  });
});

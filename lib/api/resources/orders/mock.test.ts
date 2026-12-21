import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mockOrders, resetMockOrdersState, OrderError } from './mock';
import { mockLoyalty, resetMockLoyaltyState } from '@/lib/api/resources/loyalty/mock';
import { mockAccount } from '@/lib/api/resources/account/mock';
import { resetMockAuthState } from '@/lib/api/resources/auth/mock';
import { mockCatalog, resetMockReviewsState } from '@/lib/api/resources/catalog/mock';
import { REVIEW_MEDIA_LIMITS, type ReviewCreate } from '@/lib/api/schemas/catalog';
import type { PlaceOrderRequest } from '@/lib/api/schemas/orders';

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

  it('writes the success page\'s loyalty card: the points for a member, the tier-up for a guest (ADR 0041)', async () => {
    const member = await mockOrders.place(req(), 'user-42');
    expect(member.loyaltyCard?.title).toBe(`Bạn vừa tích ${member.totals.pointsToEarn} điểm`);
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
    const list = await mockOrders.list('u-001');
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((o) => o.userId === 'u-001')).toBe(true);
  });

  it('is empty for a user with no orders', async () => {
    expect(await mockOrders.list('u-no-orders')).toEqual([]);
  });

  it('surfaces an order placed during the session immediately, most recent first', async () => {
    const placed = await mockOrders.place(req(), 'u-001');
    const list = await mockOrders.list('u-001');
    expect(list[0].id).toBe(placed.id);
  });

  it('never returns another user\'s orders', async () => {
    const list = await mockOrders.list('u-002');
    expect(list.every((o) => o.userId === 'u-002')).toBe(true);
  });
});

describe("mockOrders.cancel", () => {
  beforeEach(() => resetMockOrdersState());

  it("moves a placed order to cancelled", async () => {
    expect((await mockOrders.cancel("order-seed-1")).status).toBe("cancelled");
    expect((await mockOrders.get("order-seed-1"))?.status).toBe("cancelled");
  });

  it("refuses a shipped order", async () => {
    await expect(mockOrders.cancel("order-seed-3")).rejects.toMatchObject({ code: "conflict" });
  });
});

// The backend does these as part of placing an order; the mock stands in for it (ADR-0028).
describe('mockOrders.place follow-on steps', () => {
  beforeEach(() => { resetMockOrdersState(); resetMockLoyaltyState(); resetMockAuthState(); });
  afterEach(() => { vi.restoreAllMocks(); });

  it("awards a member the order's points and saves the method they paid with", async () => {
    const order = await mockOrders.place(req({ paymentMethod: 'ewallet' }), 'u-001');
    const { history } = await mockLoyalty.get('u-001');
    expect(history.filter((e) => e.orderId === order.id).map((e) => e.points)).toEqual([order.totals.pointsToEarn]);
    expect(order.totals.pointsToEarn).toBeGreaterThan(0);
    expect((await mockAccount.get('u-001')).preferredPaymentMethod).toBe('ewallet');
  });

  it("holds a guest's points against the Loyalty Phone, not the recipient's, and touches no account (ADR-0024)", async () => {
    const before = await mockLoyalty.get('u-001');
    const order = await mockOrders.place(req(), null);
    expect(await mockLoyalty.get('u-001')).toEqual(before);
    expect((await mockAccount.get('u-001')).preferredPaymentMethod).toBeUndefined();
    expect(await mockLoyalty.claimHeld(ADDRESS.phone, 'u-other')).toBe(0);
    expect(await mockLoyalty.claimHeld('0911111111', 'u-claimer')).toBe(order.totals.pointsToEarn);
  });

  it('still places the order when a follow-on step fails, for a member and for a guest', async () => {
    vi.spyOn(mockLoyalty, 'award').mockRejectedValue(new Error('ledger down'));
    vi.spyOn(mockLoyalty, 'hold').mockRejectedValue(new Error('ledger down'));
    vi.spyOn(mockAccount, 'update').mockRejectedValue(new Error('identity down'));
    const mine = await mockOrders.place(req(), 'u-001');
    const guests = await mockOrders.place(req(), null);
    expect(await mockOrders.get(mine.id)).toBe(mine);
    expect(await mockOrders.get(guests.id)).toBe(guests);
  });

  it('still saves the payment method when the points step fails', async () => {
    vi.spyOn(mockLoyalty, 'award').mockRejectedValue(new Error('ledger down'));
    await mockOrders.place(req({ paymentMethod: 'cod' }), 'u-001');
    expect((await mockAccount.get('u-001')).preferredPaymentMethod).toBe('cod');
  });
});

const REVIEW: ReviewCreate = {
  lineKey: 'l2', rating: 5, subRatings: { comfort: 5 }, tags: ['allDay'], title: 'Êm thật',
  body: 'Đeo cả ngày đi làm vẫn êm, không khô mắt chút nào.', media: [],
};

describe('mockOrders.writeReview', () => {
  beforeEach(() => { resetMockOrdersState(); resetMockReviewsState(); resetMockAuthState(); });

  const upload = async (type: 'image' | 'video', userId = 'u-001') =>
    (await mockCatalog.saveReviewMedia(userId, type, REVIEW_MEDIA_LIMITS[type].types[0], new Uint8Array(1)))!.id;

  it('puts a Review of a delivered, paid line into Review Moderation, with its media', async () => {
    const media = [await upload('image'), await upload('video')];
    const review = await mockOrders.writeReview('u-001', 'order-seed-10', { ...REVIEW, media });
    expect(review).toMatchObject({ status: 'pending', orderId: 'order-seed-10', lineKey: 'l2', authorUserId: 'u-001' });
    expect(review.media).toEqual([
      { type: 'image', url: `/api/reviews/media/${media[0]}` },
      { type: 'video', url: `/api/reviews/media/${media[1]}` },
    ]);
  });

  it("refuses someone else's order line like a missing one", async () => {
    await expect(mockOrders.writeReview('u-002', 'order-seed-10', REVIEW)).rejects.toMatchObject({ code: 'not_found' });
    await expect(mockOrders.writeReview('u-001', 'order-seed-10', { ...REVIEW, lineKey: 'l9' })).rejects.toMatchObject({ code: 'not_found' });
  });

  it('refuses an undelivered line, and a delivered but unpaid one', async () => {
    await expect(mockOrders.writeReview('u-001', 'order-seed-3', { ...REVIEW, lineKey: 'l1' })).rejects.toMatchObject({ code: 'conflict' }); // shipped
    await expect(mockOrders.writeReview('u-001', 'order-seed-4', { ...REVIEW, lineKey: 'l1' })).rejects.toMatchObject({ code: 'conflict' }); // QR unpaid
  });

  it('refuses a second live Review of the same line', async () => {
    await mockOrders.writeReview('u-001', 'order-seed-10', REVIEW);
    await expect(mockOrders.writeReview('u-001', 'order-seed-10', REVIEW)).rejects.toBeInstanceOf(OrderError);
    await expect(mockOrders.writeReview('u-001', 'order-seed-10', REVIEW)).rejects.toMatchObject({ code: 'conflict' });
  });

  it.each(['image', 'video'] as const)('refuses one %s over the limit', async (type) => {
    const { maxCount } = REVIEW_MEDIA_LIMITS[type];
    const atLimit = await Promise.all(Array.from({ length: maxCount }, () => upload(type)));
    const media = [...atLimit, await upload(type)];
    await expect(mockOrders.writeReview('u-001', 'order-seed-10', { ...REVIEW, media }))
      .rejects.toMatchObject({ code: 'validation_failed', field: 'media' });
    await expect(mockOrders.writeReview('u-001', 'order-seed-10', { ...REVIEW, media: atLimit })).resolves.toBeTruthy();
  });

  it("refuses media another member uploaded, or that doesn't exist", async () => {
    for (const media of [[await upload('image', 'u-002')], ['m-missing']]) {
      await expect(mockOrders.writeReview('u-001', 'order-seed-10', { ...REVIEW, media }))
        .rejects.toMatchObject({ code: 'validation_failed', field: 'media' });
    }
  });
});

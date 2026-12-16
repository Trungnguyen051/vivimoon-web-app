import { randomBytes } from 'node:crypto';
import { orders as seedOrders, users as seedUsers } from '@/content/mock';
import { phoneKey } from '@/lib/api/schemas/auth';
import { pricing } from '@/lib/api/resources/pricing';
import { catalog } from '@/lib/api/resources/catalog';
import { payments } from '@/lib/api/resources/payments';
import { loyalty } from '@/lib/api/resources/loyalty';
// The mock itself, not the resource index: account's mock reaches back here through auth's, and an index evaluated mid-cycle reads its mock before it exists.
import { mockAccount } from '@/lib/api/resources/account/mock';
import { REVIEW_MEDIA_LIMITS, type EligibleLine, type Review, type ReviewCreate } from '@/lib/api/schemas/catalog';
import type { Order, PaymentAction, PlaceOrderRequest } from '@/lib/api/schemas/orders';
import { hasLiveReview, reviewableLine } from '@/lib/orders/line-review';
import { shortName } from '@/lib/products/reviews';
import { normalizeOrderCode } from '@/lib/api/schemas/orders';
import { qrExpiresAt } from '@/lib/orders/qr-hold';
import { lensesIn, purchaseUnitOf } from '@/lib/api/schemas/rx';

/** Thrown by the mock so the route handler can map it to an envelope. */
export class OrderError extends Error {
  constructor(message: string, readonly code: 'validation_failed' | 'conflict' | 'not_found', readonly field?: string) {
    super(message);
    this.name = 'OrderError';
  }
}

// In-memory state, keyed by order id. Resets on every server restart, which
// is correct for a mock. `place()` writes into it; `list()` (and #11's
// `get()`/tracking methods) read from it — same mutable-mock-state
// precedent as lib/api/resources/auth/mock.ts.
// structuredClone, not a shallow `{ ...o }` — seed orders share nested
// objects (content/mock/orders.ts reuses the same address literal across
// several orders), so a shallow copy would let a future in-place mutation
// (#11's status updates) corrupt the shared fixture and survive a reset.
let store = seededStore();

/** Test helper — restores the fixture state between cases. */
export function resetMockOrdersState(): void {
  store = seededStore();
}

/**
 * The seed orders, with ADR-0026's one-time backfill already applied: the accounts that verified a
 * phone before joining shipped are the seeded ones, and building the store is the mock's release step.
 */
function seededStore(): Map<string, Order> {
  const seeded = new Map<string, Order>(seedOrders.map((o) => [o.id, structuredClone(o)]));
  for (const u of seedUsers) if (u.phone) joinIn(seeded, u.phone, u.id);
  return seeded;
}

/** Joins every guest order placed with this phone to the account, for good (ADR-0026). Joined orders have a userId, so a second call finds nothing. */
function joinIn(orders: Map<string, Order>, phone: string, userId: string): number {
  const key = phoneKey(phone);
  const joining = [...orders.values()].filter((o) => !o.userId && phoneKey(o.address.phone) === key);
  for (const o of joining) o.userId = userId;
  return joining.length;
}

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** `id` is internal; `code` is what a shopper reads back — both random, per spec §10. */
function randomId(prefix: string): string {
  return `${prefix}-${randomSuffix()}`;
}

/**
 * Unlike `randomId`, an Order Code is itself the credential for Order Lookup
 * (ADR-0022) — anyone holding it reads the order's address — so it comes from
 * a CSPRNG, never `Math.random()` or a counter.
 */
// Crockford-style base32: no I/L/O/U, so a code read aloud or retyped survives.
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function randomOrderCode(): string {
  // 16 chars x 5 bits = 80 bits; 32 divides 256, so `% 32` is unbiased.
  return `VVM-${[...randomBytes(16)].map((b) => CODE_ALPHABET[b % 32]).join('')}`;
}

export const mockOrders = {
  /**
   * Re-prices server-side (same posture as Task 6's pricing route, asserted
   * again here because this is the call that turns into money) and shipping
   * is quoted against the submitted address rather than any client fee. No
   * `optionId` is passed — `pricing.priceCart` auto-selects the cheapest
   * quoted option itself (M5.4 issue #21), the same "pick automatically,
   * never make the shopper choose from a checkout-blocking control" posture
   * as pricing's auto-voucher, and the same selection checkout's price
   * preview shows before this call ever runs.
   */
  async place(input: PlaceOrderRequest, userId: string | null): Promise<Order> {
    if (input.lines.length === 0) {
      throw new OrderError('cart must contain at least one line', 'validation_failed');
    }

    // Propagates PricingError as-is (not_found / validation_failed) on an
    // unknown variantId, a zero quantity, or a mixed-currency cart — the
    // route handler maps it the same way pricing's own route does.
    const priced = await pricing.priceCart(
      {
        lines: input.lines,
        shipping: { province: input.address.province, district: input.address.district },
        voucherCode: input.voucherCode,
        usePoints: input.usePoints,
      },
      userId,
    );

    // Never places a partial order (ADR-0012): pricing reports lines it could
    // not price rather than throwing, so placement is the layer that must
    // refuse — silently dropping one here would charge the shopper for less
    // than the cart they submitted.
    if (priced.unavailableLines.length > 0) {
      throw new OrderError(
        `cart contains ${priced.unavailableLines.length} line(s) that are no longer available`,
        'validation_failed',
      );
    }

    // Matched by lineKey, not by position: `priced.lines` is a partition of
    // the request's lines, so an index into `input.lines` is only ever the
    // same line by luck — and would silently attach one line's prescription
    // to another.
    const inputByLineKey = new Map(input.lines.map((l) => [l.lineKey, l]));
    const lines = await Promise.all(
      priced.lines.map(async (line) => {
        const requested = inputByLineKey.get(line.lineKey);
        const rx = requested?.rx;
        const purchaseUnit = requested && purchaseUnitOf(requested);
        const variant = (await catalog.getVariantById(line.variantId))?.variant;
        const perLens = variant?.compareAtPrice;
        // Per unit, like `unitPrice`: a pair's compare-at is two lenses' (ADR-0023).
        const compareAt = perLens === undefined ? undefined : perLens * lensesIn(purchaseUnit);
        return {
          ...line,
          rx,
          ...(purchaseUnit ? { purchaseUnit } : {}),
          ...(variant?.label ? { variantLabel: variant.label } : {}),
          ...(compareAt !== undefined && compareAt > line.unitPrice ? { compareAtUnitPrice: compareAt } : {}),
        };
      }),
    );

    const order: Order = {
      id: randomId('order'),
      code: randomOrderCode(),
      status: 'placed',
      placedAt: new Date().toISOString(),
      lines,
      totals: {
        subtotal: priced.subtotal,
        // A Bundle's saving, a Spend Tier's amount off and points spent are money off too, so the order's totals still add up.
        discount: priced.discount + (priced.bundleSaving ?? 0) + (priced.tierDiscount ?? 0) + (priced.pointsValue ?? 0),
        appliedVouchers: priced.appliedVouchers,
        shipping: priced.shipping,
        total: priced.total,
        pointsUsed: priced.pointsUsed ?? 0,
        pointsValue: priced.pointsValue ?? 0,
        pointsToEarn: priced.pointsToEarn ?? 0,
        // Present whenever any line priced, and the guard above means at
        // least one did — an all-unavailable cart never reaches here.
        currency: priced.currency!,
      },
      ...(priced.gifts?.length ? { gifts: priced.gifts } : {}),
      address: input.address,
      ...(priced.shippingMethod ? { shippingMethod: priced.shippingMethod } : {}),
      payment: {
        method: input.paymentMethod,
        status: 'pending',
        // COD places with no intent (ADR-0025).
        ...(input.paymentMethod === 'cod' ? {} : { intent: await payments.createIntent({ method: input.paymentMethod }) }),
      },
      notificationChannel: input.notificationChannel,
      ...(input.note ? { note: input.note } : {}),
      ...(userId ? { userId } : input.email ? { guestEmail: input.email } : {}),
    };
    store.set(order.id, order);

    // What the backend does on placement (ADR-0028): a member's points are awarded and the method they paid
    // with remembered; a guest's points are held by phone (ADR-0024). The steps don't depend on each other,
    // and a failed one never turns a placed order into an error the shopper might retry into a duplicate.
    if (userId) {
      await Promise.allSettled([
        loyalty.award(userId, order),
        mockAccount.update(userId, { preferredPaymentMethod: order.payment.method }),
      ]);
    } else {
      await loyalty.hold(order.address.phone, order).catch(() => {});
    }
    return order;
  },

  /** A logged-in shopper's order history, most recently placed first. */
  async list(userId: string): Promise<Order[]> {
    return [...store.values()]
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  },

  /** Looked up by id alone — the route handler is what enforces ownership (issue #11). */
  async get(id: string): Promise<Order | null> {
    return store.get(id) ?? null;
  },

  /** Called when an account verifies its phone, alongside crediting Held Points (ADR-0026). Returns how many joined. */
  async joinGuestOrders(phone: string, userId: string): Promise<number> {
    return joinIn(store, phone, userId);
  },

  /** A member writes a Review of one line of their own delivered, paid order. It waits in Review Moderation. */
  async writeReview(userId: string, orderId: string, input: ReviewCreate): Promise<Review> {
    const { lineKey, media: mediaIds, ...fields } = input;
    const order = store.get(orderId);
    // Same refusal as the order detail: an order id is no oracle for someone else's purchases.
    const line = order?.userId === userId ? order.lines.find((l) => l.lineKey === lineKey) : undefined;
    if (!order || !line) throw new OrderError('Order line not found', 'not_found');

    const reviewable = await reviewableLine(order, line);
    if (!reviewable) throw new OrderError('Only a delivered, paid lens can be reviewed', 'conflict');
    if (hasLiveReview(reviewable.review)) throw new OrderError('This line already has a review', 'conflict');

    // Each reference must be a file this member uploaded, and together within a Review's limits.
    const stored = await Promise.all(mediaIds.map((m) => catalog.getReviewMedia(m)));
    if (stored.some((m) => m?.userId !== userId)) throw new OrderError('Unknown media', 'validation_failed', 'media');
    const media = stored.map((m, i) => ({ type: m!.type, url: `/api/reviews/media/${mediaIds[i]}` }));
    for (const type of ['image', 'video'] as const) {
      if (media.filter((m) => m.type === type).length > REVIEW_MEDIA_LIMITS[type].maxCount) {
        throw new OrderError('Up to 5 photos and 1 video', 'validation_failed', 'media');
      }
    }

    const { product, variant } = reviewable;
    const { name } = await mockAccount.get(userId);
    return catalog.createReview({
      ...fields,
      productId: product.id,
      author: shortName(name),
      variantLabel: line.variantLabel ?? variant.label ?? variant.colorLabel,
      media,
      authorUserId: userId,
      orderId: order.id,
      lineKey,
    });
  },

  /**
   * The member's delivered, paid order lines of this product with no live Review, newest order first.
   * The same rules `writeReview` enforces, so a picker never offers a line it would refuse.
   */
  async reviewableLines(userId: string, slug: string): Promise<EligibleLine[]> {
    if (!(await catalog.getProductBySlug(slug))) throw new OrderError(`No product with slug "${slug}"`, 'not_found');
    const eligible: EligibleLine[] = [];
    for (const order of await mockOrders.list(userId)) {
      for (const line of order.lines) {
        const reviewable = await reviewableLine(order, line);
        if (reviewable?.product.slug !== slug || hasLiveReview(reviewable.review)) continue;
        const { variant } = reviewable;
        eligible.push({
          orderId: order.id, orderCode: order.code, placedAt: order.placedAt, lineKey: line.lineKey,
          variantLabel: line.variantLabel ?? variant.label ?? variant.colorLabel ?? '',
        });
      }
    }
    return eligible;
  },

  /** Only a not-yet-packed order can be cancelled; ownership is the route's check. */
  async cancel(id: string): Promise<Order> {
    const order = store.get(id);
    if (!order) throw new OrderError('order not found', 'validation_failed');
    if (order.status !== 'placed' && order.status !== 'confirmed') {
      throw new OrderError(`a ${order.status} order cannot be cancelled`, 'conflict');
    }
    order.status = 'cancelled';
    return order;
  },

  /** Order Lookup (ADR-0022): by Order Code alone, public, leniently normalized. */
  async findByCode(code: string): Promise<Order | null> {
    const normalized = normalizeOrderCode(code);
    if (!normalized) return null;
    const order = [...store.values()].find((o) => o.code.toUpperCase() === normalized);
    return order ? expireStaleQr(order) : null;
  },

  /**
   * The QR page's actions, by Order Code (#205): "Tôi đã chuyển khoản" confirms the
   * transfer (mocked, no bank webhook), "Đổi sang COD" switches the method, and an
   * expired QR can be renewed. Null for an unknown code.
   */
  async updatePayment(code: string, action: PaymentAction): Promise<Order | null> {
    const order = await mockOrders.findByCode(code);
    if (!order) return null;
    const { payment } = order;
    if (payment.method !== 'qr' || payment.status === 'paid') {
      throw new OrderError(`a ${payment.method} ${payment.status} order cannot change its payment`, 'conflict');
    }
    if (action === 'cod') {
      order.payment = { method: 'cod', status: 'pending' };
    } else if (action === 'confirm') {
      if (payment.status === 'expired') throw new OrderError('this QR has expired', 'conflict');
      payment.status = 'paid';
    } else {
      if (payment.status !== 'expired') throw new OrderError('the current QR is still live', 'conflict');
      order.payment = {
        method: 'qr', status: 'pending',
        intent: await payments.createIntent({ method: 'qr' }),
        renewedAt: new Date().toISOString(),
      };
    }
    return order;
  },
};

/**
 * A QR order still awaiting its transfer when the hold runs out is expired (#205).
 * Applied on read: the mock has no scheduler, and a real backend would do this itself.
 */
function expireStaleQr(order: Order): Order {
  const { payment } = order;
  if (order.status === 'placed' && payment.method === 'qr' && payment.status === 'pending' && Date.now() >= qrExpiresAt(order)) {
    payment.status = 'expired';
  }
  return order;
}

export type Orders = typeof mockOrders;

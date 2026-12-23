import { randomBytes } from 'node:crypto';
import { orders as seedOrders, users as seedUsers } from '@/content/mock';
import { phoneKey } from '@/lib/api/schemas/auth';
import { pricing } from '@/lib/api/resources/pricing';
import { catalog } from '@/lib/api/resources/catalog';
import { payments } from '@/lib/api/resources/payments';
// The mocks themselves, not the resource indexes: they reach back here through auth's, and an index evaluated mid-cycle reads its mock before it exists.
import { addSpend } from '@/lib/api/resources/loyalty/mock';
import { mockAccount } from '@/lib/api/resources/account/mock';
import type { LoyaltyCard, Order, OrderAction, OrderList, PaymentAction, PlaceOrderRequest, PublicOrder, StoredOrder } from '@/lib/api/schemas/orders';
import type { OrderStatus } from '@/lib/orders/statuses';
import { ORDERS_PAGE_SIZE, orderInTab, tabRecord, type OrderTab } from '@/lib/orders/display-status';
import { normalizeOrderCode } from '@/lib/api/schemas/orders';
import { checkoutReadSchema, type CheckoutRead } from '@/lib/api/schemas/checkout';
import { qrExpiresAt } from '@/lib/orders/qr-hold';
import { lensesIn, purchaseUnitOf } from '@/lib/api/schemas/rx';

/** The loyalty card's words as the frames draw them (ADR 0041, 1098:77651 and 1097:69421); the backend writes these in the real thing. */
// Members see tier progress too (no points, designer answer 1).
// shortcut: Vietnamese only, whatever the locale; the backend writes it in the shopper's language.
const LOYALTY_CARD: LoyaltyCard = {
  title: 'Bạn sắp lên hạng Vip Vilenser',
  body: 'Còn 3.750.000đ nữa để lên SVIP Vilenser — giảm 15% mọi đơn và được tặng 01 đôi lens 6 tháng vào tháng sinh nhật',
};

/** Thrown by the mock so the route handler can map it to an envelope. */
export class OrderError extends Error {
  constructor(message: string, readonly code: 'validation_failed' | 'conflict' | 'not_found', readonly field?: string) {
    super(message);
    this.name = 'OrderError';
  }
}

/** The sales channel the mock sends on every order (ADR 0041, display only): the storefront. */
const SALES_CHANNEL = 'Website';

// In-memory state, keyed by order id. Resets on every server restart, which
// is correct for a mock. `place()` writes into it; `list()` (and #11's
// `get()`/tracking methods) read from it — same mutable-mock-state
// precedent as lib/api/resources/auth/mock.ts.
// structuredClone, not a shallow `{ ...o }` — seed orders share nested
// objects (content/mock/orders.ts reuses the same address literal across
// several orders), so a shallow copy would let a future in-place mutation
// (#11's status updates) corrupt the shared fixture and survive a reset.
let store = seededStore();
/** The Loyalty Phone each order was placed with, by order id: kept here so no order read carries it. A seed order has none. */
const loyaltyPhones = new Map<string, string>();

/**
 * The Order Actions each status allows: the backend's rule, which the pages never hold (ADR 0039, backend-expectations
 * "Account pages"). A packed order can still be cancelled (designer answer 6); a returned one allows nothing.
 */
export const ORDER_ACTIONS: Record<OrderStatus, OrderAction[]> = {
  placed: ['cancel'],
  confirmed: ['cancel', 'buy-again'],
  packed: ['cancel', 'buy-again'],
  shipped: ['received'],
  out_for_delivery: ['received'],
  delivered: ['return', 'buy-again'],
  cancelled: ['buy-again'],
  returned: [],
};

/** An order as the API reads it: the stored order plus the actions its status allows. */
const withActions = (order: StoredOrder): Order => ({ ...order, actions: ORDER_ACTIONS[order.status] });

/** As the history list reads it: an order that can still be cancelled offers no buy-again there, only on its detail (note `1355:26380`). */
const asListed = (order: StoredOrder): Order => {
  const read = withActions(order);
  return read.actions.includes('cancel') ? { ...read, actions: read.actions.filter((a) => a !== 'buy-again') } : read;
};

/** Test helper — restores the fixture state between cases. */
export function resetMockOrdersState(): void {
  store = seededStore();
  loyaltyPhones.clear();
}

/**
 * The seed orders, with ADR-0026's one-time backfill already applied: the accounts that verified a
 * phone before joining shipped are the seeded ones, and building the store is the mock's release step.
 */
function seededStore(): Map<string, StoredOrder> {
  const seeded = new Map<string, StoredOrder>(seedOrders.map((o) => [o.id, { ...structuredClone(o), salesChannel: SALES_CHANNEL }]));
  for (const u of seedUsers) if (u.phone) joinIn(seeded, u.phone, u.id);
  return seeded;
}

/** Joins every guest order placed with this phone to the account, for good (ADR-0026). Joined orders have a userId, so a second call finds nothing. */
function joinIn(orders: Map<string, StoredOrder>, phone: string, userId: string): number {
  const key = phoneKey(phone);
  const joining = [...orders.values()].filter((o) => !o.userId && phoneKey(o.address.phone) === key);
  for (const o of joining) o.userId = userId;
  return joining.length;
}

/** The phone an order counts toward: its Loyalty Phone, or its recipient's when it has none (ADR-0044). */
const phoneOf = (order: StoredOrder) => loyaltyPhones.get(order.id) ?? order.address.phone;

/** The orders counted under a phone, whatever their status, oldest first: the mock backend's own, for the Loyalty Lookup. */
export function ordersToward(phone: string): StoredOrder[] {
  return [...store.values()].filter((o) => phoneKey(phoneOf(o)) === phoneKey(phone)).sort((a, b) => a.placedAt.localeCompare(b.placedAt));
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
   * is quoted against the submitted address and the picked Shipping Option
   * rather than any client fee; an option the province does not offer is a
   * `not_found` from pricing, as for the preview.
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
        shipping: { province: input.address.province, optionId: input.shippingOptionId },
        voucherCode: input.voucherCode,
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

    const order: StoredOrder = {
      id: randomId('order'),
      code: randomOrderCode(),
      status: 'placed',
      placedAt: new Date().toISOString(),
      lines,
      totals: {
        subtotal: priced.subtotal,
        // A Bundle's saving and a Spend Tier's amount off are money off too, so the order's totals still add up.
        discount: priced.discount + (priced.productDiscount ?? 0),
        appliedVouchers: priced.appliedVouchers,
        shipping: priced.shipping,
        total: priced.total,
        // Present whenever any line priced, and the guard above means at
        // least one did — an all-unavailable cart never reaches here.
        currency: priced.currency!,
      },
      ...(priced.gifts?.length ? { gifts: priced.gifts } : {}),
      address: input.address,
      ...(priced.shippingMethod ? { shippingMethod: priced.shippingMethod } : {}),
      salesChannel: SALES_CHANNEL,
      payment: {
        method: input.paymentMethod,
        status: 'pending',
        // COD places with no intent (ADR-0025).
        ...(input.paymentMethod === 'cod' ? {} : { intent: await payments.createIntent({ method: input.paymentMethod }) }),
      },
      loyaltyCard: LOYALTY_CARD,
      ...(input.note ? { note: input.note } : {}),
      ...(userId ? { userId } : input.email ? { guestEmail: input.email } : {}),
    };
    store.set(order.id, order);

    loyaltyPhones.set(order.id, input.loyaltyPhone);

    // What the backend does on placement (ADR-0028): a member's payment method is remembered, and a failure
    // never turns a placed order into an error the shopper might retry into a duplicate.
    if (userId) await mockAccount.update(userId, { preferredPaymentMethod: order.payment.method }).catch(() => {});
    return withActions(order);
  },

  /**
   * A logged-in shopper's order history: one tab's page of 10, most recently placed first, and the count of every
   * tab. A page past the end answers the last one, so a stale address never shows an empty list.
   */
  async list(userId: string, { tab = 'all', page = 1 }: { tab?: OrderTab; page?: number } = {}): Promise<OrderList> {
    const mine = [...store.values()].filter((o) => o.userId === userId).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
    const inTab = mine.filter((o) => orderInTab(o.status, tab));
    const pageCount = Math.max(1, Math.ceil(inTab.length / ORDERS_PAGE_SIZE));
    const shown = Math.min(Math.max(1, page), pageCount);
    return {
      orders: inTab.slice((shown - 1) * ORDERS_PAGE_SIZE, shown * ORDERS_PAGE_SIZE).map(asListed),
      page: shown,
      pageCount,
      counts: tabRecord((t) => mine.filter((o) => orderInTab(o.status, t)).length),
    };
  },

  /** The checkout read: the member's default Address, else the last Order's (designer answer 10). */
  async checkoutRead(userId: string): Promise<CheckoutRead> {
    const saved = (await mockAccount.listAddresses(userId)).addresses.find((a) => a.isDefault);
    const [last] = [...store.values()].filter((o) => o.userId === userId).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
    // The parse drops what only the Address Book holds (`id`, `isDefault`).
    return checkoutReadSchema.parse({ address: saved ?? last?.address });
  },

  /** Looked up by id alone — the route handler is what enforces ownership (issue #11). */
  async get(id: string): Promise<Order | null> {
    const order = store.get(id);
    return order ? withActions(order) : null;
  },

  /** Called when an account verifies its phone (ADR-0026). Returns how many joined. */
  async joinGuestOrders(phone: string, userId: string): Promise<number> {
    return joinIn(store, phone, userId);
  },

  /** Only an order that allows `cancel` (up to packed) can be cancelled; ownership is the route's check. */
  async cancel(id: string): Promise<Order> {
    const order = store.get(id);
    if (!order) throw new OrderError('order not found', 'validation_failed');
    if (!ORDER_ACTIONS[order.status].includes('cancel')) {
      throw new OrderError(`a ${order.status} order cannot be cancelled`, 'conflict');
    }
    order.status = 'cancelled';
    return withActions(order);
  },

  /**
   * The member says it arrived: only an order that allows `received` (shipped, out for delivery) becomes delivered,
   * which is when cash on delivery is paid; ownership is the route's check. Delivery is when its total counts toward its Loyalty Phone's tier, once
   * (ADR-0044); an order with none counts toward its recipient's phone.
   */
  async received(id: string): Promise<Order> {
    const order = store.get(id);
    if (!order) throw new OrderError('order not found', 'not_found');
    if (!ORDER_ACTIONS[order.status].includes('received')) {
      throw new OrderError(`a ${order.status} order cannot be marked received`, 'conflict');
    }
    order.status = 'delivered';
    // Cash is taken at the door.
    if (order.payment.method === 'cod') order.payment.status = 'paid';
    addSpend(phoneOf(order), order.totals.total);
    return withActions(order);
  },

  /**
   * Order Lookup (ADR-0022), public: an Order Code first, then a Carrier Tracking Code. `viewerId` is the session's member, who
   * may own the order. The Order Code is a secret and shows everything; the carrier's is on the parcel, so only the owner sees all.
   */
  async lookUp(code: string, viewerId: string | null): Promise<PublicOrder | null> {
    const byOrderCode = await mockOrders.findByCode(code);
    const order = byOrderCode ?? findByCarrierTrackingCode(code);
    if (!order) return null;
    const ownedByViewer = order.userId === viewerId;
    return byOrderCode || ownedByViewer ? { ...order, paid: isPaid(order), ownedByViewer } : maskedRead(order);
  },

  /** The stored order by its Order Code, leniently normalized. Never by a Carrier Tracking Code: the QR page reads and cancels by this. */
  async findByCode(code: string): Promise<StoredOrder | null> {
    const normalized = normalizeOrderCode(code);
    if (!normalized) return null;
    const order = [...store.values()].find((o) => o.code.toUpperCase() === normalized);
    return order ? expireStaleQr(order) : null;
  },

  /**
   * The QR page's actions, by Order Code (#205, #411): "Chuyển khoản thành công" confirms
   * the transfer (mocked, no bank webhook), "Huỷ đơn hàng" cancels an unpaid QR order, and an
   * expired QR can be renewed. Null for an unknown code.
   */
  async updatePayment(code: string, action: PaymentAction): Promise<StoredOrder | null> {
    const order = await mockOrders.findByCode(code);
    if (!order) return null;
    const { payment } = order;
    if (payment.method !== 'qr' || payment.status === 'paid' || order.status === 'cancelled') {
      throw new OrderError(`a ${order.status === 'cancelled' ? 'cancelled' : `${payment.method} ${payment.status}`} order cannot change its payment`, 'conflict');
    }
    if (action === 'cancel') {
      await mockOrders.cancel(order.id);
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

const isPaid = (order: StoredOrder) => order.payment.status === 'paid';

/** Read as leniently as an Order Code. */
function findByCarrierTrackingCode(code: string): StoredOrder | undefined {
  const normalized = normalizeOrderCode(code);
  return normalized ? [...store.values()].find((o) => o.carrierTrackingCode?.toUpperCase() === normalized) : undefined;
}

/**
 * What someone who read the parcel's label gets (ADR-0022, amended). The fields of the order, its lines and totals are named one by one,
 * so one added later stays out until it is let in here. A line's key is replaced because it spells out the powers (`lineKey()`).
 */
function maskedRead(order: StoredOrder): PublicOrder {
  const { id, status, placedAt, gifts, shippingMethod, carrierTrackingCode, salesChannel, address } = order;
  const { subtotal, discount, shipping, total, currency } = order.totals;
  const digits = address.phone.replace(/\D/g, '');
  return {
    id, status, placedAt, gifts, shippingMethod, carrierTrackingCode, salesChannel,
    // The amounts only: a used Voucher names the order it went to, code and all (`usedOn`).
    totals: { subtotal, discount, shipping, total, currency, appliedVouchers: [] },
    // No character of the secret, nor its length: it finds nothing when looked up.
    code: 'VVM-********',
    lines: order.lines.map(({ variantId, quantity, unitPrice, lineTotal, currency, discountPercent, compareAtUnitPrice, purchaseUnit, variantLabel }, i) => ({
      lineKey: `line-${i + 1}`, variantId, quantity, unitPrice, lineTotal, currency, discountPercent, compareAtUnitPrice, purchaseUnit, variantLabel,
    })),
    address: {
      // Each word's first letter; a one-letter word shows none.
      recipient: address.recipient.normalize('NFC').trim().split(/\s+/).map((word) => `${word.length > 1 ? word[0] : ''}***`).join(' '),
      // The last three digits; none of a number too short to hide the rest.
      phone: `**** *** ${digits.length < 9 ? '' : digits.slice(-3)}`.trim(),
      province: address.province,
    },
    paid: isPaid(order),
    ownedByViewer: false,
  };
}

/**
 * A QR order still awaiting its transfer when the hold runs out is expired (#205).
 * Applied on read: the mock has no scheduler, and a real backend would do this itself.
 */
function expireStaleQr(order: StoredOrder): StoredOrder {
  const { payment } = order;
  if (order.status === 'placed' && payment.method === 'qr' && payment.status === 'pending' && Date.now() >= qrExpiresAt(order)) {
    payment.status = 'expired';
  }
  return order;
}

export type Orders = typeof mockOrders;

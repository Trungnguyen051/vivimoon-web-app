import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { OrderStatus } from '@/lib/orders/statuses';
import type { OrderTab } from '@/lib/orders/display-status';

// Every catalogue product is `requiresRx`, and pricing refuses a line for one
// without a prescription — so every real-variant fixture line carries this.
const RX = { sameBothEyes: true, right: { sph: -2.5 }, left: { sph: -2.5 } };

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => { jar.set(name, value); },
    delete: (name: string) => { jar.delete(name); },
  }),
}));

process.env.AUTH_COOKIE_SECRET = 'test-secret';

const { GET, POST } = await import('./route');
const { signSession } = await import('@/lib/auth/cookie');
const { envelopeSchema } = await import('@/lib/api/schemas/common');
const { orderSchema, orderListSchema } = await import('@/lib/api/schemas/orders');
const { ORDER_ACTIONS } = await import('@/lib/api/resources/orders/mock');
const { ORDER_TABS, ORDERS_PAGE_SIZE, orderInTab } = await import('@/lib/orders/display-status');
const { resetMockOrdersState } = await import('@/lib/api/resources/orders/mock');

function signIn(userId = 'u-001') { jar.set('vivimoon_session', signSession(userId)); }

const ADDRESS = {
  recipient: 'Alice Nguyen',
  phone: '0900000000',
  line1: '1 Le Loi',
  ward: 'Bến Nghé',
  province: 'Hồ Chí Minh',
};

const BASELINE_LINES = [
  { lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 2, rx: RX },
  { lineKey: 'l2', variantId: 'p-hazel-monthly-brown-30', quantity: 1, rx: RX },
];

function req(body: unknown): Request {
  return new Request('http://localhost/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    lines: BASELINE_LINES, address: ADDRESS, email: 'alice@example.com', paymentMethod: 'qr', loyaltyPhone: '0911111111', shippingOptionId: 'standard',
    ...overrides,
  };
}

const get = (query = '') => GET(new Request(`http://localhost/api/orders${query}`));
type Listed = { orders: { id: string; status: OrderStatus; userId?: string; actions: string[] }[]; page: number; pageCount: number; counts: Record<OrderTab, number> };
const read = async (query = '') => (await (await get(query)).json()).data as Listed;

describe('GET /api/orders', () => {
  beforeEach(() => { jar.clear(); resetMockOrdersState(); });

  it('redirects a signed-out visitor to unauthorized', async () => {
    const res = await get();
    const body = await res.json();
    expect(res.status).toBe(401);
    expect(body.error.code).toBe('unauthorized');
  });

  it("returns the signed-in shopper's seeded orders as a page without placing any", async () => {
    signIn('u-001');
    const res = await get();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(orderListSchema.safeParse(body.data).success).toBe(true);
    expect(body.data.orders.length).toBeGreaterThan(0);
    expect(body.data.page).toBe(1);
    for (const order of body.data.orders) expect(order.userId).toBe('u-001');
  });

  it('carries on every order the actions its status allows', async () => {
    signIn('u-001');
    const { orders } = await read();
    const seen = new Set(orders.map((o) => o.status));
    for (const status of seen) {
      const actions = orders.filter((o) => o.status === status).map((o) => o.actions);
      expect(new Set(actions.map((a) => a.join())).size, `every ${status} order allows the same actions`).toBe(1);
      // Except buy-again beside a cancel, which only the detail offers.
      const allowed = ORDER_ACTIONS[status];
      expect(actions[0]).toEqual(allowed.includes('cancel') ? ['cancel'] : allowed);
    }
    expect(seen.size, 'the seeds cover several statuses').toBeGreaterThan(3);
  });

  it('answers a count for every tab, "all" included, that matches what the tab lists', async () => {
    signIn('u-001');
    const { counts } = await read();
    expect(Object.keys(counts).sort()).toEqual([...ORDER_TABS].sort());
    for (const tab of ORDER_TABS) {
      const listed = await read(`?status=${tab}`);
      expect(listed.orders.length, tab).toBe(counts[tab]);
      expect(listed.orders.every((o) => orderInTab(o.status, tab)), tab).toBe(true);
    }
  });

  it('reads a malformed or absent status as "all" and a malformed page as 1', async () => {
    signIn('u-001');
    const all = await read();
    for (const query of ['?status=nope', '?status=', '?status=all&status=cancelled&page=-3', '?page=abc', '?page=0', '?page=1.5', '?status=pending&status=all']) {
      const result = await read(query);
      expect(result.page, query).toBe(1);
      if (query.includes('nope') || query === '?status=' || query.startsWith('?page')) expect(result.orders.map((o) => o.id), query).toEqual(all.orders.map((o) => o.id));
    }
    // A repeated param reads as its first value.
    expect((await read('?status=pending&status=all')).orders.every((o) => orderInTab(o.status, 'pending'))).toBe(true);
  });

  it('pages by 10, and the page past the end answers the last one', async () => {
    signIn('u-001');
    for (let i = 0; i < 12; i++) await POST(req(validBody()));
    const first = await read();
    expect(first.orders).toHaveLength(ORDERS_PAGE_SIZE);
    expect(first.pageCount).toBe(Math.ceil(first.counts.all / ORDERS_PAGE_SIZE));
    expect(first.pageCount).toBeGreaterThan(1);
    const second = await read('?page=2');
    expect(second.page).toBe(2);
    expect(new Set([...first.orders, ...second.orders].map((o) => o.id)).size).toBe(first.orders.length + second.orders.length);
    expect((await read('?page=99')).page).toBe(first.pageCount);
  });

  it('includes, once, the guest order placed with the phone a seeded account verified before joining shipped (ADR-0026 backfill)', async () => {
    signIn('u-001'); // verified 0912345678; the seeded guest order typed it as "0912 345 678"
    const ids = async () => (await read()).orders.map((o) => o.id);
    // Read twice: the backfill must not join or list it a second time.
    for (let r = 0; r < 2; r++) expect((await ids()).filter((id) => id === 'order-seed-9')).toEqual(['order-seed-9']);
    signIn('u-002');
    expect(await ids()).not.toContain('order-seed-9');
  });

  it('is empty, not an error, for a user with no orders', async () => {
    signIn('u-no-orders');
    const res = await get();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.orders).toEqual([]);
    expect(body.data.counts.all).toBe(0);
  });

  it('shows an order placed during the session immediately after placement, with its actions', async () => {
    signIn('u-001');
    const placed = await (await POST(req(validBody()))).json();
    expect(orderSchema.safeParse(placed.data).success).toBe(true);
    expect(placed.data.actions).toEqual(['cancel']);
    expect((await read()).orders.some((o) => o.id === placed.data.id)).toBe(true);
  });
});

describe('POST /api/orders', () => {
  beforeEach(() => { jar.clear(); resetMockOrdersState(); });

  it('returns a schema-valid envelope for a guest order', async () => {
    const res = await POST(req(validBody()));
    const body = await res.json();
    expect(res.status).toBe(200);
    const result = envelopeSchema(orderSchema).safeParse(body);
    expect(result.success, JSON.stringify(result.success ? null : result.error.issues)).toBe(true);
    expect(body.data.guestEmail).toBe('alice@example.com');
    expect(body.data.userId).toBeUndefined();
  });

  it('attaches the user id when a session is present', async () => {
    signIn('u-001');
    const body = await (await POST(req(validBody()))).json();
    expect(body.data.userId).toBe('u-001');
    expect(body.data.guestEmail).toBeUndefined();
  });

  it('rejects a malformed body with 400 validation_failed', async () => {
    const res = await POST(req(validBody({ lines: [] })));
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body.error.code).toBe('validation_failed');
  });

  // ADR-0012: placement refuses rather than quietly placing a smaller order.
  it('400s an order containing a line that is no longer available', async () => {
    const res = await POST(req(validBody({ lines: [{ lineKey: 'l1', variantId: 'ghost', quantity: 1 }] })));
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body.error.code).toBe('validation_failed');
  });

  // ADR-0025: QR / COD / e-wallet; COD needs no payment intent.
  it('places a COD order with no payment intent', async () => {
    const body = await (await POST(req(validBody({ paymentMethod: 'cod' })))).json();
    expect(body.ok).toBe(true);
    expect(body.data.payment.method).toBe('cod');
    expect(body.data.payment.intent).toBeUndefined();
  });

  it('gives a QR order the QR intent and an e-wallet order the redirect intent', async () => {
    const qr = await (await POST(req(validBody({ paymentMethod: 'qr' })))).json();
    expect(qr.data.payment.intent.qrCode).toBeTruthy();
    expect(qr.data.payment.intent.redirectUrl).toBeUndefined();
    const ewallet = await (await POST(req(validBody({ paymentMethod: 'ewallet' })))).json();
    expect(ewallet.data.payment.intent.redirectUrl).toBeTruthy();
    expect(ewallet.data.payment.intent.qrCode).toBeUndefined();
  });

  it('refuses SePay, which has left the picker', async () => {
    const res = await POST(req(validBody({ paymentMethod: 'sepay' })));
    expect(res.status).toBe(400);
  });

  it('places a guest order without an email', async () => {
    const { email: _email, ...noEmail } = validBody();
    const body = await (await POST(req(noEmail))).json();
    expect(body.ok).toBe(true);
    expect(body.data.guestEmail).toBeUndefined();
  });

  it('requires the Loyalty Phone and a Shipping Option', async () => {
    const { loyaltyPhone: _p, ...noPhone } = validBody();
    expect((await POST(req(noPhone))).status).toBe(400);
    const { shippingOptionId: _o, ...noOption } = validBody();
    expect((await POST(req(noOption))).status).toBe(400);
    expect((await POST(req(validBody({ loyaltyPhone: '123' })))).status).toBe(400);
  });

  it('charges the picked Shipping Option and refuses one the province does not offer', async () => {
    const express = await (await POST(req(validBody({ shippingOptionId: 'express' })))).json();
    expect(express.data.shippingMethod).toBe('express');
    const unknown = await POST(req(validBody({ shippingOptionId: 'drone' })));
    expect(unknown.status).toBe(404);
  });

  it('no longer takes or stores a notification channel', async () => {
    const body = await (await POST(req(validBody({ notificationChannel: 'sms' })))).json();
    expect(body.data.notificationChannel).toBeUndefined();
  });

  it('stores the order note', async () => {
    const body = await (await POST(req(validBody({ note: 'Giao giờ hành chính' })))).json();
    expect(body.data.note).toBe('Giao giờ hành chính');
  });
});

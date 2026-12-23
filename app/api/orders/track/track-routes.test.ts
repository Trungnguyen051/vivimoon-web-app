import { describe, it, expect, beforeEach, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
  }),
}));

process.env.AUTH_COOKIE_SECRET = 'test-secret';

const { GET } = await import('./route');
const payment = await import('@/app/api/orders/payment/route');
const { signSession } = await import('@/lib/auth/cookie');
const { mockOrders, resetMockOrdersState } = await import('@/lib/api/resources/orders/mock');
const { paymentActionSchema } = await import('@/lib/api/schemas/orders');
const { vouchers } = await import('@/content/mock');
const { lineKey } = await import('@/lib/cart/line-key');
const { paymentStatusSchema } = await import('@/lib/api/schemas/payments');

// VVM-SEED0001 is a seeded order (content/mock/orders.ts). Whoever holds an Order
// Code reads the order (ADR-0022), so a member's order resolves like any other.
function lookup(code?: string): Promise<Response> {
  const url = new URL('http://localhost/api/orders/track');
  if (code !== undefined) url.searchParams.set('code', code);
  return GET(new Request(url));
}

describe('GET /api/orders/track?code=', () => {
  beforeEach(() => { jar.clear(); resetMockOrdersState(); });

  it('returns the order for a matching Order Code', async () => {
    const res = await lookup('VVM-SEED0001');
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.code).toBe('VVM-SEED0001');
  });

  it("never reveals the order's owner, email or payment to a code holder", async () => {
    const body = await (await lookup('VVM-SEED0001')).json();
    expect(body.data).not.toHaveProperty('userId');
    expect(body.data).not.toHaveProperty('guestEmail');
    expect(body.data).not.toHaveProperty('payment');
  });

  it('keeps the sales channel and carries no Order Actions (the tracking result draws "Nền tảng" and no buttons)', async () => {
    const body = await (await lookup('VVM-SEED0001')).json();
    expect(body.data.salesChannel).toBe('Website');
    expect(body.data).not.toHaveProperty('actions');
  });

  // VVM-SEED0001 is u-001's.
  it.each([
    ['its owner', 'u-001', true],
    ['another member', 'u-002', false],
    ['a visitor', null, false],
  ])('tells %s whether the order is theirs', async (_who, userId, owned) => {
    if (userId) jar.set('vivimoon_session', signSession(userId));
    const { data } = await (await lookup('VVM-SEED0001')).json();
    expect(data.ownedByViewer).toBe(owned);
    expect(data).not.toHaveProperty('userId');
  });

  it('says a guest order nobody has joined is nobody\'s, to a member and to a visitor', async () => {
    const guest = await mockOrders.place({
      lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, purchaseUnit: 'single', rx: { sph: -2.5 } }],
      address: { recipient: 'Alice Nguyen', phone: '0900000000', line1: '1 Le Loi', ward: 'Bến Nghé', province: 'Hồ Chí Minh' },
      paymentMethod: 'cod', loyaltyPhone: '0911111111', shippingOptionId: 'standard',
    }, null);
    expect((await (await lookup(guest.code)).json()).data.ownedByViewer).toBe(false);
    jar.set('vivimoon_session', signSession('u-001'));
    expect((await (await lookup(guest.code)).json()).data.ownedByViewer).toBe(false);
  });

  it.each(paymentStatusSchema.options)('says whether an order whose payment is %s is paid, and nothing else about the payment', async (status) => {
    (await mockOrders.findByCode('VVM-SEED0003'))!.payment.status = status;
    const { data } = await (await lookup('VVM-SEED0003')).json();
    expect(data.paid).toBe(status === 'paid');
    expect(data).not.toHaveProperty('payment');
  });

  it('tolerates a leading #, lowercase and stray spaces', async () => {
    const res = await lookup('  #vvm-seed0001 ');
    expect(res.status).toBe(200);
  });

  it('404s an unknown code', async () => {
    const res = await lookup('VVM-NOPE0000');
    expect(res.status).toBe(404);
  });

  it('rejects a missing or blank code', async () => {
    expect((await lookup()).status).toBe(400);
    expect((await lookup('  # ')).status).toBe(400);
  });
});

// The code printed on the parcel is no secret: only the signed-in owner reads the order in full by it (ADR-0022, amended).
describe('GET /api/orders/track?code= by Carrier Tracking Code', () => {
  const CARRIER_TRACKING_CODE = 'SPX000472';
  const RECIPIENT = 'Lê Hoàng Yến';
  const PHONE = '0987123456';
  let code: string;

  /** u-001's order, sent to someone else, with everything a masked read must leave out: a pair and a single with powers, a note, a loyalty phone. */
  beforeEach(async () => {
    jar.clear();
    resetMockOrdersState();
    const pair = { right: { sph: -2.5 }, left: { sph: -3.25 } };
    const single = { sph: -4.75 };
    const placed = await mockOrders.place({
      lines: [
        { lineKey: lineKey('p-aqua-daily-30', pair), variantId: 'p-aqua-daily-30', quantity: 1, purchaseUnit: 'pair', rx: { ...pair, sameBothEyes: false } },
        { lineKey: lineKey('p-aqua-daily-30', single), variantId: 'p-aqua-daily-30', quantity: 2, purchaseUnit: 'single', rx: single },
      ],
      address: { recipient: RECIPIENT, phone: PHONE, line1: '27 Hàng Gai', ward: 'Hoàn Kiếm', province: 'Hà Nội' },
      note: 'Gọi trước khi giao', email: 'yen@example.vn',
      paymentMethod: 'qr', loyaltyPhone: '0911222333', shippingOptionId: 'standard',
    }, 'u-001');
    code = placed.code;
    Object.assign((await mockOrders.findByCode(code))!, { status: 'shipped', carrierTrackingCode: CARRIER_TRACKING_CODE, placedAt: '2026-08-05T12:00:00.000Z' });
    // A used Voucher names the order it was used on, code and all.
    const voucher = { ...vouchers[0], usedOn: { orderId: placed.id, orderCode: code, usedAt: '2026-08-05T12:00:00.000Z' } };
    (await mockOrders.findByCode(code))!.totals.appliedVouchers = [voucher];
  });

  const signIn = (userId: string | null) => { if (userId) jar.set('vivimoon_session', signSession(userId)); };
  const NOT_THE_OWNER = [['a visitor', null], ['another member', 'u-002']] as const;

  it('gives the signed-in owner everything their Order Code gives them', async () => {
    signIn('u-001');
    const byCarrierTrackingCode = await (await lookup(CARRIER_TRACKING_CODE)).json();
    expect(byCarrierTrackingCode.data.ownedByViewer).toBe(true);
    expect(byCarrierTrackingCode.data.address.line1).toBe('27 Hàng Gai');
    expect(byCarrierTrackingCode).toEqual(await (await lookup(code)).json());
  });

  it.each(NOT_THE_OWNER)('sends %s none of the real name, phone, street, ward, powers, note or Order Code, anywhere in the body', async (_who, userId) => {
    signIn(userId);
    const res = await lookup(CARRIER_TRACKING_CODE);
    expect(res.status).toBe(200);
    const body = (await res.text()).normalize('NFC');
    const secrets = [
      ...RECIPIENT.split(' '), PHONE, PHONE.slice(0, 7), '0987 123 456', '27 Hàng Gai', 'Hoàn Kiếm', '2.5', '3.25', '4.75', '"sph', 'sph.', '"rx',
      'Gọi trước', 'yen@example.vn', '0911222333', code, code.replace('VVM-', ''), vouchers[0].code, 'u-001',
    ];
    expect(secrets.filter((s) => body.includes(s))).toEqual([]);
  });

  it.each(NOT_THE_OWNER)('masks who it is for to %s and shows the products, totals, status and carrier code', async (_who, userId) => {
    signIn('u-001');
    const full = (await (await lookup(CARRIER_TRACKING_CODE)).json()).data;
    jar.clear();
    signIn(userId);
    const { data } = await (await lookup(CARRIER_TRACKING_CODE)).json();
    expect(data).toMatchObject({
      code: 'VVM-********', ownedByViewer: false, status: 'shipped', carrierTrackingCode: CARRIER_TRACKING_CODE, totals: { ...full.totals, appliedVouchers: [] }, placedAt: full.placedAt,
      address: { recipient: 'L*** H*** Y***', phone: '**** *** 456', province: 'Hà Nội' },
    });
    const facts = (l: Record<string, unknown>) => ({ ...l, lineKey: undefined, rx: undefined });
    expect(data.lines.map(facts)).toEqual(full.lines.map(facts));
    // Two lines of one product stay two lines.
    expect(new Set(data.lines.map((l: { lineKey: string }) => l.lineKey)).size).toBe(2);
  });

  it.each([
    [' Ý  Nhi ', '113', '*** N***', '**** ***'],
    ['Y\u0301 Nhi', '987123456', '*** N***', '**** *** 456'],
    ['Lê Yến', '(+84) 987 123 456', 'L*** Y***', '**** *** 456'],
  ])('masks a guest order nobody has joined to everyone, however the name and phone were typed (%s, %s)', async (recipient, phone, maskedName, maskedPhone) => {
    const order = (await mockOrders.findByCode(code))!;
    delete order.userId;
    order.address = { ...order.address, recipient, phone };
    signIn('u-001');
    const { data } = await (await lookup(CARRIER_TRACKING_CODE)).json();
    expect(data.ownedByViewer).toBe(false);
    expect(data.address).toEqual({ recipient: maskedName, phone: maskedPhone, province: 'Hà Nội' });
  });

  it('keeps the Order Code a bearer secret: a visitor holding it reads the whole public order', async () => {
    const { data } = await (await lookup(code)).json();
    expect(data).toMatchObject({ code, note: 'Gọi trước khi giao', address: { recipient: RECIPIENT, phone: PHONE, line1: '27 Hàng Gai', ward: 'Hoàn Kiếm' } });
  });

  it('reads the carrier code as leniently as an Order Code', async () => {
    expect((await lookup(' #spx000472 ')).status).toBe(200);
  });

  it('matches an Order Code before a Carrier Tracking Code', async () => {
    (await mockOrders.findByCode('VVM-SEED0004'))!.carrierTrackingCode = code;
    expect((await (await lookup(code)).json()).data.code).toBe(code);
  });

  it('finds nothing by the masked Order Code, here or on the QR page, which takes no carrier code either', async () => {
    const masked = (await (await lookup(CARRIER_TRACKING_CODE)).json()).data.code;
    expect((await lookup(masked)).status).toBe(404);
    for (const typed of [masked, CARRIER_TRACKING_CODE]) {
      const read = await payment.GET(new Request(`http://localhost/api/orders/payment?code=${encodeURIComponent(typed)}`));
      expect(read.status).toBe(404);
      for (const action of paymentActionSchema.options) {
        const acted = await payment.POST(new Request('http://localhost/api/orders/payment', { method: 'POST', body: JSON.stringify({ code: typed, action }) }));
        expect(acted.status).toBe(404);
      }
    }
  });
});

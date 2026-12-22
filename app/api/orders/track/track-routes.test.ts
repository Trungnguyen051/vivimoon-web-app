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
const { mockOrders, resetMockOrdersState } = await import('@/lib/api/resources/orders/mock');
const { paymentStatusSchema } = await import('@/lib/api/schemas/payments');

// VVM-SEED0001 is a seeded order (content/mock/orders.ts). Order Lookup is by
// Order Code alone (ADR-0022), so a member's order resolves like any other.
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

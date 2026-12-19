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
const { resetMockVouchersState } = await import('@/lib/api/resources/vouchers/mock');
const { users } = await import('@/content/mock');
const { voucherSchema } = await import('@/lib/api/schemas/cart');

function signIn(userId = 'u-001') { jar.set('vivimoon_session', signSession(userId)); }

describe('GET /api/vouchers', () => {
  beforeEach(() => { jar.clear(); resetMockVouchersState(); });

  it('401s without a session', async () => {
    const res = await GET();
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('unauthorized');
  });

  it('lists only active, unexpired vouchers, including memberOnly ones, for an existing account', async () => {
    signIn();
    const body = await (await GET()).json();
    const codes: string[] = body.data.map((v: { code: string }) => v.code);

    expect(codes).toContain('SUMMER10');
    expect(codes).toContain('SAVE15');
    expect(codes).toContain('MEMBER20'); // memberOnly — a signed-in shopper sees it

    expect(codes).not.toContain('USED5OFF'); // status: used
    expect(codes).not.toContain('EXPIRED50'); // status: expired
    expect(codes).not.toContain('STALE-ACTIVE60'); // active flag stale, past expiresAt
  });

  it('each voucher carries code, description, discount shape, minSpend, and expiry', async () => {
    signIn();
    const body = await (await GET()).json();
    const summer = body.data.find((v: { code: string }) => v.code === 'SUMMER10');
    expect(summer).toMatchObject({
      code: 'SUMMER10',
      description: expect.any(String),
      type: 'percent',
      value: 10,
      minSpend: 250_000,
      expiresAt: expect.any(String),
    });
  });

  it('gives every existing mock account the same list it saw before the wallet', async () => {
    const lists = [];
    for (const { id } of users) {
      signIn(id);
      lists.push((await (await GET()).json()).data);
    }
    for (const list of lists) expect(list).toEqual(lists[0]);
  });

  it("gives a new account the two vouchers the welcome frame draws, as its own wallet", async () => {
    signIn('u-brand-new');
    const wallet = (await (await GET()).json()).data;
    expect(wallet.map((v: { title: string }) => v.title)).toEqual(['Giảm 50K cho đơn đầu tiên', 'Miễn phí vận chuyển']);
    expect(wallet[0]).toMatchObject({ code: 'VIVI10', type: 'fixed', value: 50_000, minSpend: 300_000, status: 'active' });
    expect(wallet[1]).toMatchObject({ type: 'shipping', status: 'active' });
    expect(wallet[1].minSpend).toBeUndefined();
    for (const v of wallet) voucherSchema.parse(v);
    // "HSD: 30 ngày kể từ hôm nay".
    const days = (Date.parse(wallet[0].expiresAt) - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThanOrEqual(30);
  });

  it("keeps one member's wallet apart from another's, and steady between reads", async () => {
    signIn('u-brand-new');
    const first = (await (await GET()).json()).data;
    expect((await (await GET()).json()).data).toEqual(first);
    signIn('u-001');
    const codes = (await (await GET()).json()).data.map((v: { code: string }) => v.code);
    expect(codes).not.toContain('VIVI10');
  });
});

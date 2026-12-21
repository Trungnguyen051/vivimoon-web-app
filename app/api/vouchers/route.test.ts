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
const { users, orders } = await import('@/content/mock');
const { walletSchema } = await import('@/lib/api/schemas/cart');
const { WALLET_TABS, WALLET_TAB_OF } = await import('@/lib/vouchers/wallet');

function signIn(userId = 'u-001') { jar.set('vivimoon_session', signSession(userId)); }
const read = (query = '') => GET(new Request(`http://localhost/api/vouchers${query}`));
/** The wallet read of `?tab=` (the default tab when `tab` is undefined), parsed by the schema the page reads it with. */
const wallet = async (tab?: string) => walletSchema.parse((await (await read(tab === undefined ? '' : `?tab=${tab}`)).json()).data);

describe('GET /api/vouchers', () => {
  beforeEach(() => { jar.clear(); resetMockVouchersState(); });

  it('401s without a session', async () => {
    const res = await read();
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('unauthorized');
  });

  it('answers { vouchers, counts } with a count for every tab, and each tab lists the vouchers its status puts there', async () => {
    signIn();
    const counts = (await wallet()).counts;
    expect(Object.keys(counts)).toEqual([...WALLET_TABS]);
    for (const tab of WALLET_TABS) {
      const { vouchers } = await wallet(tab);
      expect(vouchers.length).toBe(counts[tab]);
      expect(vouchers.length, `a seeded account holds some in ${tab}`).toBeGreaterThan(0);
      for (const v of vouchers) expect(WALLET_TAB_OF[v.status]).toBe(tab);
    }
  });

  it.each([undefined, 'available', 'bogus', '', 'USED', 'used%20'])('reads ?tab=%s as the available tab unless it names another', async (tab) => {
    signIn();
    const named = WALLET_TABS.find((t) => t === tab) ?? 'available';
    expect((await wallet(tab)).vouchers).toEqual((await wallet(named)).vouchers);
  });

  it('reads a repeated ?tab= by its first value', async () => {
    signIn();
    const res = await read('?tab=used&tab=expired');
    expect(walletSchema.parse((await res.json()).data).vouchers).toEqual((await wallet('used')).vouchers);
  });

  it('lists only active, unexpired vouchers under "available", including memberOnly ones, for an existing account', async () => {
    signIn();
    const codes = (await wallet()).vouchers.map((v) => v.code);

    expect(codes).toContain('SUMMER10');
    expect(codes).toContain('SAVE15');
    expect(codes).toContain('MEMBER20'); // memberOnly: a signed-in shopper sees it

    expect(codes).not.toContain('USED5OFF'); // status: used
    expect(codes).not.toContain('EXPIRED50'); // status: expired
    expect(codes).not.toContain('STALE-ACTIVE60'); // active flag stale, past expiresAt
  });

  it('each voucher carries code, description, discount shape, minSpend, and expiry', async () => {
    signIn();
    const summer = (await wallet()).vouchers.find((v) => v.code === 'SUMMER10');
    expect(summer).toMatchObject({
      code: 'SUMMER10',
      description: expect.any(String),
      type: 'percent',
      value: 10,
      minSpend: 250_000,
      expiresAt: expect.any(String),
    });
  });

  it('sends the terms lines of a voucher that has them, and none for one that has not', async () => {
    signIn();
    const { vouchers } = await wallet();
    expect(vouchers.find((v) => v.code === 'SUMMER10')?.terms?.length).toBeGreaterThan(1);
    expect(vouchers.find((v) => v.code === 'SAVE15')?.terms).toBeUndefined();
  });

  it('sends daysLeft only within 3 days of expiry, as the whole days left', async () => {
    signIn();
    const { vouchers } = await wallet();
    const soon = vouchers.filter((v) => v.daysLeft !== undefined);
    expect(soon.map((v) => v.code)).toEqual(['FREESHIP30']);
    expect(soon[0].daysLeft).toBe(2);
    for (const v of vouchers.filter((v) => v.daysLeft === undefined)) expect(Date.parse(v.expiresAt) - Date.now()).toBeGreaterThan(3 * 86_400_000);
  });

  it('lists a used voucher with the order it went to, and an expired one past its date, each under its own tab', async () => {
    signIn();
    const used = (await wallet('used')).vouchers;
    const delivered = orders.find((o) => o.userId === 'u-001' && o.status === 'delivered')!;
    expect(used).toHaveLength(1);
    expect(used[0]).toMatchObject({ status: 'used', usedOn: { orderId: delivered.id, orderCode: delivered.code, usedAt: expect.any(String) } });
    const expired = (await wallet('expired')).vouchers;
    expect(expired.length).toBeGreaterThan(0);
    for (const v of expired) expect(Date.parse(v.expiresAt)).toBeLessThan(Date.now());
  });

  it('gives every existing mock account the same available list, the vouchers it saw before the wallet and the wallet-only ones', async () => {
    const lists = [];
    for (const { id } of users) {
      signIn(id);
      lists.push((await wallet()).vouchers);
    }
    for (const list of lists) expect(list).toEqual(lists[0]);
  });

  it('gives an account with no delivered order no used voucher, so its used tab is empty', async () => {
    const withNone = users.find((u) => !orders.some((o) => o.userId === u.id && o.status === 'delivered'));
    expect(withNone).toBeDefined();
    signIn(withNone!.id);
    const { counts, vouchers } = await wallet('used');
    expect(counts.used).toBe(0);
    expect(vouchers).toEqual([]);
  });

  it("gives a new account the two vouchers the welcome frame draws, as its own wallet", async () => {
    signIn('u-brand-new');
    const { vouchers, counts } = await wallet();
    expect(counts).toEqual({ available: 2, used: 0, expired: 0 });
    expect(vouchers.map((v) => v.title)).toEqual(['Giảm 50K cho đơn đầu tiên', 'Miễn phí vận chuyển']);
    expect(vouchers[0]).toMatchObject({ code: 'VIVI10', type: 'fixed', value: 50_000, minSpend: 300_000, status: 'active' });
    expect(vouchers[1]).toMatchObject({ type: 'shipping', status: 'active' });
    expect(vouchers[1].minSpend).toBeUndefined();
    // "HSD: 30 ngày kể từ hôm nay".
    const days = (Date.parse(vouchers[0].expiresAt) - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThanOrEqual(30);
    expect(vouchers[0].daysLeft).toBeUndefined();
  });

  it("keeps one member's wallet apart from another's, and steady between reads", async () => {
    signIn('u-brand-new');
    const first = await wallet();
    expect(await wallet()).toEqual(first);
    signIn('u-001');
    expect((await wallet()).vouchers.map((v) => v.code)).not.toContain('VIVI10');
  });
});

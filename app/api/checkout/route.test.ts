import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => { jar.set(name, value); },
    delete: (name: string) => { jar.delete(name); },
  }),
}));

process.env.AUTH_COOKIE_SECRET = 'test-secret';

const { GET } = await import('./route');
const { signSession } = await import('@/lib/auth/cookie');
const { mockOrders, resetMockOrdersState } = await import('@/lib/api/resources/orders/mock');
const { resetMockAddressesState } = await import('@/lib/api/resources/account/mock');

const signIn = (userId: string) => { jar.set('vivimoon_session', signSession(userId)); };
const read = async () => (await (await GET()).json()).data;
const at = (province: string, line1: string) => ({ recipient: 'Minh Anh', phone: '0901234567', line1, ward: 'Bến Nghé', province });
const order = (address: ReturnType<typeof at>) => mockOrders.place({
  lines: [{ lineKey: 'a', variantId: 'p-aqua-daily-30', quantity: 1, rx: { sameBothEyes: false, left: { sph: -2.5 }, right: { sph: -3 } } }],
  address, loyaltyPhone: address.phone, shippingOptionId: 'express', paymentMethod: 'cod',
}, 'u-003');

describe('GET /api/checkout', () => {
  beforeEach(() => { jar.clear(); resetMockAddressesState(); resetMockOrdersState(); });
  afterEach(() => { vi.useRealTimers(); });

  it('401s without a session', async () => {
    expect((await GET()).status).toBe(401);
  });

  it("answers the member's default Address, over the address of an Order", async () => {
    signIn('u-001');
    expect(await read()).toEqual({ address: { recipient: 'Nguyễn Thị Mai', phone: '0912345678', email: 'mai@example.vn', line1: '12 Lê Lợi', ward: 'Bến Nghé', province: 'Hồ Chí Minh' } });
  });

  it('with no saved Address, answers the address of the last Order', async () => {
    signIn('u-003');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    await order(at('Hồ Chí Minh', '1 Older Street'));
    vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));
    await order(at('Hồ Chí Minh', '2 Newer Street'));
    expect(await read()).toEqual({ address: at('Hồ Chí Minh', '2 Newer Street') });
  });

  it('with neither, answers no Address', async () => {
    signIn('u-003');
    expect(await read()).toEqual({});
  });
});

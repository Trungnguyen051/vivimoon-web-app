import { describe, it, expect, beforeEach, vi } from 'vitest';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
  }),
}));

process.env.AUTH_COOKIE_SECRET = 'test-secret';

const { POST } = await import('./route');
const { signSession } = await import('@/lib/auth/cookie');
const { resetMockOrdersState, mockOrders, ORDER_ACTIONS } = await import('@/lib/api/resources/orders/mock');
const { ORDER_STATUSES } = await import('@/lib/orders/statuses');

function signIn(userId = 'u-001') { jar.set('vivimoon_session', signSession(userId)); }
function params(id: string) { return { params: Promise.resolve({ id }) }; }
const post = (id: string) => POST(new Request('http://x', { method: 'POST' }), params(id));

// Seeds (u-001): 1 placed, 2 confirmed, 3 shipped, 4 delivered, 5 cancelled; (u-002): 6 packed.
describe('POST /api/orders/[id]/received', () => {
  beforeEach(() => { jar.clear(); resetMockOrdersState(); });

  it('401s without a session', async () => {
    expect((await post('order-seed-3')).status).toBe(401);
  });

  it('marks a shipped order delivered and answers it with its new actions', async () => {
    signIn();
    const res = await post('order-seed-3');
    expect(res.status).toBe(200);
    expect((await res.json()).data).toMatchObject({ id: 'order-seed-3', status: 'delivered', actions: ORDER_ACTIONS.delivered });
    expect((await mockOrders.get('order-seed-3'))?.status).toBe('delivered');
  });

  it('marks an out-for-delivery order (u-002) delivered', async () => {
    signIn('u-002');
    const res = await post('order-seed-7');
    expect(res.status).toBe(200);
    expect((await res.json()).data.status).toBe('delivered');
  });

  // Every seeded order, whoever owns it: received works for exactly the statuses whose Order Actions list it, and refuses the rest with 409.
  it.each(ORDER_STATUSES)('a %s order is marked received exactly when it allows received', async (status) => {
    const seeded = [...(await mockOrders.list('u-001')).orders, ...(await mockOrders.list('u-002')).orders].find((o) => o.status === status)!;
    signIn(seeded.userId!);
    const res = await post(seeded.id);
    expect(res.status).toBe(ORDER_ACTIONS[status].includes('received') ? 200 : 409);
  });

  it('answers a refusal with the conflict code', async () => {
    signIn();
    const res = await post('order-seed-4');
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe('conflict');
  });

  it('refuses a second press: the order is delivered already', async () => {
    signIn();
    expect((await post('order-seed-3')).status).toBe(200);
    expect((await post('order-seed-3')).status).toBe(409);
  });

  it("404s another shopper's order", async () => {
    signIn('u-002');
    expect((await post('order-seed-3')).status).toBe(404);
  });
});

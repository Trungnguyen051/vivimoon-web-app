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
const { resetMockOrdersState } = await import('@/lib/api/resources/orders/mock');
const { CANCEL_NOTE_MAX, CANCEL_REASONS } = await import('@/lib/api/schemas/orders');
import type { CancelReason } from '@/lib/api/schemas/orders';

function signIn(userId = 'u-001') { jar.set('vivimoon_session', signSession(userId)); }
function params(id: string) { return { params: Promise.resolve({ id }) }; }
const post = (id: string, body: unknown = { reason: 'change-product' }) =>
  POST(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }), params(id));
/** A body for every reason: `other` carries its note, the rest carry none. */
const bodyFor = (reason: CancelReason) => (reason === 'other' ? { reason, note: 'Không còn nhu cầu' } : { reason });

// Seeds (u-001): 1 placed, 2 confirmed, 3 shipped, 4 delivered, 5 cancelled; (u-002): 6 packed.
describe('POST /api/orders/[id]/cancel', () => {
  beforeEach(() => { jar.clear(); resetMockOrdersState(); });

  it('401s without a session', async () => {
    expect((await post('order-seed-1')).status).toBe(401);
  });

  it.each(['order-seed-1', 'order-seed-2'])('cancels %s (placed/confirmed)', async (id) => {
    signIn();
    const res = await post(id);
    expect(res.status).toBe(200);
    expect((await res.json()).data.status).toBe('cancelled');
  });

  it.each(CANCEL_REASONS)('cancels with the reason %s and answers the cancelled order with its new actions', async (reason) => {
    signIn();
    const res = await post('order-seed-1', bodyFor(reason));
    expect(res.status).toBe(200);
    expect((await res.json()).data).toMatchObject({ id: 'order-seed-1', status: 'cancelled', actions: ['buy-again'] });
  });

  it('takes a note of exactly 200 characters, trimmed', async () => {
    signIn();
    const res = await post('order-seed-1', { reason: 'other', note: `  ${'a'.repeat(CANCEL_NOTE_MAX)}  ` });
    expect(res.status).toBe(200);
  });

  it.each([
    ['no reason', {}],
    ['an unknown reason', { reason: 'bored' }],
    ['"other" without a note', { reason: 'other' }],
    ['"other" with a blank note', { reason: 'other', note: '   ' }],
    ['a note of 201 characters', { reason: 'other', note: 'a'.repeat(CANCEL_NOTE_MAX + 1) }],
    ['a note with another reason', { reason: 'duplicate', note: 'x' }],
  ])('400s %s and leaves the order alone', async (_name, body) => {
    signIn();
    const res = await post('order-seed-1', body);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('validation_failed');
    signIn();
    expect((await post('order-seed-1')).status).toBe(200);
  });

  it('400s a request with no body', async () => {
    signIn();
    const res = await POST(new Request('http://x', { method: 'POST' }), params('order-seed-1'));
    expect(res.status).toBe(400);
  });

  it('cancels a packed order too (designer answer 6), as the one rule behind the order\'s `cancel` action', async () => {
    signIn('u-002');
    const res = await post('order-seed-6');
    expect(res.status).toBe(200);
    expect((await res.json()).data.status).toBe('cancelled');
  });

  it.each(['order-seed-3', 'order-seed-4', 'order-seed-5'])('rejects %s with 409', async (id) => {
    signIn();
    const res = await post(id);
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe('conflict');
  });

  it("404s another shopper's order", async () => {
    signIn('u-002');
    expect((await post('order-seed-1')).status).toBe(404);
  });
});

import { vi } from 'vitest';
import { mockOrders, OrderError, resetMockOrdersState } from '@/lib/api/resources/orders/mock';

type Envelope = { ok: true; data: unknown } | { ok: false; error: { code: string; message: string } };

/**
 * The browser's `fetch` for an order and its actions, answered by the house orders mock the way the order, cancel and received routes answer
 * (`{ ok, data }`, a refusal with its code). `answer` replaces an answer; a promise it returns holds the request until it settles,
 * so a test can press a button twice while the first request is in flight. Every call is in the returned mock.
 */
export function stubOrderApi(answer?: (path: string, body: unknown) => Envelope | undefined | Promise<Envelope | undefined>) {
  resetMockOrdersState();
  const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const forced = await answer?.(path, body);
    if (forced) return Response.json(forced);
    const [, id, action] = /\/api\/orders\/([^/]+)(?:\/(cancel|received))?$/.exec(path)!;
    if (!action) return Response.json({ ok: true, data: await mockOrders.get(id) });
    try {
      return Response.json({ ok: true, data: action === 'cancel' ? await mockOrders.cancel(id) : await mockOrders.received(id) });
    } catch (error) {
      if (!(error instanceof OrderError)) throw error;
      return Response.json({ ok: false, error: { code: error.code, message: error.message } });
    }
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** The `[path, body]` of every request the stub saw. */
export const requests = (fetchMock: ReturnType<typeof stubOrderApi>) =>
  fetchMock.mock.calls.map(([path, init]) => [path, init?.body ? JSON.parse(String(init.body)) : undefined] as const);

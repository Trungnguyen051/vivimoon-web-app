import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { homePath, locales } from '@/lib/i18n/config';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import { apiRequest } from './client';

function mockFetch(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }),
  );
}

afterEach(() => { vi.unstubAllGlobals(); });

describe('apiRequest', () => {
  it('returns data on a success envelope', async () => {
    vi.stubGlobal('fetch', mockFetch({ ok: true, data: { id: 'u1' } }));
    const result = await apiRequest<{ id: string }>('/api/x');
    expect(result).toEqual({ ok: true, data: { id: 'u1' } });
  });

  it('returns the error envelope on a 4xx rather than throwing', async () => {
    vi.stubGlobal('fetch', mockFetch({ ok: false, error: { code: 'unauthorized', message: 'nope' } }, 401));
    const result = await apiRequest('/api/x');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('unauthorized');
  });

  it('normalizes a non-JSON response into an internal error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>502</html>', { status: 502 })));
    const result = await apiRequest('/api/x');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('internal');
  });

  it('normalizes a network failure into an internal error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const result = await apiRequest('/api/x');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('internal');
  });

  // React draws at once what is set within an `input` event, which wrote the old value over what was just typed (#658).
  it.each([
    ['an answer', () => Promise.resolve({ json: () => Promise.resolve({ ok: true, data: null }) })],
    ['a failure', () => Promise.reject(new Error('offline'))],
  ])('hands over %s in a task of its own, never within the event it lands in', async (_, answer) => {
    vi.stubGlobal('fetch', vi.fn(answer));
    const handedOver = vi.fn();
    const request = apiRequest('/api/x').then(handedOver);
    // More promise turns than an answer needs, and no task: what can still run within the event.
    for (let turn = 0; turn < 50; turn++) await Promise.resolve();
    expect(handedOver).not.toHaveBeenCalled();
    await request;
    expect(handedOver).toHaveBeenCalledOnce();
  });

  it('sends JSON and the same-origin credentials the session cookie needs', async () => {
    const spy = mockFetch({ ok: true, data: null });
    vi.stubGlobal('fetch', spy);
    await apiRequest('/api/x', { method: 'POST', body: { a: 1 } });
    const [, init] = spy.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"a":1}');
    expect(init.credentials).toBe('same-origin');
    expect(init.headers['content-type']).toBe('application/json');
  });
});

/** A session that ends mid-task (spec #343, "Entry points"): one rule here, not one per caller. */
describe('apiRequest, when the API says "not signed in"', () => {
  const USER = { id: 'u1', name: 'Mai', phone: '0900000000' };
  const notSignedIn = () => mockFetch({ ok: false, error: { code: 'unauthorized', message: 'Sign in first' } }, 401);

  beforeEach(() => {
    window.history.replaceState(null, '', '/vi/product/hazel');
    useAuthStore.setState({ isOpen: false, step: 'sign-in', leaveTo: undefined });
    useSessionStore.setState({ user: USER, status: 'authenticated' });
  });

  it('clears a signed-in session and opens the pop-up on sign-in, still returning the failure to the caller', async () => {
    vi.stubGlobal('fetch', notSignedIn());
    const result = await apiRequest('/api/account/favorites', { method: 'POST', body: { productId: 'p1' } });
    expect(result).toMatchObject({ ok: false, error: { code: 'unauthorized' } });
    expect(useSessionStore.getState()).toMatchObject({ user: null, status: 'anonymous' });
    expect(useAuthStore.getState()).toMatchObject({ isOpen: true, step: 'sign-in', leaveTo: undefined });
  });

  it.each(locales)('on an account address in %s, closing without signing in goes Home, as the signed-out frame does', async (locale) => {
    window.history.replaceState(null, '', `/${locale}/account/profile`);
    vi.stubGlobal('fetch', notSignedIn());
    await apiRequest('/api/account', { method: 'PATCH', body: {} });
    expect(useAuthStore.getState()).toMatchObject({ isOpen: true, step: 'sign-in', leaveTo: homePath(locale) });
  });

  it.each(['anonymous', 'unknown'] as const)('leaves a %s session alone: a guest\'s background request opens nothing', async (status) => {
    useSessionStore.setState({ user: null, status });
    vi.stubGlobal('fetch', notSignedIn());
    await apiRequest('/api/account/favorites');
    expect(useAuthStore.getState().isOpen).toBe(false);
    expect(useSessionStore.getState().status).toBe(status);
  });

  it('leaves the auth routes to the pop-up: a refused sign-in is not a session that ended', async () => {
    vi.stubGlobal('fetch', notSignedIn());
    await apiRequest('/api/auth/password', { method: 'POST', body: {} });
    expect(useAuthStore.getState().isOpen).toBe(false);
    expect(useSessionStore.getState().status).toBe('authenticated');
  });

  it('opens nothing on any other failure', async () => {
    vi.stubGlobal('fetch', mockFetch({ ok: false, error: { code: 'forbidden', message: 'no' } }, 403));
    await apiRequest('/api/account/favorites');
    expect(useAuthStore.getState().isOpen).toBe(false);
    expect(useSessionStore.getState().status).toBe('authenticated');
  });
});

import { beforeEach, describe, it, expect, vi } from 'vitest';
import { readAccount } from './read-account';

const selfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: selfFetch }));
const notFound = vi.hoisted(() => vi.fn(() => { throw new Error('NEXT_NOT_FOUND'); }));
vi.mock('next/navigation', () => ({ notFound }));

const answer = (body: unknown) => selfFetch.mockResolvedValue(new Response(JSON.stringify(body)));

beforeEach(() => {
  selfFetch.mockReset();
  notFound.mockClear();
});

describe('readAccount', () => {
  it('answers the data of a successful read', async () => {
    answer({ ok: true, data: { id: 'u-1' } });
    await expect(readAccount('/api/account')).resolves.toEqual({ id: 'u-1' });
    expect(selfFetch).toHaveBeenCalledWith('/api/account');
  });

  it('answers null when the API knows no session, so the layout shows the signed-out frame', async () => {
    answer({ ok: false, error: { code: 'unauthorized', message: 'Signed out' } });
    await expect(readAccount('/api/account')).resolves.toBeNull();
    expect(notFound).not.toHaveBeenCalled();
  });

  it('sends a read the API does not know to the not-found page', async () => {
    answer({ ok: false, error: { code: 'not_found', message: 'No such order' } });
    await expect(readAccount('/api/orders/x')).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFound).toHaveBeenCalledOnce();
  });

  it('throws any other failure with its message, for the error boundary', async () => {
    answer({ ok: false, error: { code: 'server_error', message: 'Down' } });
    await expect(readAccount('/api/account')).rejects.toThrow('Down');
    expect(notFound).not.toHaveBeenCalled();
  });
});

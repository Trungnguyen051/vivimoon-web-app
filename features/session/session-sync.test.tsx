import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import { apiRequest } from '@/lib/api/client';
import { SessionSync } from './session-sync';
import { useSessionStore } from './session-store';

vi.mock('@/lib/api/client', () => ({ apiRequest: vi.fn() }));

const remembered = () => localStorage.getItem('vivimoon-signed-in');

describe('SessionSync', () => {
  beforeEach(() => {
    localStorage.clear();
    useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000' });
    useSessionStore.setState({ user: null, status: 'unknown' });
  });

  it('a check that says signed out is remembered', async () => {
    vi.mocked(apiRequest).mockResolvedValue({ ok: true, data: { user: null } });
    render(<SessionSync />);
    await waitFor(() => expect(useSessionStore.getState().status).toBe('anonymous'));
    expect(remembered()).toBe('0');
  });

  it('a check that fails draws the page signed out, and leaves what the device remembers', async () => {
    vi.mocked(apiRequest).mockResolvedValue({ ok: false, error: { code: 'internal', message: 'x' } });
    render(<SessionSync />);
    await waitFor(() => expect(useSessionStore.getState().status).toBe('anonymous'));
    expect(remembered()).toBe('1');
  });

  it.each([
    ['says signed out', { ok: true, data: { user: null } }],
    ['fails', { ok: false, error: { code: 'internal', message: 'x' } }],
  ])('a check that %s after the shopper signed in does not undo the sign-in', async (_, late) => {
    let answer!: (value: unknown) => void;
    vi.mocked(apiRequest).mockReturnValue(new Promise((resolve) => { answer = resolve; }) as never);
    render(<SessionSync />);
    act(() => useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000' }));
    await act(async () => answer(late));
    expect(useSessionStore.getState().status).toBe('authenticated');
    expect(remembered()).toBe('1');
  });
});

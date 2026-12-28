import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FavoriteButton } from './favorite-button';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import { en } from '@/lib/i18n/dictionaries/en';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { AuthPopupMount, authDialog, signInThroughPopup } from '@/tests/auth-popup';
import { lastToast, resetToasts } from '@/tests/toasts';
import { useFavoritesStore } from '@/features/account/favorites-store';
import { products } from '@/content/mock';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));
const push = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ usePathname: () => '/vi', useRouter: () => ({ push, refresh }) }));

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const ok = (data: unknown) => Promise.resolve(new Response(JSON.stringify({ ok: true, data })));
const unauthorized = () => Promise.resolve(new Response(JSON.stringify({ ok: false, error: { code: 'unauthorized', message: 'x' } }), { status: 401 }));

const HAZEL = products.find((p) => p.id === 'p-hazel-monthly')!;
const MEMBER = { id: 'u-001', name: 'Mai', phone: '0912345678' };
const renderHeart = (locale: Locale = 'en') =>
  render(<><FavoriteButton product={HAZEL} dict={getDictionary(locale).favorites} /><AuthPopupMount locale={locale} /></>);
// `hidden`: while the pop-up is open, the page under it is hidden from assistive tech.
const heart = (locale: Locale = 'en') => screen.getByRole('button', { name: getDictionary(locale).favorites.add, hidden: true });

beforeEach(() => {
  track.mockClear();
  push.mockReset();
  refresh.mockReset();
  fetchMock.mockReset();
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useAuthStore.setState({ isOpen: false, step: 'sign-in' });
  resetToasts();
  useFavoritesStore.setState({ removed: new Set() });
});

describe('FavoriteButton', () => {
  it.each(locales)('opens sign-in over the page for a guest, and favourites nothing, in %s', async (locale) => {
    renderHeart(locale);
    await userEvent.click(heart(locale));
    expect(await authDialog()).toHaveAccessibleName(getDictionary(locale).auth.signInTitle);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('after signing in there, the guest is on the same page, signed in, and the lens is not favourited for them', async () => {
    fetchMock.mockImplementation((url: string) => (url === '/api/auth/login' ? ok({ user: MEMBER }) : ok([])));
    renderHeart();
    await userEvent.click(heart());
    await signInThroughPopup('en', MEMBER.phone);
    expect(useSessionStore.getState().status).toBe('authenticated');
    expect(refresh).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();
    // Signed in, the heart reads the member's favourites; it adds none.
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST').map(([url]) => url)).toEqual(['/api/auth/login']);
    expect(heart()).toHaveAttribute('aria-pressed', 'false');
  });

  it('opens sign-in for a member whose session ended, leaving the heart off', async () => {
    useSessionStore.getState().setUser(MEMBER);
    fetchMock.mockImplementation((_url: string, init?: RequestInit) => (init?.method === 'POST' ? unauthorized() : ok([])));
    renderHeart();
    await userEvent.click(heart());
    expect(await authDialog()).toHaveAccessibleName(en.auth.signInTitle);
    expect(heart()).toHaveAttribute('aria-pressed', 'false');
  });

  it.each(locales)('says so in the red toast when the save fails, and leaves the heart as it was, in %s', async (locale) => {
    useSessionStore.getState().setUser(MEMBER);
    fetchMock.mockImplementation((_url: string, init?: RequestInit) => (init?.method === 'POST'
      ? Promise.resolve(new Response(JSON.stringify({ ok: false, error: { code: 'internal', message: 'x' } }), { status: 500 }))
      : ok([])));
    renderHeart(locale);
    await userEvent.click(heart(locale));
    expect(lastToast()).toMatchObject({ tone: 'error', message: getDictionary(locale).favorites.saveFailed });
    expect(heart(locale)).toHaveAttribute('aria-pressed', 'false');
    expect(track).not.toHaveBeenCalled();
  });

  it('turns on only once the save has succeeded, not on the press', async () => {
    useSessionStore.getState().setUser(MEMBER);
    let save!: () => void;
    const saved = new Promise<void>((resolve) => { save = resolve; });
    fetchMock.mockImplementation((_url: string, init?: RequestInit) => (init?.method === 'POST' ? saved.then(() => ok(null)) : ok([])));
    renderHeart();
    await userEvent.click(heart());
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
    expect(heart()).toHaveAttribute('aria-pressed', 'false');
    expect(track).not.toHaveBeenCalled();
    save();
    await vi.waitFor(() => expect(heart()).toHaveAttribute('aria-pressed', 'true'));
    expect(track).toHaveBeenCalledExactlyOnceWith({
      name: 'add_to_wishlist', params: { items: [expect.objectContaining({ item_id: HAZEL.id, item_name: HAZEL.name, quantity: 1 })] },
    });
  });

  it('shows no toast when the session ended: the sign-in pop-up is the answer', async () => {
    useSessionStore.getState().setUser(MEMBER);
    fetchMock.mockImplementation((_url: string, init?: RequestInit) => (init?.method === 'POST' ? unauthorized() : ok([])));
    renderHeart();
    await userEvent.click(heart());
    await authDialog();
    expect(lastToast()).toBeUndefined();
  });

  it('records a saved removal, and forgets it when the lens is hearted again', async () => {
    useSessionStore.getState().setUser(MEMBER);
    fetchMock.mockImplementation((_url: string, init?: RequestInit) => ok(init?.method ? null : [{ id: HAZEL.id }]));
    renderHeart();
    await vi.waitFor(() => expect(heart()).toHaveAttribute('aria-pressed', 'true'));
    await userEvent.click(heart());
    expect(useFavoritesStore.getState().removed.has(HAZEL.id)).toBe(true);
    expect(track).not.toHaveBeenCalled();
    await userEvent.click(heart());
    expect(useFavoritesStore.getState().removed.has(HAZEL.id)).toBe(false);
  });

  /** The favourites are on their way until `land`; a save answers at once. */
  const lateList = () => {
    let land!: (saved: { id: string }[]) => Promise<void>;
    const list = new Promise<Response>((resolve) => { land = async (saved) => act(async () => resolve(await ok(saved))); });
    fetchMock.mockImplementation((_url: string, init?: RequestInit) => (init?.method ? ok(null) : list));
    return (saved: { id: string }[]) => land(saved);
  };

  it('stays on when the list read before the tap arrives after it (B13)', async () => {
    useSessionStore.getState().setUser(MEMBER);
    const land = lateList();
    renderHeart();
    await userEvent.click(heart());
    expect(heart()).toHaveAttribute('aria-pressed', 'true');
    await land([]);
    expect(heart()).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(heart());
    expect(fetchMock).toHaveBeenLastCalledWith(`/api/account/favorites/${HAZEL.id}`, expect.objectContaining({ method: 'DELETE' }));
  });

  it('follows the late list when the tap could not be saved', async () => {
    useSessionStore.getState().setUser(MEMBER);
    const land = lateList();
    const saved = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((url: string, init?: RequestInit) => (init?.method ? Promise.resolve(new Response('{}', { status: 500 })) : saved(url, init)));
    renderHeart();
    await userEvent.click(heart());
    await land([{ id: HAZEL.id }]);
    expect(heart()).toHaveAttribute('aria-pressed', 'true');
  });

  it('goes off when the member signs out on the page (B14)', async () => {
    useSessionStore.getState().setUser(MEMBER);
    fetchMock.mockImplementation(() => ok([{ id: HAZEL.id }]));
    renderHeart();
    await vi.waitFor(() => expect(heart()).toHaveAttribute('aria-pressed', 'true'));
    act(() => useSessionStore.getState().clear());
    expect(heart()).toHaveAttribute('aria-pressed', 'false');
  });

  it('reads the favourites afresh when the same member signs in again: one was taken out elsewhere', async () => {
    useSessionStore.getState().setUser(MEMBER);
    fetchMock.mockImplementation(() => ok([{ id: HAZEL.id }]));
    renderHeart();
    await vi.waitFor(() => expect(heart()).toHaveAttribute('aria-pressed', 'true'));
    act(() => useSessionStore.getState().clear());
    fetchMock.mockImplementation(() => ok([]));
    await act(async () => useSessionStore.getState().setUser(MEMBER));
    await vi.waitFor(() => expect(heart()).toHaveAttribute('aria-pressed', 'false'));
  });

  it('shows nothing of the last member to another one who signs in over the page (B4)', async () => {
    useSessionStore.getState().setUser(MEMBER);
    fetchMock.mockImplementation(() => ok([{ id: HAZEL.id }]));
    renderHeart();
    await vi.waitFor(() => expect(heart()).toHaveAttribute('aria-pressed', 'true'));
    const land = lateList();
    act(() => useSessionStore.getState().setUser({ ...MEMBER, id: 'u-002' }));
    expect(heart()).toHaveAttribute('aria-pressed', 'false');
    await land([{ id: HAZEL.id }]);
    expect(heart()).toHaveAttribute('aria-pressed', 'true');
  });
});

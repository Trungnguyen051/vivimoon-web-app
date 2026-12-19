import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FavoriteButton } from './favorite-button';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import { en } from '@/lib/i18n/dictionaries/en';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { AuthPopupMount, authDialog, signInThroughPopup } from '@/tests/auth-popup';

const push = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ usePathname: () => '/vi', useRouter: () => ({ push, refresh }) }));

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const ok = (data: unknown) => Promise.resolve(new Response(JSON.stringify({ ok: true, data })));
const unauthorized = () => Promise.resolve(new Response(JSON.stringify({ ok: false, error: { code: 'unauthorized', message: 'x' } }), { status: 401 }));

const MEMBER = { id: 'u-001', name: 'Mai', phone: '0912345678' };
const renderHeart = (locale: Locale = 'en') =>
  render(<><FavoriteButton productId="p-hazel" dict={getDictionary(locale).favorites} iconOnly /><AuthPopupMount locale={locale} /></>);
// `hidden`: while the pop-up is open, the page under it is hidden from assistive tech.
const heart = (locale: Locale = 'en') => screen.getByRole('button', { name: getDictionary(locale).favorites.add, hidden: true });

beforeEach(() => {
  push.mockReset();
  refresh.mockReset();
  fetchMock.mockReset();
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useAuthStore.setState({ isOpen: false, step: 'sign-in' });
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
});

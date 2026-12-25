import { readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { homePath, locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import { AuthPopup } from '@/features/auth/auth-popup';
import { ToastHost } from '@/features/toast/toast-host';
import { lastToast, resetToasts } from '@/tests/toasts';
import { SEGMENT_ROOT } from '@/tests/route-tree';
import AccountLayout from './layout';

/**
 * A signed-out visit to an account address (spec #343, "Entry points"; ADR 0030): no redirect to
 * a sign-in address, an empty account frame, and the pop-up open on sign-in over it.
 */
const nav = vi.hoisted(() => {
  // One router for the whole visit, as Next's is: an effect that depends on it does not run again.
  const router = { push: vi.fn(), refresh: vi.fn() };
  return { path: '/vi/account', ...router, router };
});
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  usePathname: () => nav.path,
  useRouter: () => nav.router,
}));
const selfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: selfFetch }));

const USER = { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678', createdAt: '2026-01-15T09:00:00.000Z' };
const MEMBER = { tier: 'thuong', tiers: ['thuong', 'vilenser', 'vip-vilenser', 'svip-vilenser'], next: { tier: 'vilenser', remaining: 1_500_000 }, topTierBenefit: 'Giảm 15%' };
const unauthorized = () =>
  new Response(JSON.stringify({ ok: false, error: { code: 'unauthorized', message: 'Sign in first' } }), { status: 401 });
const ok = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });

// Every account page, found by walking the account route tree.
const ACCOUNT_DIR = join(SEGMENT_ROOT, 'account');
const ADDRESSES = readdirSync(ACCOUNT_DIR, { recursive: true, encoding: 'utf8' })
  .filter((file) => basename(file) === 'page.tsx')
  .map((file) => `./${file}`)
  .sort();
// …and the layouts under the account's own, which may answer "signed out" in the page's place.
const LAYOUTS = readdirSync(ACCOUNT_DIR, { recursive: true, encoding: 'utf8' })
  .filter((file) => basename(file) === 'layout.tsx' && file !== 'layout.tsx')
  .map((file) => `./${file}`);
type Page = (props: { children?: React.ReactNode; params: Promise<Record<string, string>>; searchParams?: Promise<Record<string, string>> }) => Promise<React.ReactNode>;
const loadPage = async (address: string): Promise<Page> => (await import(/* @vite-ignore */ join(process.cwd(), ACCOUNT_DIR, address))).default;

beforeEach(() => {
  nav.push.mockReset();
  nav.refresh.mockReset();
  selfFetch.mockReset().mockImplementation(async () => unauthorized());
  useAuthStore.setState({ isOpen: false, step: 'sign-in', phone: undefined, next: undefined });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  resetToasts();
});
afterEach(() => vi.unstubAllGlobals());

describe('every account page, signed out', () => {
  it('is found by the walk, the index and the profile included, the points page gone', () => {
    expect(ADDRESSES).toEqual(expect.arrayContaining(['./page.tsx', './profile/page.tsx']));
    expect(ADDRESSES).not.toContain('./loyalty/page.tsx');
    expect(ADDRESSES).toHaveLength(7);
  });

  describe.each(locales)('in %s', (locale) => {
    // The API decides: it answers `unauthorized` with no session cookie, or one it no longer knows. Next keeps the account layout on a
    // tap inside it, so the page is the first to hear that the session ended, and has the layout read again (#612).
    it.each([...ADDRESSES.filter((address) => address !== './page.tsx'), ...LAYOUTS])('%s renders no content and has the layout read again, once, when the API knows no session', async (address) => {
      useSessionStore.setState({ user: USER, status: 'authenticated' });
      const Page = await loadPage(address);
      const draw = () => Page({ children: <p>{USER.phone}</p>, params: Promise.resolve({ locale, id: 'VVM-1' }), searchParams: Promise.resolve({}) });
      const view = render(await draw());
      expect(view.container).toBeEmptyDOMElement();
      // Not forgotten yet: they may have signed in again in another tab, and the layout's read would say so.
      expect(useSessionStore.getState().status).toBe('authenticated');
      // The server says "signed out" again: no second refresh, so no loop.
      view.rerender(await draw());
      expect(nav.refresh).toHaveBeenCalledOnce();
      expect(nav.push).not.toHaveBeenCalled();
    });

    it.each([...ADDRESSES.filter((address) => address !== './page.tsx'), ...LAYOUTS])('%s leaves any other failure to the error boundary, the member still signed in', async (address) => {
      useSessionStore.setState({ user: USER, status: 'authenticated' });
      selfFetch.mockImplementation(async () => new Response(JSON.stringify({ ok: false, error: { code: 'internal', message: 'Down' } }), { status: 500 }));
      const Page = await loadPage(address);
      await expect(Page({ params: Promise.resolve({ locale, id: 'VVM-1' }), searchParams: Promise.resolve({}) })).rejects.toThrow('Down');
      expect(useSessionStore.getState().status).toBe('authenticated');
    });

    // The index only moves the visitor to account info, which then shows the empty frame with the pop-up.
    it('/account moves on to account info, where the empty frame shows', async () => {
      const Page = await loadPage('./page.tsx');
      await expect(Page({ params: Promise.resolve({ locale }) })).rejects.toMatchObject({ digest: expect.stringContaining(`/${locale}/account/profile`) });
    });
  });
});

/** The account layout over a page, with what the locale layout mounts beside it: the pop-up and the toast host. */
async function renderAccount(locale: Locale, path = `/${locale}/account/orders`) {
  nav.path = path;
  const dict = getDictionary(locale);
  const layout = await AccountLayout({ children: <p data-testid="page">{USER.phone}</p>, params: Promise.resolve({ locale }) });
  const view = render(
    <>
      {layout}
      <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>,
  );
  return { dict, view };
}

describe.each(locales)('the account layout, signed out, in %s', (locale) => {
  it('renders the empty account frame, with no account data and no page content, and the pop-up open on sign-in', async () => {
    const { dict } = await renderAccount(locale);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAccessibleName(dict.auth.signInTitle);
    expect(screen.queryByTestId('page')).not.toBeInTheDocument();
    expect(screen.queryByText(USER.name)).not.toBeInTheDocument();
    // The frame is there under the pop-up: the account rows, as the signed-in shell draws them.
    expect(screen.getByRole('link', { name: dict.accountMenu.rows.orders, hidden: true })).toBeInTheDocument();
    // …but no member's action: there is nobody to sign out.
    expect(screen.queryByRole('button', { name: dict.accountMenu.rows['sign-out'], hidden: true })).not.toBeInTheDocument();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it('forgets the member whose session ended while browsing, once: a sign-in right after stays, though the address changes before the refresh', async () => {
    useSessionStore.setState({ user: USER, status: 'authenticated' });
    const { view } = await renderAccount(locale);
    await screen.findByRole('dialog');
    expect(useSessionStore.getState()).toMatchObject({ user: null, status: 'anonymous' });
    act(() => useSessionStore.getState().setUser(USER));
    nav.path = `/${locale}/account/profile`;
    view.rerender(await AccountLayout({ children: null, params: Promise.resolve({ locale }) }));
    expect(useSessionStore.getState().status).toBe('authenticated');
  });

  it('keeps the pop-up over the frame when Back or Forward moves to another account page, as the layout stays', async () => {
    const { dict, view } = await renderAccount(locale);
    await screen.findByRole('dialog');
    nav.path = `/${locale}/account/profile`;
    // The same layout, rendered again for the new address: its client parts re-render, nothing remounts.
    view.rerender(
      <>
        {await AccountLayout({ children: <p data-testid="page" />, params: Promise.resolve({ locale }) })}
        <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />
        <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
      </>,
    );
    await waitFor(() => expect(useAuthStore.getState()).toMatchObject({ isOpen: true, step: 'sign-in', leaveTo: homePath(locale) }));
    expect(screen.getByRole('dialog')).toHaveAccessibleName(dict.auth.signInTitle);
    expect(lastToast()).toBeUndefined();
  });

  it('closing sends the visitor to Home, with no toast', async () => {
    const { dict } = await renderAccount(locale);
    await screen.findByRole('dialog');
    act(() => screen.getByRole('button', { name: dict.common.close }).click());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(nav.push).toHaveBeenCalledWith(homePath(locale));
    expect(lastToast()).toBeUndefined();
  });

  it('signing in keeps the visitor on that exact address, which then shows the page', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ user: USER })));
    const { dict, view } = await renderAccount(locale);
    await screen.findByRole('dialog');
    await userEvent.type(screen.getByLabelText(dict.auth.phone), USER.phone);
    await userEvent.type(screen.getByLabelText(dict.auth.password), 'vivimoon123');
    await userEvent.click(screen.getByRole('button', { name: dict.auth.submitSignIn }));

    await waitFor(() => expect(nav.refresh).toHaveBeenCalledOnce());
    expect(nav.push).not.toHaveBeenCalled();
    // The refresh renders the same address again, now with the session.
    selfFetch.mockImplementation(async (path: string) => ok(path === '/api/loyalty' ? { member: MEMBER } : USER));
    view.rerender(await AccountLayout({ children: <p data-testid="page" />, params: Promise.resolve({ locale }) }));
    expect(screen.getByTestId('page')).toBeInTheDocument();
    expect(screen.getByText(USER.name)).toBeInTheDocument();
  });
});

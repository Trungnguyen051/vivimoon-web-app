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
import { useToastStore } from '@/features/toast/toast-store';
import { SEGMENT_ROOT } from '@/tests/route-tree';
import AccountLayout from './layout';

/**
 * A signed-out visit to an account address (spec #343, "Entry points"; ADR 0030): no redirect to
 * a sign-in address, an empty account frame, and the pop-up open on sign-in over it.
 */
const nav = vi.hoisted(() => ({ path: '/vi/account', push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  usePathname: () => nav.path,
  useRouter: () => ({ push: nav.push, refresh: nav.refresh }),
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
type Page = (props: { params: Promise<Record<string, string>>; searchParams?: Promise<Record<string, string>> }) => Promise<unknown>;
const loadPage = async (address: string): Promise<Page> => (await import(/* @vite-ignore */ join(process.cwd(), ACCOUNT_DIR, address))).default;

beforeEach(() => {
  nav.push.mockReset();
  nav.refresh.mockReset();
  selfFetch.mockReset().mockImplementation(async () => unauthorized());
  useAuthStore.setState({ isOpen: false, step: 'sign-in', phone: undefined, next: undefined });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useToastStore.setState({ toast: null, open: false });
});
afterEach(() => vi.unstubAllGlobals());

describe('every account page, signed out', () => {
  it('is found by the walk, the index and the profile included, the points page gone', () => {
    expect(ADDRESSES).toEqual(expect.arrayContaining(['./page.tsx', './profile/page.tsx']));
    expect(ADDRESSES).not.toContain('./loyalty/page.tsx');
    expect(ADDRESSES).toHaveLength(7);
  });

  describe.each(locales)('in %s', (locale) => {
    // The API decides: it answers `unauthorized` with no session cookie, or one it no longer knows.
    it.each(ADDRESSES.filter((address) => address !== './page.tsx'))('%s renders no content and redirects nowhere when the API knows no session', async (address) => {
      const Page = await loadPage(address);
      await expect(Page({ params: Promise.resolve({ locale, id: 'VVM-1', lineKey: 'line-1' }), searchParams: Promise.resolve({}) })).resolves.toBeNull();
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
      <ToastHost closeLabel={dict.common.close} />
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

  it('keeps the pop-up over the frame when Back or Forward moves to another account page, as the layout stays', async () => {
    const { dict, view } = await renderAccount(locale);
    await screen.findByRole('dialog');
    nav.path = `/${locale}/account/profile`;
    // The same layout, rendered again for the new address: its client parts re-render, nothing remounts.
    view.rerender(
      <>
        {await AccountLayout({ children: <p data-testid="page" />, params: Promise.resolve({ locale }) })}
        <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />
        <ToastHost closeLabel={dict.common.close} />
      </>,
    );
    await waitFor(() => expect(useAuthStore.getState()).toMatchObject({ isOpen: true, step: 'sign-in', leaveTo: homePath(locale) }));
    expect(screen.getByRole('dialog')).toHaveAccessibleName(dict.auth.signInTitle);
    expect(useToastStore.getState().open).toBe(false);
  });

  it('closing sends the visitor to Home, where the red toast shows', async () => {
    const { dict } = await renderAccount(locale);
    await screen.findByRole('dialog');
    act(() => screen.getByRole('button', { name: dict.common.close }).click());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(nav.push).toHaveBeenCalledWith(homePath(locale));
    expect(useToastStore.getState().toast).toMatchObject({ tone: 'error', message: dict.auth.signInFailed });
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
    selfFetch.mockImplementation(async (path: string) => ok(path === '/api/loyalty' ? { balance: 0, history: [], member: MEMBER } : USER));
    view.rerender(await AccountLayout({ children: <p data-testid="page" />, params: Promise.resolve({ locale }) }));
    expect(screen.getByTestId('page')).toBeInTheDocument();
    expect(screen.getByText(USER.name)).toBeInTheDocument();
  });
});

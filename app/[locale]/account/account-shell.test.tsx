import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales, homePath, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { ACCOUNT_MENU_ROWS } from '@/features/account-menu/rows';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { AccountShell } from './account-shell';
import AccountLayout from './layout';

const nav = vi.hoisted(() => ({ path: '/vi/account', push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.path,
  useRouter: () => ({ push: nav.push, refresh: nav.refresh }),
  notFound: vi.fn(),
  redirect: vi.fn(),
}));
const selfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: selfFetch }));

const USER = { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678', createdAt: '2026-01-15T09:00:00.000Z' };
const json = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });

function shell(locale: Locale, path = `/${locale}/account`, name = USER.name) {
  nav.path = path;
  const dict = getDictionary(locale);
  render(
    <AccountShell locale={locale} name={name} dict={{ ...dict.accountMenu, backToAccount: dict.account.backToAccount, close: dict.common.close }}>
      <p>content</p>
    </AccountShell>,
  );
  return { dict, sidebar: within(screen.getByRole('navigation')) };
}

beforeEach(() => {
  nav.push.mockReset();
  nav.refresh.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe('AccountShell', () => {
  it.each(locales)('renders the sidebar from the Account Menu rows, in order, in %s', (locale) => {
    const { dict, sidebar } = shell(locale);
    const names = sidebar.getAllByRole('listitem').map((li) => li.textContent);
    expect(names).toEqual(ACCOUNT_MENU_ROWS.map((row) => dict.accountMenu.rows[row.id]));
    // What the design does not draw: no member-since line, no order count, no Favourites row.
    expect(screen.queryByText(/2026/)).not.toBeInTheDocument(); // the member-since date (createdAt)
    expect(sidebar.queryByText(/\d/)).not.toBeInTheDocument();
    expect(sidebar.queryByRole('link', { name: dict.favorites.title })).not.toBeInTheDocument();
  });

  it.each(locales)('follows each page row to a real account page, in %s', (locale) => {
    const { dict, sidebar } = shell(locale);
    for (const row of ACCOUNT_MENU_ROWS) {
      if (row.target === 'sign-out') continue;
      const href = sidebar.getByRole('link', { name: dict.accountMenu.rows[row.id] }).getAttribute('href')!;
      expect(href).toBe(`/${locale}/account/${row.target}`);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true })), href).not.toBeNull();
    }
  });

  it('marks account info on the hub, and the matching row on a sub-page, which gets a back link', () => {
    const { dict, sidebar } = shell('en');
    expect(sidebar.getByRole('link', { name: dict.accountMenu.rows['account-info'] })).toHaveAttribute('aria-current', 'page');
    // "Change password" shares account info's address but is never the page shown.
    expect(sidebar.getByRole('link', { name: dict.accountMenu.rows['change-password'] })).not.toHaveAttribute('aria-current');
  });

  it('highlights the matching row on a sub-page, which also gets a back link', () => {
    const { dict, sidebar } = shell('en', '/en/account/orders/o-1');
    expect(sidebar.getByRole('link', { name: dict.accountMenu.rows.orders })).toHaveAttribute('aria-current', 'page');
    expect(sidebar.getByRole('link', { name: dict.accountMenu.rows['account-info'] })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: dict.account.backToAccount })).toHaveAttribute('href', '/en/account');
  });

  it.each(locales)('signs out from the sidebar through the one confirm, in %s', async (locale) => {
    useSessionStore.setState({ user: USER, status: 'authenticated' });
    const fetchMock = vi.fn(async () => json({}));
    vi.stubGlobal('fetch', fetchMock);
    const { dict, sidebar } = shell(locale, `/${locale}/account/orders`);
    await userEvent.click(sidebar.getByRole('button', { name: dict.accountMenu.rows['sign-out'] }));
    expect(fetchMock).not.toHaveBeenCalled();
    const confirm = within(screen.getByRole('dialog', { name: dict.accountMenu.signOut.title }));
    await userEvent.click(confirm.getByRole('button', { name: dict.accountMenu.signOut.confirm }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith(homePath(locale)));
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({ method: 'POST' }));
    expect(useSessionStore.getState().status).toBe('anonymous');
    expect(nav.push).toHaveBeenCalledWith(homePath(locale));
  });
});

describe('AccountLayout', () => {
  it('reads the account only, not the orders for a count', async () => {
    selfFetch.mockImplementation(async () => json(USER));
    render(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale: 'vi' }) }));
    expect(selfFetch.mock.calls.map(([path]) => path)).toEqual(['/api/account']);
    expect(screen.getByRole('heading', { name: USER.name })).toBeInTheDocument();
  });
});

describe('a member with no name on file', () => {
  it('still has the sign-out row: only the signed-out frame, with no member at all, leaves it out', () => {
    const { dict, sidebar } = shell('vi', '/vi/account', '');
    expect(sidebar.getByRole('button', { name: dict.accountMenu.rows['sign-out'] })).toBeInTheDocument();
  });
});

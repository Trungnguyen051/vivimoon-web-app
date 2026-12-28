import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { User } from '@/lib/api/schemas/auth';
import { AccountMenuPanel } from '@/features/account-menu/account-menu';
import { useSessionStore } from '@/features/session/session-store';
import { SessionEnded } from '../session-ended';
import AccountPage from './page';

const selfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: selfFetch }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/vi/account/profile',
  notFound: vi.fn(),
}));

const account: User = { id: 'u-001', phone: '0912345678', name: 'Mai', createdAt: '2026-01-15T09:00:00.000Z' };

beforeEach(() => {
  selfFetch.mockImplementation(async () => new Response(JSON.stringify({ ok: true, data: account })));
});

/** The page as the server renders it for an address's query string. */
const pageAt = (locale: string, query: string) => {
  const sp = new URLSearchParams(query);
  // Next hands a repeated key over as an array.
  const searchParams = Object.fromEntries([...new Set(sp.keys())].map((key) => [key, sp.getAll(key).length > 1 ? sp.getAll(key) : sp.get(key)!]));
  return AccountPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(searchParams) });
};

describe('the account info page', () => {
  it.each(locales)('opens in edit with the birthday focused when the Account Menu\'s "Thêm ngay" is followed, in %s', async (locale) => {
    const dict = getDictionary(locale);
    const menu = render(
      <AccountMenuPanel
        open onOpenChange={vi.fn()} onRetry={vi.fn()} locale={locale} dict={dict}
        name={account.name} hasBirthday={false} reads="loading"
      />,
    );
    const href = screen.getByRole('link', { name: dict.accountMenu.addBirthday }).getAttribute('href')!;
    menu.unmount();

    const target = new URL(href, 'http://localhost');
    expect(target.pathname).toBe(`/${locale}/account/profile`);
    render(await pageAt(locale, target.search));
    expect(screen.getByLabelText(dict.account.dob)).toHaveFocus();
  });

  it('shows the view for a plain address, and ignores any other value of "edit"', async () => {
    const dict = getDictionary('vi');
    for (const query of ['', 'edit=name', 'edit=', 'edit=Birthday']) {
      const { unmount } = render(await pageAt('vi', query));
      expect(screen.getByRole('button', { name: dict.account.edit }), query).toBeInTheDocument();
      expect(screen.queryByLabelText(dict.account.dob), query).toBeNull();
      unmount();
    }
  });

  it('starts afresh for another member who signs in over it, and keeps what the same member typed (B4)', async () => {
    const dict = getDictionary('vi');
    const { rerender } = render(await pageAt('vi', ''));
    await userEvent.click(screen.getByRole('button', { name: dict.account.edit }));
    const name = () => screen.getByLabelText(dict.account.name);
    await userEvent.clear(name());
    await userEvent.type(name(), 'Mai mới');

    // Signing in asks the server for the page again: first the same member, then another.
    rerender(await pageAt('vi', ''));
    expect(name()).toHaveValue('Mai mới');

    selfFetch.mockImplementation(async () => new Response(JSON.stringify({ ok: true, data: { ...account, id: 'u-002', name: 'Bình' } })));
    rerender(await pageAt('vi', ''));
    expect(screen.queryByDisplayValue('Mai mới')).toBeNull();
    expect(screen.getByText('Bình')).toBeInTheDocument();
  });

  // In this tab the store knows it already; of a sign-in in a second tab only the cookie does.
  it.each([['in this tab', 'u-002'], ['in a second tab', 'u-001']])("does not save the last member's form for another one who has signed in %s, before their page arrives (B4)", async (_where, inStore) => {
    const dict = getDictionary('vi');
    const fetch = vi.fn(async (path: string) => Response.json({ ok: true, data: path === '/api/auth/session' ? { user: { id: 'u-002', name: 'Bình', phone: '0987654321' } } : account }));
    vi.stubGlobal('fetch', fetch);
    render(await pageAt('vi', ''));
    await userEvent.click(screen.getByRole('button', { name: dict.account.edit }));
    await userEvent.type(screen.getByLabelText(dict.account.name), ' mới');
    useSessionStore.getState().setUser({ id: inStore, name: 'Ai đó', phone: '0987654321' });
    await userEvent.click(screen.getByRole('button', { name: dict.account.save }));
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(fetch).not.toHaveBeenCalledWith('/api/account', expect.anything());
    expect(useSessionStore.getState().user?.id).toBe('u-002');
    useSessionStore.setState({ user: null, status: 'unknown' });
    vi.unstubAllGlobals();
  });

  it('reads the first of a repeated "edit"', async () => {
    render(await pageAt('vi', 'edit=birthday&edit=name'));
    expect(screen.getByLabelText(getDictionary('vi').account.dob)).toHaveFocus();
  });

  it('answers `SessionEnded` for a visitor with no session, for the layout to show the sign-in pop-up', async () => {
    selfFetch.mockImplementation(async () => new Response(JSON.stringify({ ok: false, error: { code: 'unauthorized', message: 'Sign in' } })));
    expect(await pageAt('vi', '')).toMatchObject({ type: SessionEnded });
  });
});

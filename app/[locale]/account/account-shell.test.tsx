import { afterEach, beforeEach, describe, it, expect, onTestFinished, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales, homePath, type Locale } from '@/lib/i18n/config';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { mockLoyalty, resetMockLoyaltyState } from '@/lib/api/resources/loyalty/mock';
import { TIERS, type LoyaltyRead, type LoyaltyMember, type Tier } from '@/lib/api/schemas/loyalty';
import { useSessionStore } from '@/features/session/session-store';
import { lastToast, resetToasts } from '@/tests/toasts';
import { ACCOUNT_MENU_ROWS } from '@/features/account-menu/rows';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { AccountShell } from './account-shell';
import AccountLayout from './layout';

const nav = vi.hoisted(() => ({ path: '/vi/account', push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  usePathname: () => nav.path,
  useRouter: () => ({ push: nav.push, refresh: nav.refresh }),
  notFound: vi.fn(),
  redirect: vi.fn(),
}));
const selfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: selfFetch }));

const USER = { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678', createdAt: '2026-01-15T09:00:00.000Z' };
const json = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });

/** The loyalty read's member part for a tier: the next tier and what it takes, absent on the top one. */
function memberAt(tier: Tier, extra: Partial<LoyaltyMember> = {}): LoyaltyMember {
  const next = TIERS[TIERS.indexOf(tier) + 1];
  return { tier, tiers: [...TIERS], ...(next ? { next: { tier: next, remaining: 2_850_000 } } : {}), topTierBenefit: 'Giảm 15%', ...extra };
}

function shell(locale: Locale, path = `/${locale}/account/profile`, name = USER.name, member: LoyaltyMember | null = memberAt('vilenser')) {
  nav.path = path;
  const dict = getDictionary(locale);
  render(
    <AccountShell
      locale={locale}
      name={name}
      member={member ?? undefined}
      dict={{ ...dict.accountMenu, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
    >
      <p>content</p>
    </AccountShell>,
  );
  return { dict, sidebar: within(screen.getByRole('navigation')) };
}

beforeEach(() => {
  nav.push.mockReset();
  nav.refresh.mockReset();
  resetToasts();
});
afterEach(() => vi.unstubAllGlobals());

describe('AccountShell', () => {
  it.each(locales)('renders the sidebar from the Account Menu rows, in order, in %s', (locale) => {
    const { dict, sidebar } = shell(locale);
    const names = sidebar.getAllByRole('listitem').map((li) => li.textContent);
    expect(names).toEqual(ACCOUNT_MENU_ROWS.map((row) => dict.accountMenu.rows[row.id]));
    // What the design does not draw: no member-since line, no order count.
    expect(screen.queryByText(/2026/)).not.toBeInTheDocument(); // the member-since date (createdAt)
    expect(sidebar.queryByText(/\d/)).not.toBeInTheDocument();
  });

  it.each(locales)('names the sidebar navigation with the account title, in %s', (locale) => {
    const { dict } = shell(locale);
    expect(screen.getByRole('navigation', { name: dict.account.title })).toBeInTheDocument();
  });

  it.each(locales)('follows each page row to a real account page, in %s', (locale) => {
    const { dict, sidebar } = shell(locale);
    for (const row of ACCOUNT_MENU_ROWS) {
      if (row.group === 'actions') continue;
      const href = sidebar.getByRole('link', { name: dict.accountMenu.rows[row.id] }).getAttribute('href')!;
      expect(href).toBe(`/${locale}/account/${row.target}`);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true })), href).not.toBeNull();
    }
  });

  it.each(ACCOUNT_MENU_ROWS.filter((row) => row.group === 'pages'))('marks the $id row, and no other, on its own page', (page) => {
    const { dict, sidebar } = shell('en', `/en/account/${page.target}`);
    for (const row of ACCOUNT_MENU_ROWS.filter((r) => r.group === 'pages')) {
      const link = sidebar.getByRole('link', { name: dict.accountMenu.rows[row.id] });
      if (row.id === page.id) expect(link).toHaveAttribute('aria-current', 'page');
      else expect(link).not.toHaveAttribute('aria-current');
    }
  });

  it('marks the page row on a sub-page, and offers no way back to a menu-only page', () => {
    const { dict, sidebar } = shell('en', '/en/account/orders/o-1');
    expect(sidebar.getByRole('link', { name: dict.accountMenu.rows.orders })).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('link', { name: /^(Account|Tài khoản)$/ })).not.toBeInTheDocument();
  });

  it.each(locales)('opens the change-password pop-up from the sidebar, in %s (#430)', async (locale) => {
    useSessionStore.setState({ user: USER, status: 'authenticated' });
    vi.stubGlobal('fetch', vi.fn(async () => json({ id: USER.id, hasPassword: true })));
    const { dict, sidebar } = shell(locale, `/${locale}/account/orders`);
    expect(sidebar.queryByRole('link', { name: dict.accountMenu.rows['change-password'] })).not.toBeInTheDocument();
    await userEvent.click(sidebar.getByRole('button', { name: dict.accountMenu.rows['change-password'] }));
    expect(await screen.findByRole('dialog', { name: dict.accountMenu.changePassword.title })).toBeInTheDocument();
  });

  it.each(locales)('signs out from the sidebar through the one confirm, in %s', async (locale) => {
    useSessionStore.setState({ user: USER, status: 'authenticated' });
    const fetchMock = vi.fn(async () => json({}));
    vi.stubGlobal('fetch', fetchMock);
    const { dict, sidebar } = shell(locale, `/${locale}/account/orders`);
    await userEvent.click(sidebar.getByRole('button', { name: dict.accountMenu.rows['sign-out'] }));
    expect(fetchMock).not.toHaveBeenCalled();
    const confirm = within(screen.getByRole('alertdialog', { name: dict.accountMenu.signOut.title }));
    await userEvent.click(confirm.getByRole('button', { name: dict.accountMenu.signOut.confirm }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith(homePath(locale)));
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({ method: 'POST' }));
    expect(useSessionStore.getState().status).toBe('anonymous');
    expect(nav.push).toHaveBeenCalledWith(homePath(locale));
  });
});

describe('the profile card', () => {
  it.each(locales.flatMap((locale) => TIERS.map((tier) => [locale, tier] as const)))(
    'in %s shows the name, the %s pill and, below the top tier, what is left to spend',
    (locale, tier) => {
      const member = memberAt(tier);
      const { dict } = shell(locale, undefined, USER.name, member);
      const card = screen.getByText(USER.name).parentElement!.parentElement!;
      expect(within(card).getByText(dict.tiers[tier])).toBeInTheDocument();
      const spend = member.next && fill(dict.account.profileCard.toNextTier, { amount: formatPrice(member.next.remaining, 'VND', locale), tier: dict.tiers[member.next.tier] });
      if (spend) expect(within(card).getByText(spend)).toBeInTheDocument();
      else expect(within(card).queryByText(/\d/)).not.toBeInTheDocument();
    },
  );

  it.each(locales.flatMap((locale) => TIERS.map((tier) => [locale, tier] as const)))(
    'in %s reads the %s bar out, named by the line above it or, on the top tier, by the tier',
    (locale, tier) => {
      const member = memberAt(tier, { progress: 0.437 });
      const { dict } = shell(locale, undefined, USER.name, member);
      const name = member.next
        ? fill(dict.account.profileCard.toNextTier, { amount: formatPrice(member.next.remaining, 'VND', locale), tier: dict.tiers[member.next.tier] })
        : dict.tiers[tier];
      // A computed accessible name has plain spaces, so the price's no-break ones are made plain to match it.
      expect(screen.getByRole('progressbar', { name: name.replace(/\s+/g, ' ') })).toHaveAttribute('aria-valuenow', '44');
    },
  );

  it('draws the bar as the member\'s progress from the read (the mock\'s Vilenser and top-tier members), full when there is none', async () => {
    resetMockLoyaltyState();
    const fills: string[] = [];
    for (const id of ['u-001', 'u-002']) {
      const { member } = await mockLoyalty.get(id);
      shell('vi', undefined, USER.name, member);
      fills.push((screen.getByTestId('tier-progress').firstElementChild as HTMLElement).style.width);
      expect(fills.at(-1)).toBe(`${(member.progress ?? 1) * 100}%`);
      cleanup();
    }
    expect(parseFloat(fills[0])).toBeGreaterThan(0);
    expect(fills[0]).not.toBe('100%');
    expect(fills[1]).toBe('100%');
  });

  it('draws an empty bar, not a full one, when the read has a next tier but no progress', () => {
    const { progress: _progress, ...member } = memberAt('vilenser', { progress: 0.4 });
    shell('vi', undefined, USER.name, member);
    expect((screen.getByTestId('tier-progress').firstElementChild as HTMLElement).style.width).toBe('0%');
  });

  it('shows the name alone when there is no loyalty read to give a tier', () => {
    const { dict } = shell('vi', undefined, USER.name, null);
    expect(screen.getByText(USER.name)).toBeInTheDocument();
    for (const tier of TIERS) expect(screen.queryByText(dict.tiers[tier])).not.toBeInTheDocument();
  });
});

const answers = (member: LoyaltyMember) => async (path: string) => {
  if (path === '/api/account') return json(USER);
  if (path === '/api/loyalty') return json({ member } satisfies LoyaltyRead);
  throw new Error(`unexpected read ${path}`);
};

describe('AccountLayout', () => {
  it('reads the account and the loyalty read, not the orders for a count', async () => {
    selfFetch.mockReset().mockImplementation(answers(memberAt('vilenser')));
    render(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale: 'vi' }) }));
    expect(selfFetch.mock.calls.map(([path]) => path).sort()).toEqual(['/api/account', '/api/loyalty']);
    expect(screen.getByText(USER.name)).toBeInTheDocument();
  });

  it.each([['en', 'vilenser'], ['vi', 'vip-vilenser']] as const)('announces the tier-up its read carries, in %s', async (locale, tier) => {
    const dict = getDictionary(locale);
    selfFetch.mockReset().mockImplementation(answers(memberAt(tier, { tierUp: tier })));
    render(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale }) }));
    expect(lastToast()).toMatchObject({ tone: 'success', message: fill(dict.accountMenu.tierUp, { tier: dict.tiers[tier] }) });
  });

  it('does not repeat it when the frame comes back from the router cache (Back) with the spent notice', async () => {
    selfFetch.mockReset().mockImplementation(answers(memberAt('svip-vilenser', { tierUp: 'svip-vilenser' })));
    render(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale: 'vi' }) }));
    expect(lastToast()).toBeDefined();
    cleanup();
    resetToasts();
    render(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale: 'vi' }) }));
    expect(lastToast()).toBeUndefined();
  });

  it('still renders the page when the loyalty read fails: the card shows the name without the tier figures, and the server gets a log line', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => log.mockRestore());
    const dict = getDictionary('vi');
    selfFetch.mockReset().mockImplementation(async (path: string) => {
      if (path === '/api/account') return json(USER);
      return new Response(JSON.stringify({ ok: false, error: { code: 'server_error', message: 'Down' } }), { status: 500 });
    });
    render(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale: 'vi' }) }));
    expect(screen.getByText('content')).toBeInTheDocument();
    expect(screen.getByText(USER.name)).toBeInTheDocument();
    expect(screen.queryByTestId('tier-progress')).not.toBeInTheDocument();
    for (const tier of TIERS) expect(screen.queryByText(dict.tiers[tier])).not.toBeInTheDocument();
    expect(log).toHaveBeenCalledExactlyOnceWith('Account loyalty read failed', expect.objectContaining({ message: 'Down' }));
  });

  // Signing in from the account page's pop-up, or a cancel or a sign-out, refreshes the router: the same mounted layout gets the read
  // that spent the notice, so the toast must follow the new value, not the first render only.
  it('announces a tier-up that a later refresh of the mounted layout brings, each new one once', async () => {
    const dict = getDictionary('vi');
    selfFetch.mockReset().mockImplementation(async () => new Response(JSON.stringify({ ok: false, error: { code: 'unauthorized', message: 'Sign in first' } }), { status: 401 }));
    const view = render(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale: 'vi' }) }));
    expect(lastToast()).toBeUndefined();
    for (const tier of ['vilenser', 'vip-vilenser'] as const) {
      selfFetch.mockReset().mockImplementation(answers(memberAt(tier, { tierUp: tier })));
      view.rerender(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale: 'vi' }) }));
      expect(lastToast()).toMatchObject({ message: fill(dict.accountMenu.tierUp, { tier: dict.tiers[tier] }) });
      resetToasts();
    }
  });

  it('shows no toast when the read carries no notice', async () => {
    selfFetch.mockReset().mockImplementation(answers(memberAt('vilenser')));
    render(await AccountLayout({ children: <p>content</p>, params: Promise.resolve({ locale: 'vi' }) }));
    expect(lastToast()).toBeUndefined();
  });
});

describe('the signed-out frame', () => {
  it('has no change-password row: nobody to change a password for', () => {
    const dict = getDictionary('vi');
    render(
      <AccountShell locale="vi" dict={{ ...dict.accountMenu, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}>
        <p>content</p>
      </AccountShell>,
    );
    expect(screen.getByRole('link', { name: dict.accountMenu.rows.orders })).toBeInTheDocument();
    for (const row of ACCOUNT_MENU_ROWS.filter((r) => r.group === 'actions')) expect(screen.queryByRole('button', { name: dict.accountMenu.rows[row.id] })).not.toBeInTheDocument();
  });
});

describe('a member with no name on file', () => {
  it('still has the sign-out row: only the signed-out frame, with no member at all, leaves it out', () => {
    const { dict, sidebar } = shell('vi', '/vi/account', '');
    expect(sidebar.getByRole('button', { name: dict.accountMenu.rows['sign-out'] })).toBeInTheDocument();
  });
});

import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from '@/components/layout/header';
import { tiers } from '@/components/ui/tier';
import { tierSchema, type LoyaltyMember } from '@/lib/api/schemas/loyalty';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { useSessionStore, type SessionUser } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { lastToast, resetToasts } from '@/tests/toasts';
import { atWidth } from '@/tests/at-width';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { ACCOUNT_MENU_ROWS } from './rows';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';

/** The product menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();
/** What the search panel opens with, as the shell hands it over: Search's opening-content read. */
const OPENING = await mockSearch.getOpeningContent('vi');

/**
 * The Account Menu, rendered (spec #343, "Testing Decisions"): opened from the header's button
 * for a signed-in session with the real dictionary and a mocked network, and driven as a member
 * would. Expectations walk the row list, the tiers list and the locales.
 */
const nav = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), pathname: '/vi/about' }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => nav,
}));

const USER: SessionUser = { id: 'u-001', name: 'Nguyễn Minh Anh', phone: '0912345678', dob: '1998-04-12' };
const ORDER = tierSchema.options;

/** The member part the loyalty read gives for `tier`: the next tier with what it takes, or none on the top. */
function memberAt(tier: LoyaltyMember['tier'], extra: Partial<LoyaltyMember> = {}): LoyaltyMember {
  const next = ORDER[ORDER.indexOf(tier) + 1];
  return {
    tier,
    tiers: [...ORDER],
    ...(next ? { next: { tier: next, remaining: 2_850_000 } } : {}),
    topTierBenefit: 'Giảm 15% mọi đơn hàng · Miễn phí 1 đôi lens dịp sinh nhật',
    ...extra,
  };
}

/** The wallet read: the available tab's vouchers (none needed here) and the counts, `available` of them. */
const wallet = (available: number) => ({ vouchers: [], counts: { available, used: 2, expired: 4 } });
const ok = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });
const fail = () => new Response(JSON.stringify({ ok: false, error: { code: 'internal', message: 'boom' } }), { status: 500 });

type Answers = { loyalty?: () => Response; vouchers?: () => Response };
function network({ loyalty = () => ok({ member: memberAt('vilenser') }), vouchers = () => ok(wallet(3)) }: Answers = {}) {
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/loyalty') return loyalty();
    if (path === '/api/vouchers') return vouchers();
    if (path === '/api/auth/logout') return ok({});
    if (path === '/api/account') return ok({ id: 'u-001', hasPassword: true });
    throw new Error(`unexpected ${path}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function Page({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  return (
    <>
      <Header locale={locale} dict={dict} menu={MENU} opening={OPENING} />
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>
  );
}

async function openMenu(locale: Locale = 'vi', user: SessionUser = USER) {
  useSessionStore.setState({ user, status: 'authenticated' });
  const dict = getDictionary(locale);
  const view = render(<Page locale={locale} />);
  await userEvent.click(screen.getByRole('button', { name: dict.account.title }));
  const menu = await screen.findByRole('dialog');
  return { dict, menu: within(menu), view };
}

beforeEach(() => {
  nav.pathname = '/vi/about';
  nav.push.mockReset();
  nav.refresh.mockReset();
  resetToasts();
});
afterEach(() => {
  useSessionStore.setState({ user: null, status: 'unknown' });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('opening and closing', () => {
  it.each(locales)('opens from the header icon for a member, greeting them by full name, in %s', async (locale) => {
    network();
    const { dict } = await openMenu(locale);
    const menu = screen.getByRole('dialog');
    expect(menu).toHaveAccessibleName(`${dict.accountMenu.greeting} ${USER.name}`);
    expect(nav.push).not.toHaveBeenCalled();
  });

  it('closes on a page change (Back, or a link outside it), and stays closed on the new page', async () => {
    network();
    const { view } = await openMenu();
    nav.pathname = '/vi/cart';
    view.rerender(<Page locale="vi" />);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes by X', async () => {
    network();
    const { dict, menu } = await openMenu();
    await userEvent.click(menu.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes by Esc on desktop', async () => {
    atWidth(true);
    network();
    await openMenu();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('stays open on Esc on mobile, where X and the backdrop close it', async () => {
    atWidth(false);
    network();
    const { dict, menu } = await openMenu();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).not.toHaveAttribute('data-ending-style');
    await userEvent.click(menu.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes by the backdrop', async () => {
    network();
    await openMenu();
    await userEvent.click(document.querySelector('[data-slot="sheet-overlay"]')!);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('the tier card', () => {
  it.each(locales.flatMap((locale) => tiers.map((tier) => [locale, tier] as const)))(
    'in %s, for %s: what the next tier takes, or the top tier and its benefit, over the four medals',
    async (locale, tier) => {
      const member = memberAt(tier);
      network({ loyalty: () => ok({ member }) });
      const { dict, menu } = await openMenu(locale);
      const link = await menu.findByRole('link', { name: new RegExp(dict.tiers[tier]) });
      expect(link.getAttribute('href')).toBe(`/${locale}/loyalty`);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(`/${locale}/loyalty`, { stripLocale: true }))).not.toBeNull();
      const text = member.next
        ? fill(dict.accountMenu.toNextTier, { amount: formatPrice(member.next.remaining, 'VND', locale), tier: dict.tiers[member.next.tier] })
        : fill(dict.accountMenu.topTier, { tier: dict.tiers[tier] });
      expect(within(link).getByText(text)).toBeInTheDocument();
      if (member.next) expect(within(link).queryByText(member.topTierBenefit)).not.toBeInTheDocument();
      else expect(within(link).getByText(member.topTierBenefit)).toBeInTheDocument();
      // The four medals as a track; the member's own is the badge, named by its tier.
      expect(link.querySelectorAll('img')).toHaveLength(member.tiers.length);
      expect(within(link).getByRole('img', { name: dict.tiers[tier] })).toBeInTheDocument();
    },
  );

  it('opens the Loyalty Lookup and closes the menu', async () => {
    network();
    const { dict, menu } = await openMenu();
    await userEvent.click(await menu.findByRole('link', { name: new RegExp(dict.tiers['vip-vilenser']) }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each(['loyalty', 'vouchers'] as const)('shows a failure in its place when the %s read fails, and the rows still work', async (which) => {
    let failing = true;
    network({ [which]: () => (failing ? fail() : which === 'loyalty' ? ok({ member: memberAt('vilenser') }) : ok(wallet(0))) });
    const { dict, menu } = await openMenu();
    expect(await menu.findByRole('alert')).toHaveTextContent(dict.accountMenu.failed);
    expect(menu.queryByRole('link', { name: /loyalty/ })).not.toBeInTheDocument();
    expect(menu.getByRole('link', { name: dict.accountMenu.rows.orders })).toHaveAttribute('href', '/vi/account/orders');
    failing = false;
    await userEvent.click(menu.getByRole('button', { name: dict.accountMenu.retry }));
    expect(await menu.findByRole('link', { name: new RegExp(dict.tiers['vip-vilenser']) })).toBeInTheDocument();
    expect(menu.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('starts each opening from the placeholder, not the failure of the one before', async () => {
    let answer: () => Response | Promise<Response> = fail;
    network({ loyalty: () => answer() as Response });
    const { dict, menu } = await openMenu();
    await menu.findByRole('alert');
    await userEvent.click(menu.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    answer = () => new Promise<Response>(() => {}) as unknown as Response; // the next reads never return
    await userEvent.click(screen.getByRole('button', { name: dict.account.title }));
    const reopened = within(await screen.findByRole('dialog'));
    expect(reopened.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog').querySelector('[aria-busy]')).not.toBeNull();
  });
});

describe('the birthday banner', () => {
  it.each(locales)('shows while the account has no birthday, and "add" opens account info, in %s', async (locale) => {
    network();
    const { dict, menu } = await openMenu(locale, { ...USER, dob: undefined });
    expect(menu.getByRole('heading', { name: dict.accountMenu.birthdayTitle })).toBeInTheDocument();
    const add = menu.getByRole('link', { name: dict.accountMenu.addBirthday });
    // The page opens in edit with the birthday focused: profile/page.test.tsx follows this link into it.
    expect(add).toHaveAttribute('href', `/${locale}/account/profile?edit=birthday`);
    await userEvent.click(add);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('is absent once the account has a birthday', async () => {
    network();
    const { dict, menu } = await openMenu('vi', USER);
    expect(menu.queryByRole('heading', { name: dict.accountMenu.birthdayTitle })).not.toBeInTheDocument();
  });
});

describe('the rows', () => {
  it.each(locales)('are the one list, in order, each followed to its page, in %s', async (locale) => {
    network();
    const { dict, menu } = await openMenu(locale);
    const names = menu.getAllByRole('listitem').map((li) => li.textContent);
    expect(names).toEqual(
      ACCOUNT_MENU_ROWS.map((row) => (row.id === 'vouchers' ? `${dict.accountMenu.rows[row.id]} 3` : dict.accountMenu.rows[row.id])),
    );
    for (const row of ACCOUNT_MENU_ROWS) {
      if (row.group === 'actions') continue;
      const href = menu.getByRole('link', { name: new RegExp(`^${dict.accountMenu.rows[row.id]}`) }).getAttribute('href')!;
      expect(href).toBe(`/${locale}/account/${row.target}`);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true })), href).not.toBeNull();
    }
    // Change password is an action, like "Đăng xuất": no address (#430).
    expect(menu.queryByRole('link', { name: dict.accountMenu.rows['change-password'] })).not.toBeInTheDocument();
    expect(menu.getByRole('button', { name: dict.accountMenu.rows['change-password'] })).toBeInTheDocument();
  });

  it.each([['vi', 'Yêu thích'], ['en', 'Favorites']] as const)('draws "Yêu thích" last of the pages, opening the favourites page, in %s (#423)', async (locale, name) => {
    network();
    const { menu } = await openMenu(locale);
    const rows = menu.getAllByRole('listitem').map((li) => li.textContent);
    expect(rows.indexOf(name)).toBe(4);
    expect(menu.getByRole('link', { name })).toHaveAttribute('href', `/${locale}/account/favorites`);
  });

  it.each(ACCOUNT_MENU_ROWS.filter((row) => row.group === 'pages'))('$id closes the menu as it opens its page', async (row) => {
    network();
    const { dict, menu } = await openMenu();
    await userEvent.click(menu.getByRole('link', { name: new RegExp(`^${dict.accountMenu.rows[row.id]}`) }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each([0, 1, 5])('Ví Voucher shows the wallet\'s available count, not the other tabs\' (%i)', async (count) => {
    network({ vouchers: () => ok(wallet(count)) });
    const { dict, menu } = await openMenu();
    const row = menu.getByRole('link', { name: new RegExp(`^${dict.accountMenu.rows.vouchers}`) });
    await waitFor(() => expect(row).toHaveAccessibleName(count ? `${dict.accountMenu.rows.vouchers} ${count}` : dict.accountMenu.rows.vouchers));
  });

  it.each(locales)('"Đăng xuất" opens the one sign-out confirm over the menu, in %s', async (locale) => {
    const fetchMock = network();
    const { dict, menu } = await openMenu(locale);
    await userEvent.click(menu.getByRole('button', { name: dict.accountMenu.rows['sign-out'] }));
    expect(await screen.findByRole('alertdialog', { name: dict.accountMenu.signOut.title })).toBeInTheDocument();
    // The menu stays open behind it, hidden from assistive tech while the confirm is up (frame 1357:27663).
    expect(screen.getByRole('dialog', { hidden: true })).toBeInTheDocument();
    expect(screen.getByText(USER.name)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith('/api/auth/logout', expect.anything());
  });

  it.each(locales)('"Đổi mật khẩu" opens the change-password pop-up over the menu, in %s (#430)', async (locale) => {
    const fetchMock = network();
    const { dict, menu } = await openMenu(locale);
    await userEvent.click(menu.getByRole('button', { name: dict.accountMenu.rows['change-password'] }));
    expect(await screen.findByRole('dialog', { name: dict.accountMenu.changePassword.title })).toBeInTheDocument();
    // The menu stays open behind it, as it does behind the sign-out confirm.
    expect(screen.getAllByRole('dialog', { hidden: true })).toHaveLength(2);
    expect(fetchMock).not.toHaveBeenCalledWith('/api/account', expect.objectContaining({ method: 'PATCH' }));
  });

  it('shows nothing the frames do not draw', async () => {
    network();
    const { menu } = await openMenu('vi');
    for (const text of ['Mới', 'Xem quyền lợi', 'Hỗ trợ', 'Tích điểm']) expect(menu.queryByText(text, { exact: false })).not.toBeInTheDocument();
  });
});

describe('the tier-up notice', () => {
  it.each(locales.flatMap((locale) => tiers.slice(1).map((tier) => [locale, tier] as const)))(
    'shows as a green toast when the loyalty read carries it, in %s, for %s',
    async (locale, tier) => {
      network({ loyalty: () => ok({ member: memberAt(tier, { tierUp: tier }) }) });
      const { dict } = await openMenu(locale);
      const status = await screen.findByText(fill(dict.accountMenu.tierUp, { tier: dict.tiers[tier] }));
      expect(status.closest('[aria-live="polite"]')).not.toBeNull();
    },
  );

  it('shows no toast without one', async () => {
    network();
    const { dict, menu } = await openMenu();
    await menu.findByRole('link', { name: new RegExp(dict.tiers['vip-vilenser']) });
    expect(lastToast()).toBeUndefined();
  });
});

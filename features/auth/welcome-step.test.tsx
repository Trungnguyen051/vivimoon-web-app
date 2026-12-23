import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/fill';
import type { Voucher } from '@/lib/api/schemas/cart';
import { useSessionStore } from '@/features/session/session-store';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { NAME, NEW_USER, fail, ok, open, renderPopup, resetPopup, toast, type Dict } from '@/tests/auth-popup';

/**
 * Welcome in the pop-up (#352), the last sign-up step. These start from the store, as complete
 * profile leaves it: signed in, on welcome.
 */
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/vi' }));

const DAY = 86_400_000;
const WALLET: Voucher[] = [
  { code: 'VIVI10', title: 'Giảm 50K cho đơn đầu tiên', description: 'Giảm 50.000₫ cho đơn đầu tiên từ 300.000₫', type: 'fixed', value: 50_000, minSpend: 300_000, expiresAt: new Date(Date.now() + 30 * DAY).toISOString(), status: 'active', terms: ['Áp dụng cho đơn đầu tiên của tài khoản.', 'Giảm 50.000₫ / đơn.'] },
  { code: 'FREESHIP', title: 'Miễn phí vận chuyển', description: 'Miễn phí vận chuyển cho mọi đơn', type: 'shipping', value: 50_000, expiresAt: new Date(Date.now() + 30 * DAY).toISOString(), status: 'active' },
];
const MEMBER = { tier: 'thuong', tiers: ['thuong', 'vilenser', 'vip-vilenser', 'svip-vilenser'], next: { tier: 'vilenser', remaining: 1_500_000 }, topTierBenefit: '' };

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
  resetPopup();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The welcome step's two reads; `failing` answers a server error instead. */
function network(failing?: '/api/vouchers' | '/api/loyalty') {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === failing) return fail({ code: 'server_error', message: 'Down' }, 500);
    if (url === '/api/vouchers') return ok({ vouchers: WALLET, counts: { available: WALLET.length, used: 0, expired: 0 } });
    if (url === '/api/loyalty') return ok({ member: MEMBER });
    throw new Error(`unexpected ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const welcomeTitle = (dict: Dict) => fill(dict.auth.welcome.title, { name: NAME });

/** Signed in by a sign-up code, on welcome. */
async function toWelcome(dict: Dict, options?: Parameters<typeof open>[1]) {
  act(() => useSessionStore.getState().setUser(NEW_USER));
  open('welcome', options);
  await screen.findByRole('heading', { name: welcomeTitle(dict) });
}

describe('welcome', () => {
  it.each(locales)('lists the wallet\'s vouchers as tickets, each with its "Điều kiện", and the tier tag, in %s', async (locale) => {
    const fetchMock = network();
    const dict = renderPopup(locale);
    await toWelcome(dict);

    const list = await screen.findByRole('list');
    expect(within(list).getAllByRole('listitem').map((li) => li.querySelector('p')!.textContent)).toEqual(WALLET.map((v) => v.title));
    const conditions = screen.getAllByRole('button', { name: dict.voucherTicket.conditions });
    expect(conditions).toHaveLength(WALLET.length);
    expect(await screen.findByText(dict.tiers.thuong)).toBeInTheDocument();
    expect(screen.getByText(dict.auth.welcome.tier)).toBeInTheDocument();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(expect.arrayContaining(['/api/vouchers', '/api/loyalty']));
    // Focus moves into the step that has no field: its first control.
    expect(screen.getByRole('button', { name: dict.auth.welcome.shop })).toHaveFocus();
    await userEvent.click(conditions[0]);
    // The terms open over the pop-up, with a close button of their own.
    const terms = await screen.findByRole('dialog', { name: dict.voucherTicket.termsTitle });
    expect(within(terms).getAllByRole('listitem').map((li) => li.textContent)).toEqual(WALLET[0].terms);
    for (const name of [dict.voucherTicket.use, dict.voucherTicket.useNow]) expect(within(terms).queryByRole('button', { name })).not.toBeInTheDocument();
    await userEvent.click(within(terms).getByRole('button', { name: dict.voucherTicket.close }));
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1));
  });

  it.each(locales.flatMap((locale) => (['/api/vouchers', '/api/loyalty'] as const).map((read) => [locale, read] as const)))(
    'says so when a read fails, with the way to the voucher wallet, in %s (%s)',
    async (locale, read) => {
      network(read);
      const dict = renderPopup(locale);
      await toWelcome(dict);
      const t = dict.auth.welcome;
      const line = await screen.findByText(t.readFailed, { exact: false });
      expect(line.closest('[role="alert"]')).not.toBeNull();
      const wallet = screen.getByRole('link', { name: t.wallet });
      expect(wallet).toHaveAttribute('href', `/${locale}/account/vouchers`);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(`/${locale}/account/vouchers`, { stripLocale: true }))).not.toBeNull();
      await userEvent.click(wallet);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(toast()).toBeUndefined();
    },
  );

  it('says nothing failed while both reads answer', async () => {
    network();
    const dict = renderPopup();
    await toWelcome(dict);
    await screen.findByText(dict.tiers.thuong);
    expect(within(screen.getByRole('dialog')).getByRole('alert')).toBeEmptyDOMElement();
  });

  it.each([['"Mua sắm ngay"', 'shop'], ['X', 'close']] as const)('closes on %s and stays on the page, refreshed, with no toast', async (_, way) => {
    network();
    const dict = renderPopup();
    await toWelcome(dict);
    await userEvent.click(screen.getByRole('button', { name: way === 'shop' ? dict.auth.welcome.shop : dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.push).not.toHaveBeenCalled();
    expect(toast()).toBeUndefined();
  });

  it('goes to next on "Mua sắm ngay", when the pop-up was opened with one', async () => {
    network();
    const dict = renderPopup();
    await toWelcome(dict, { next: '/vi/checkout' });
    await userEvent.click(screen.getByRole('button', { name: dict.auth.welcome.shop }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/vi/checkout'));
  });

  it.each(locales)('takes "Xem quyền lợi" to /loyalty and closes, with no toast, in %s', async (locale) => {
    network();
    const dict = renderPopup(locale);
    await toWelcome(dict);
    const link = screen.getByRole('link', { name: dict.auth.welcome.benefits });
    expect(link).toHaveAttribute('href', `/${locale}/loyalty`);
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(`/${locale}/loyalty`, { stripLocale: true }))).not.toBeNull();
    await userEvent.click(link);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast()).toBeUndefined();
  });
});

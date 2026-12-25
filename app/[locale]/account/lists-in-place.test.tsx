import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArrivalWatch } from '@/components/layout/arrive';
import { resetMockOrdersState } from '@/lib/api/resources/orders/mock';
import { ordersHref } from '@/lib/orders/display-status';
import { walletHref } from '@/lib/vouchers/wallet';
import { atWidth } from '@/tests/at-width';
import { isDimmed, listCards, noteRises } from '@/tests/note-rises';

const { jar } = vi.hoisted(() => ({ jar: new Map<string, string>() }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined) }),
}));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
process.env.AUTH_COOKIE_SECRET = 'test-secret';
// The pages read through their own route handlers.
vi.mock('@/lib/api/server-fetch', async () => {
  const [orders, vouchers] = await Promise.all([import('@/app/api/orders/route'), import('@/app/api/vouchers/route')]);
  return { fetchViaSelf: (path: string) => (path.startsWith('/api/orders') ? orders : vouchers).GET(new Request(`http://localhost${path}`)) };
});

const { signSession } = await import('@/lib/auth/cookie');
const { mockOrders } = await import('@/lib/api/resources/orders/mock');
const { default: OrderHistoryPage } = await import('./orders/(list)/page');
const { default: VoucherWalletPage } = await import('./vouchers/page');

const rose = noteRises();
beforeEach(() => {
  resetMockOrdersState();
  jar.set('vivimoon_session', signSession('u-001'));
  atWidth(true);
});

/** A visit's first page is the list at `address`; `go` taps the link to another and brings its answer. */
async function open(Page: typeof OrderHistoryPage, address: string) {
  const drawn = async (at: string) => {
    window.history.replaceState(null, '', at);
    return <><ArrivalWatch />{await Page({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(window.location.search))) })}</>;
  };
  const view = render(await drawn(address));
  return async (next: string) => {
    rose.length = 0;
    const hadCards = listCards().length > 0;
    await userEvent.click(screen.getAllByRole('link').find((link) => link.getAttribute('href') === next)!);
    if (hadCards) expect(isDimmed()).toBe(true);
    expect(rose).toEqual([]);
    const page = await drawn(next);
    await act(async () => view.rerender(page));
    expect(isDimmed()).toBe(false);
    expect(rose).toEqual(listCards());
    return listCards().length;
  };
}

describe('the account’s lists change in place (#619)', () => {
  it('Orders: the cards of page 2 rise, then those of another tab, and of "Tất cả" after a tab with none', async () => {
    const line = { lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, purchaseUnit: 'single', rx: { sph: -2.5 } } as const;
    for (let i = 0; i < 12; i++) {
      await mockOrders.place({
        lines: [line], paymentMethod: 'qr', loyaltyPhone: '0911111111', shippingOptionId: 'standard',
        address: { recipient: 'Alice', phone: '0900000000', line1: '1 Le Loi', ward: 'Bến Nghé', province: 'Hồ Chí Minh' },
      }, 'u-001');
    }
    const go = await open(OrderHistoryPage, ordersHref('vi'));
    expect(await go(ordersHref('vi', 'all', 2))).toBeGreaterThan(0);
    expect(await go(ordersHref('vi', 'delivered'))).toBeGreaterThan(0);
    const list = mockOrders.list;
    const none = vi.spyOn(mockOrders, 'list').mockImplementation(async (...args) => ({ ...await list(...args), orders: [] }));
    expect(await go(ordersHref('vi', 'cancelled'))).toBe(0);
    none.mockRestore();
    expect(await go(ordersHref('vi'))).toBeGreaterThan(0);
  });

  it('Voucher Wallet: the tickets of each tab rise', async () => {
    const go = await open(VoucherWalletPage, walletHref('vi'));
    expect(await go(walletHref('vi', 'used'))).toBeGreaterThan(0);
    expect(await go(walletHref('vi', 'expired'))).toBeGreaterThan(0);
    expect(await go(walletHref('vi'))).toBeGreaterThan(0);
  });
});

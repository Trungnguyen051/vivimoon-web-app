import { existsSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales } from '@/lib/i18n/config';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { SEGMENT_ROOT } from '@/tests/route-tree';
import type { Order } from '@/lib/api/schemas/orders';
import AccountLayout from './layout';
import OrderLayout from './orders/[id]/layout';

vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  usePathname: () => '/vi/account/profile',
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
const answers = vi.hoisted(() => ({ order: undefined as unknown }));
vi.mock('@/lib/api/server-fetch', () => ({
  fetchViaSelf: async (path: string) =>
    path === '/api/account' ? Response.json({ ok: true, data: { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678' } })
      : path.startsWith('/api/orders/') && answers.order ? Response.json({ ok: true, data: answers.order })
        : Response.json({ ok: false, error: path === '/api/loyalty' ? { code: 'unauthorized', message: 'none' } : { code: 'not_found', message: 'not there' } }, { status: 404 }),
}));

const ACCOUNT_DIR = join(SEGMENT_ROOT, 'account');
/** Every account page's folder but the index's, which only forwards. */
const PAGES = readdirSync(ACCOUNT_DIR, { recursive: true, encoding: 'utf8' }).filter((file) => basename(file) === 'page.tsx').map(dirname).filter((dir) => dir !== '.');
const loadLoading = async (dir: string): Promise<() => React.ReactNode> => (await import(/* @vite-ignore */ join(process.cwd(), ACCOUNT_DIR, dir, 'loading.tsx'))).default;

afterEach(() => { cleanup(); answers.order = undefined; });

describe('the account pages’ loading screens (spec #585)', () => {
  it('stand beside each page, and never over the index’s redirect or over an order’s 404', () => {
    expect(PAGES).toHaveLength(6);
    for (const dir of PAGES) expect(existsSync(join(ACCOUNT_DIR, dir, 'loading.tsx')), dir).toBe(true);
    for (const above of ['.', 'orders']) expect(existsSync(join(ACCOUNT_DIR, above, 'loading.tsx')), above).toBe(false);
  });

  describe.each(locales)('in %s', (locale) => {
    const dict = getDictionary(locale);
    const TITLES: Record<string, string> = {
      profile: dict.account.accountInfo, addresses: dict.addresses.title, favorites: dict.favorites.title, vouchers: dict.vouchers.title, 'orders/(list)': dict.orders.title,
    };
    it.each(PAGES.filter((dir) => dir !== 'orders/[id]'))('%s shows its title, written, over grey parts', async (dir) => {
      const Loading = await loadLoading(dir);
      render(await AccountLayout({ children: <Loading />, params: Promise.resolve({ locale }) }));
      expect(screen.getByText(TITLES[dir], { selector: '[data-slot="title-bar"]' })).toBeInTheDocument();
      expect(document.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(5);
    });

    const openOrder = async () => {
      const Loading = await loadLoading('orders/[id]');
      return OrderLayout({ children: <Loading />, params: Promise.resolve({ locale, id: 'any' }) });
    };
    it.each([['order-seed-1', true], ['order-seed-5', false]])('%s shows its code; its steps only when it has them', async (id, hasSteps) => {
      const order = (await mockOrders.get(id)) as Order;
      answers.order = order;
      render(await openOrder());
      expect(screen.getByText(new RegExp(order.code))).toBeInTheDocument();
      // The steps' round marks.
      expect(document.querySelectorAll('[data-slot="skeleton"].size-6').length > 0).toBe(hasSteps);
    });

    it('an order that is not the member’s is not found above the loading screen, where the answer is still 404', async () => {
      await expect(openOrder()).rejects.toMatchObject({ digest: expect.stringContaining('404') });
    });
  });
});

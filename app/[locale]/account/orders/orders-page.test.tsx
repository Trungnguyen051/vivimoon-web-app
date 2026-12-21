import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { isValidElement } from 'react';
import type { Order } from '@/lib/api/schemas/orders';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => { jar.set(name, value); },
    delete: (name: string) => { jar.delete(name); },
  }),
}));
const routerBack = vi.fn();
const nav = vi.hoisted(() => ({ pathname: '/vi/account/orders' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), back: routerBack }),
  usePathname: () => nav.pathname,
  notFound: () => { throw new Error('not found'); },
}));
process.env.AUTH_COOKIE_SECRET = 'test-secret';

// The server page reads through its own route handlers: the real `GET /api/orders` and `GET /api/orders/{id}`.
const { GET: listRoute } = await import('@/app/api/orders/route');
const { GET: detailRoute } = await import('@/app/api/orders/[id]/route');
const { POST: cancelRoute } = await import('@/app/api/orders/[id]/cancel/route');
const { POST: receivedRoute } = await import('@/app/api/orders/[id]/received/route');
vi.mock('@/lib/api/server-fetch', () => ({
  fetchViaSelf: async (path: string) => {
    const detail = /^\/api\/orders\/([^/?]+)$/.exec(path);
    if (detail) return detailRoute(new Request(`http://localhost${path}`), { params: Promise.resolve({ id: detail[1] }) });
    return listRoute(new Request(`http://localhost${path}`));
  },
}));

const { default: OrderHistoryPage } = await import('./page');
const { OrdersView } = await import('./orders-view');
const { OrderCard } = await import('./order-card');
const { withProducts } = await import('@/components/commerce/history-lines');
const { default: OrderDetailPage } = await import('./[id]/page');
const { default: ProductsHomePage } = await import('../../products/page');
const { signSession } = await import('@/lib/auth/cookie');
const { mockOrders, resetMockOrdersState } = await import('@/lib/api/resources/orders/mock');
const { getDictionary } = await import('@/lib/i18n/dictionaries');
const { fill } = await import('@/lib/i18n/fill');
const { ORDER_TABS, DISPLAY_STATUS, orderInTab, ordersHref } = await import('@/lib/orders/display-status');
const { productListPath } = await import('@/lib/products/listing-url');

const dict = getDictionary('vi');
const signIn = (userId: string) => jar.set('vivimoon_session', signSession(userId));
const SINGLE = { purchaseUnit: 'single', rx: { sph: -2.5 } } as const;
const place = (userId: string) => mockOrders.place({
  lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, ...SINGLE }],
  address: { recipient: 'Alice', phone: '0900000000', line1: '1 Le Loi', ward: 'Bến Nghé', province: 'Hồ Chí Minh' },
  paymentMethod: 'qr', loyaltyPhone: '0911111111', shippingOptionId: 'standard',
}, userId);

/** Renders the page the way Next does for an address: the path's query becomes `searchParams`. */
async function open(href: string) {
  const url = new URL(href, 'http://localhost');
  render(await OrderHistoryPage({
    params: Promise.resolve({ locale: 'vi' }),
    searchParams: Promise.resolve(Object.fromEntries(url.searchParams)),
  }));
}
const tabs = () => within(screen.getByRole('tablist', { name: dict.orders.tabsLabel }));
const cards = () => screen.queryAllByRole('article');

beforeEach(() => { cleanup(); jar.clear(); resetMockOrdersState(); nav.pathname = '/vi/account/orders'; routerBack.mockClear(); sessionStorage.clear(); });

describe('the order history page', () => {
  it('draws a tab for every display status with its count, and marks the one asked for', async () => {
    signIn('u-001');
    const { counts } = await (await listRoute(new Request('http://localhost/api/orders'))).json().then((b) => b.data);
    await open('/vi/account/orders?status=delivered');
    for (const tab of ORDER_TABS) {
      const label = tab === 'all' ? dict.orders.allTab : dict.orders.display[tab];
      const element = tabs().getByRole('tab', { name: fill(dict.orders.tabLabel, { label, count: counts[tab] }) });
      expect(element, tab).toHaveAttribute('aria-selected', String(tab === 'delivered'));
    }
  });

  it('carries the sticky classes for a phone only (jsdom has no layout: the scroll is measured in a browser), with a link for every tab', async () => {
    signIn('u-001');
    await open('/vi/account/orders');
    // The Tabs root is the sticky box (its parent is the page's column, so it stays while every card scrolls past); jsdom has no layout, the measured proof is in the evidence folder.
    const root = screen.getByRole('tablist', { name: dict.orders.tabsLabel }).closest('[data-slot="tabs"]')!;
    expect(root).toHaveClass('max-lg:sticky', 'max-lg:top-(--site-header-height)', 'max-lg:z-30', 'max-lg:bg-white');
    expect(root.className).not.toMatch(/(^|\s)(sticky|fixed)(\s|$)/);
    const hrefs = tabs().getAllByRole('tab').map((t) => t.getAttribute('href'));
    expect(hrefs).toEqual(ORDER_TABS.map((id) => ordersHref('vi', id)));
  });

  it('logs no console error: the tabs are links, which Base UI must be told are not native buttons', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    signIn('u-001');
    await open('/vi/account/orders');
    expect(error.mock.calls.map((args) => String(args[0]))).toEqual([]);
    error.mockRestore();
  });

  it('hands each client order card only the words it reads, not the whole dictionary', async () => {
    signIn('u-001');
    const { orders, ...list } = await (await listRoute(new Request('http://localhost/api/orders'))).json().then((b) => b.data);
    const cards = await Promise.all(orders.map(async (order: Order) => ({ order, lines: await withProducts(order.lines) })));
    const found: Record<string, unknown>[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!isValidElement(node)) return;
      const props = node.props as Record<string, unknown>;
      if (node.type === OrderCard) found.push(props.dict as Record<string, unknown>);
      walk(props.children);
    };
    walk(OrdersView({ list, cards, tab: 'all', locale: 'vi', dict }));
    expect(found).toHaveLength(cards.length);
    for (const cardDict of found) {
      expect(Object.keys(cardDict).sort()).toEqual(['cart', 'collection', 'common', 'filters', 'orders', 'rx']);
      expect(Object.keys(cardDict.common as object)).toEqual(['close']);
      expect(Object.keys(cardDict.cart as object)).toEqual(['giftLabel']);
    }
  });

  it.each(ORDER_TABS)('following the %s tab shows that tab\'s orders and no others', async (tab) => {
    signIn('u-001');
    await open('/vi/account/orders');
    const href = tabs().getAllByRole('tab').map((t) => t.getAttribute('href')).find((h) => h === ordersHref('vi', tab));
    expect(href).toBeDefined();
    cleanup();
    await open(href!);
    const { orders } = await (await listRoute(new Request(`http://localhost/api/orders?status=${tab}`))).json().then((b) => b.data);
    expect(cards()).toHaveLength(orders.length);
    for (const order of orders) {
      const card = within(cards().find((c) => within(c).queryByText(fill(dict.orders.card.code, { code: order.code })))!);
      expect(orderInTab(order.status, tab)).toBe(true);
      expect(card.getByText(dict.orders.display[DISPLAY_STATUS[order.status as keyof typeof DISPLAY_STATUS]])).toBeInTheDocument();
    }
  });

  it('reads a malformed status or page as "all" and page 1', async () => {
    signIn('u-001');
    await open('/vi/account/orders?status=nope&page=abc');
    expect(tabs().getByRole('tab', { selected: true })).toHaveTextContent(dict.orders.allTab);
    expect(cards().length).toBeGreaterThan(0);
  });

  it('shows the empty state under the tabs for a tab with no orders, and hides the tabs for a member with none', async () => {
    signIn('u-002'); // seeds: packed, out for delivery, returned; nothing delivered
    await open('/vi/account/orders?status=delivered');
    expect(cards()).toEqual([]);
    expect(screen.getByRole('heading', { name: dict.orders.empty.title })).toBeInTheDocument();
    expect(tabs().getAllByRole('tab')).toHaveLength(ORDER_TABS.length);
    cleanup();
    signIn('u-no-orders');
    await open('/vi/account/orders');
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: dict.orders.empty.title })).toBeInTheDocument();
    expect(screen.getByText(dict.orders.empty.text)).toBeInTheDocument();
  });

  it('"Mua sắm ngay" goes to the product list', async () => {
    signIn('u-no-orders');
    await open('/vi/account/orders');
    const href = screen.getByRole('link', { name: dict.orders.empty.shop }).getAttribute('href');
    expect(href).toBe(productListPath('vi'));
    cleanup();
    render(await ProductsHomePage({ params: Promise.resolve({ locale: 'vi' }) })); // the page the address is, as a shopper lands on it
    expect(screen.getByRole('heading', { level: 2, name: dict.home.moments.title })).toBeInTheDocument();
  });

  it('pages by 10 under the kit Pagination, each link an address, and follows page 2', async () => {
    signIn('u-001');
    for (let i = 0; i < 12; i++) await place('u-001');
    await open('/vi/account/orders');
    expect(cards()).toHaveLength(10);
    const pager = within(screen.getByRole('navigation', { name: dict.collection.pagination.label }));
    const hrefs = pager.getAllByRole('link').map((l) => l.getAttribute('href'));
    expect(hrefs).toContain(ordersHref('vi', 'all', 2));
    cleanup();
    await open(ordersHref('vi', 'all', 2));
    const { counts } = await (await listRoute(new Request('http://localhost/api/orders'))).json().then((b) => b.data);
    expect(cards()).toHaveLength(Math.min(10, counts.all - 10));
    expect(within(screen.getByRole('navigation', { name: dict.collection.pagination.label })).getByRole('link', { current: 'page' })).toHaveTextContent('2');
  });

  it('draws no pagination for a single page', async () => {
    signIn('u-001');
    await open('/vi/account/orders');
    expect(screen.queryByRole('navigation', { name: dict.collection.pagination.label })).not.toBeInTheDocument();
  });

  it('opens the order from "Xem chi tiết" and from its code', async () => {
    signIn('u-001');
    await open('/vi/account/orders');
    const card = within(cards().find((c) => within(c).queryByText(fill(dict.orders.card.code, { code: 'VVM-SEED0004' })))!);
    const hrefs = [card.getByRole('link', { name: dict.orders.card.details }), card.getByRole('link', { name: fill(dict.orders.card.code, { code: 'VVM-SEED0004' }) })].map((l) => l.getAttribute('href'));
    expect(hrefs).toEqual(['/vi/account/orders/order-seed-4', '/vi/account/orders/order-seed-4']);
    cleanup();
    render(await OrderDetailPage({ params: Promise.resolve({ locale: 'vi', id: 'order-seed-4' }) }));
    expect(screen.getByRole('heading', { level: 1, name: fill(dict.orders.card.code, { code: 'VVM-SEED0004' }) })).toBeInTheDocument();
    // A delivered order's actions are the mock's, drawn by the real detail page: "Hoàn hàng" and "Mua lại".
    expect(screen.getByRole('button', { name: dict.orderDetail.return.action })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: dict.orders.buyAgain })).toBeInTheDocument();
  });

  it('follows the detail\'s back link to the order history, and the tab and page the member left come back', async () => {
    signIn('u-001');
    await open('/vi/account/orders');
    const card = within(cards().find((c) => within(c).queryByText(fill(dict.orders.card.code, { code: 'VVM-SEED0004' })))!);
    await userEvent.click(card.getByRole('link', { name: dict.orders.card.details }));
    cleanup();
    nav.pathname = '/vi/account/orders/order-seed-4';
    render(await OrderDetailPage({ params: Promise.resolve({ locale: 'vi', id: 'order-seed-4' }) }));
    const back = screen.getByRole('link', { name: dict.orders.title });
    expect(back).toHaveAttribute('href', '/vi/account/orders');
    await userEvent.click(back);
    expect(routerBack).toHaveBeenCalledTimes(1); // opened from the list: Back, to its tab, page and scroll
    cleanup();
    await open(back.getAttribute('href')!); // opened any other way: the list's own address
    expect(cards().length).toBeGreaterThan(0);
  });
});

// CODING_STANDARDS: an action that ends an order needs a read-side guard on every page that shows it. The list and the detail are server reads.
const cancel = (id: string) => cancelRoute(
  new Request('http://localhost', { method: 'POST', body: JSON.stringify({ reason: 'change-product' }) }), { params: Promise.resolve({ id }) },
);
const received = (id: string) => receivedRoute(new Request('http://localhost', { method: 'POST' }), { params: Promise.resolve({ id }) });
const detail = async (id: string) => { render(await OrderDetailPage({ params: Promise.resolve({ locale: 'vi', id }) })); };

describe('the order history after an order is cancelled (read-side guard)', () => {
  it('shows "Đã huỷ" and the cancelled order\'s actions on a reload, with the tab counts moved on', async () => {
    signIn('u-001');
    const before = await (await listRoute(new Request('http://localhost/api/orders'))).json().then((b) => b.data);
    const seed = before.orders.find((o: { id: string }) => o.id === 'order-seed-1');
    expect(seed.actions).toContain('cancel');

    expect((await cancel('order-seed-1')).status).toBe(200);

    // A reload, and Back to the same address, are both a fresh read.
    for (let reload = 0; reload < 2; reload++) {
      cleanup();
      await open('/vi/account/orders');
      const card = within(cards().find((c) => within(c).queryByText(fill(dict.orders.card.code, { code: 'VVM-SEED0001' })))!);
      expect(card.getByText(dict.orders.display.cancelled)).toBeInTheDocument();
      expect(card.queryByText(dict.orders.display.pending)).not.toBeInTheDocument();
      expect(card.queryByRole('button', { name: dict.orders.cancel.action })).not.toBeInTheDocument();
      expect(card.getByRole('button', { name: dict.orders.buyAgain })).toBeInTheDocument();
    }
    const after = await mockOrders.list('u-001');
    expect(after.counts.cancelled).toBe(before.counts.cancelled + 1);
    expect(after.counts.pending).toBe(before.counts.pending - 1);
  });

  it.each(['order-seed-1', 'order-seed-2'])('shows the cancelled %s on its detail after Back or a reload: "Đã huỷ", no steps, no "Huỷ đơn hàng"', async (id) => {
    signIn('u-001');
    await detail(id);
    expect(screen.getByRole('button', { name: dict.orders.cancel.action })).toBeInTheDocument();
    cleanup();
    expect((await cancel(id)).status).toBe(200);
    for (let reload = 0; reload < 2; reload++) {
      cleanup();
      await detail(id);
      expect(screen.getByText(dict.orders.display.cancelled)).toHaveAttribute('data-status', 'cancelled');
      expect(screen.queryByRole('button', { name: dict.orders.cancel.action })).not.toBeInTheDocument();
      expect(screen.queryByRole('list', { name: dict.orderDetail.status })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: dict.orders.buyAgain })).toBeInTheDocument();
    }
  });

  it('a second cancel of the same order is refused, so a stale tab cannot cancel twice', async () => {
    signIn('u-001');
    expect((await cancel('order-seed-1')).status).toBe(200);
    expect((await cancel('order-seed-1')).status).toBe(409);
  });
});

describe('the order history after "Đã nhận được hàng" (read-side guard)', () => {
  it('shows "Đã giao" with no "Đã nhận được hàng" on the list and the detail after a reload', async () => {
    signIn('u-001');
    await open('/vi/account/orders');
    const code = fill(dict.orders.card.code, { code: 'VVM-SEED0003' });
    const card = () => within(cards().find((c) => within(c).queryByText(code))!);
    expect(card().getByRole('button', { name: dict.orders.received.action })).toBeInTheDocument();
    cleanup();

    expect((await received('order-seed-3')).status).toBe(200);

    await open('/vi/account/orders');
    expect(card().getByText(dict.orders.display.delivered)).toHaveAttribute('data-status', 'delivered');
    expect(card().queryByRole('button', { name: dict.orders.received.action })).not.toBeInTheDocument();
    cleanup();
    await detail('order-seed-3');
    expect(screen.getByText(dict.orders.display.delivered, { selector: '[data-status]' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: dict.orders.received.action })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: dict.orderDetail.return.action })).toBeInTheDocument();
  });
});

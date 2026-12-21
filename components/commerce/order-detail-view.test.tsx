import { isValidElement } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCartStore } from '@/features/cart/cart-store';
import { useToastStore } from '@/features/toast/toast-store';
import { ORDER_ACTIONS } from '@/lib/api/resources/orders/mock';
import type { Order, OrderAction } from '@/lib/api/schemas/orders';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/fill';
import { markOpenedFromList } from '@/lib/orders/back-to-list';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/orders/statuses';
import { contactHotline, contactZalo } from '@/lib/support/contact-channels';
import { formatDate, formatPhone, formatPrice } from '@/lib/utils/format';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { withProducts } from './history-lines';
import { OrderDetailView } from './order-detail-view';

const push = vi.fn();
const back = vi.fn();
const DETAIL_PATH = '/vi/account/orders/o1';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, back, refresh: vi.fn() }), usePathname: () => DETAIL_PATH }));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, '');
  useCartStore.setState({ lines: [], hydrated: true });
  useToastStore.setState({ toast: null, open: false });
  push.mockClear();
  back.mockClear();
});

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: 'o1', code: 'VVM-TEST0001', status: 'placed', actions: [], placedAt: '2024-03-15T03:00:00.000Z',
    lines: [{ lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' }],
    totals: { subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 0, total: 125_000, currency: 'VND' },
    address: { recipient: 'Nguyễn Thị Thu Hà', phone: '0909000000', line1: '123 Nguyễn Huệ', ward: 'Bến Nghé', province: 'TP.HCM' },
    payment: { method: 'qr', status: 'pending' },
    ...overrides,
  };
}

/** The view as the pages draw it: the order, its catalogue lines, the actions the order carries. */
async function renderView(o: Order, { locale = 'vi', signedIn = true, actions = true }: { locale?: Locale; signedIn?: boolean; actions?: boolean } = {}) {
  const lines = await withProducts(o.lines);
  // The tracking result's public order has no `actions` at all.
  const { actions: _actions, ...publicOrder } = o;
  render(<OrderDetailView order={actions ? o : publicOrder} lines={lines} locale={locale} dict={getDictionary(locale)} signedIn={signedIn} onOrder={actions ? vi.fn() : undefined} />);
}

/** The detail as a page draws it, for a test that renders it more than once. */
async function detailElement() {
  const o = order();
  return <OrderDetailView order={o} lines={await withProducts(o.lines)} locale="vi" dict={getDictionary('vi')} signedIn onOrder={vi.fn()} />;
}

const buttons = () => screen.queryAllByRole('button').map((b) => b.textContent);
const currentStep = () => screen.getByRole('listitem', { current: 'step' });
const stepList = () => screen.getByRole('list', { name: getDictionary('vi').orderDetail.status });

describe('OrderDetailView header', () => {
  it.each(locales)('titles the order by its code with the date placed and the display status as a pill, in %s', async (locale) => {
    const dict = getDictionary(locale);
    await renderView(order({ status: 'packed' }), { locale });
    expect(screen.getByRole('heading', { level: 1, name: fill(dict.orders.card.code, { code: 'VVM-TEST0001' }) })).toBeInTheDocument();
    expect(screen.getByText(`${dict.orderDetail.placedOn}: ${formatDate('2024-03-15T03:00:00.000Z')}`)).toBeInTheDocument();
    expect(screen.getByText(dict.orders.display.packing, { selector: '[data-status]' })).toHaveAttribute('data-status', 'packing');
  });

  it.each(ORDER_STATUSES)('pills a %s order with the label of its display status', async (status) => {
    const dict = getDictionary('vi');
    await renderView(order({ status }));
    const display = DISPLAY_STATUS[status];
    expect(screen.getByText(dict.orders.display[display], { selector: `[data-status="${display}"]` })).toBeInTheDocument();
  });

  it('can draw the code as an h2, where the page has its own h1 (the tracking page)', async () => {
    const lines = await withProducts(order().lines);
    render(<OrderDetailView order={order()} lines={lines} locale="vi" dict={getDictionary('vi')} signedIn={false} titleAs="h2" />);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /VVM-TEST0001/ })).toBeInTheDocument();
  });
});

describe('OrderDetailView timeline', () => {
  const dict = getDictionary('vi');
  // [status, the step it is on, how many steps before it are done]
  it.each<[OrderStatus, string, number]>([
    ['placed', dict.orders.display.pending, 0],
    ['confirmed', dict.orders.display.packing, 1],
    ['packed', dict.orders.display.packing, 1],
    ['shipped', dict.orders.display.shipping, 2],
    ['out_for_delivery', dict.orders.display.shipping, 2],
    ['delivered', dict.orders.display.delivered, 3],
  ])('puts a %s order on "%s" with %i done steps before it', async (status, label, done) => {
    await renderView(order({ status }));
    expect(currentStep()).toHaveTextContent(label);
    const states = within(stepList()).getAllByRole('listitem').map((li) => li.getAttribute('data-state'));
    expect(states).toEqual([...Array(done).fill('done'), 'current', ...Array(3 - done).fill('upcoming')]);
  });

  it('has four steps, the last "Đã nhận" on desktop and "Đã giao" on a phone', async () => {
    await renderView(order());
    const steps = within(stepList()).getAllByRole('listitem');
    expect(steps).toHaveLength(4);
    const last = steps[3];
    expect(within(last).getByText(dict.orderDetail.receivedStep)).toHaveClass('max-lg:hidden');
    expect(within(last).getByText(dict.orders.display.delivered)).toHaveClass('lg:hidden');
    expect(steps.slice(0, 3).map((s) => s.textContent)).toEqual([dict.orders.display.pending, dict.orders.display.packing, dict.orders.display.shipping]);
  });

  it('has no payment step, whatever the order was paid with', async () => {
    await renderView(order({ payment: { method: 'cod', status: 'pending' } }));
    expect(screen.queryByText(/thanh toán/i, { selector: 'li *' })).not.toBeInTheDocument();
  });

  it.each<OrderStatus>(['cancelled', 'returned'])('shows a %s order as its pill with no steps and no status card', async (status) => {
    await renderView(order({ status }));
    expect(screen.queryByRole('list', { name: dict.orderDetail.status })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: dict.orderDetail.status })).not.toBeInTheDocument();
    expect(screen.getByText(dict.orders.display[DISPLAY_STATUS[status]], { selector: '[data-status]' })).toBeInTheDocument();
  });
});

describe('OrderDetailView products and totals', () => {
  // p-aqua-daily-30 is "Aqua Daily" (content/mock/products.ts).
  const lines: Order['lines'] = [
    { lineKey: 'l1', variantId: 'p-aqua-daily-30', quantity: 2, unitPrice: 125_000, lineTotal: 250_000, currency: 'VND' },
    { lineKey: 'l2', variantId: 'p-mystic-daily-violet-30', quantity: 1, unitPrice: 90_000, lineTotal: 90_000, currency: 'VND', discountPercent: 25 },
  ];
  const totals = { subtotal: 340_000, discount: 30_000, appliedVouchers: [], shipping: 0, total: 310_000, currency: 'VND' as const };

  it('lists every line as an order item row with its quantity and line total, under "Sản phẩm"', async () => {
    await renderView(order({ lines, totals }));
    const card = screen.getByRole('region', { name: getDictionary('vi').orderDetail.lineItems });
    const rows = within(card).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Aqua Daily Clear');
    expect(rows[0]).toHaveTextContent('x2');
    expect(rows[0]).toHaveTextContent(formatPrice(250_000, 'VND', 'vi'));
    expect(rows[1]).toHaveTextContent('-25%');
  });

  it.each(locales)('draws the cart\'s four money rows from the order\'s totals, in %s', async (locale) => {
    const dict = getDictionary(locale);
    await renderView(order({ lines, totals }), { locale });
    const card = within(screen.getByRole('region', { name: dict.orderDetail.lineItems }));
    const row = (label: string) => card.getByText(label).parentElement!;
    expect(row(fill(dict.cart.subtotalCount, { count: 3 }))).toHaveTextContent(formatPrice(340_000, 'VND', locale));
    expect(row(dict.cart.discount)).toHaveTextContent(`-${formatPrice(30_000, 'VND', locale)}`);
    expect(row(dict.cart.shipping)).toHaveTextContent(dict.cart.free);
    expect(row(dict.cart.total)).toHaveTextContent(formatPrice(310_000, 'VND', locale));
  });

  it('shows a paid shipping fee as money, not "Miễn phí"', async () => {
    const dict = getDictionary('vi');
    await renderView(order({ lines, totals: { ...totals, shipping: 15_000, total: 325_000 } }));
    const row = within(screen.getByRole('region', { name: dict.orderDetail.lineItems })).getByText(dict.cart.shipping).parentElement!;
    expect(row).toHaveTextContent(formatPrice(15_000, 'VND', 'vi'));
    expect(row).not.toHaveTextContent(dict.cart.free);
  });
});

describe('OrderDetailView delivery card', () => {
  const dict = getDictionary('vi');
  const field = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling;

  it('shows recipient, phone as the frames write it, address, shipping method and Carrier Tracking Code', async () => {
    await renderView(order({ status: 'shipped', shippingMethod: 'express', carrierTrackingCode: 'SPX2330404994944' }));
    const d = dict.orderDetail;
    expect(field(d.recipient)).toHaveTextContent('Nguyễn Thị Thu Hà');
    expect(field(d.phone)).toHaveTextContent(formatPhone('0909000000'));
    expect(field(d.address)).toHaveTextContent('123 Nguyễn Huệ, Bến Nghé, TP.HCM');
    expect(field(d.shippingMethod)).toHaveTextContent('Giao hàng nhanh');
    expect(field(d.carrierTrackingCode)).toHaveTextContent('SPX2330404994944');
  });

  it('shows "—" for details the order does not have yet, and no payment method', async () => {
    await renderView(order());
    expect(field(dict.orderDetail.shippingMethod)).toHaveTextContent('—');
    expect(field(dict.orderDetail.carrierTrackingCode)).toHaveTextContent('—');
    expect(screen.queryByText('Thanh toán')).not.toBeInTheDocument();
  });

  it('draws "Nền tảng" above the waybill, for a phone only, when the order carries a sales channel', async () => {
    await renderView(order({ salesChannel: 'Website' }));
    const labels = screen.getAllByRole('term').map((dt) => dt.textContent);
    expect(labels.indexOf(dict.orderDetail.salesChannel)).toBe(labels.indexOf(dict.orderDetail.carrierTrackingCode) - 1);
    expect(field(dict.orderDetail.salesChannel)).toHaveTextContent('Website');
    // Desktop's layer is hidden (1295:28975): the cell is not drawn from `lg`.
    expect(screen.getByText(dict.orderDetail.salesChannel, { selector: 'dt' }).parentElement).toHaveClass('lg:hidden');
  });

  it('draws no "Nền tảng" row when the order carries no sales channel', async () => {
    await renderView(order());
    expect(screen.queryByText(dict.orderDetail.salesChannel)).not.toBeInTheDocument();
  });

  it('keeps the sales channel on the tracking result, which has no actions', async () => {
    await renderView(order({ salesChannel: 'Website' }), { signedIn: false, actions: false });
    expect(field(dict.orderDetail.salesChannel)).toHaveTextContent('Website');
  });
});

describe('OrderDetailView actions', () => {
  const dict = getDictionary('vi');
  // Every distinct set of actions the mock gives a status, so a new set is a new case.
  const sets = [...new Map(ORDER_STATUSES.map((s) => [ORDER_ACTIONS[s].join(), s])).values()];
  /** The button each action draws. */
  const DRAWN: Record<OrderAction, string> = { cancel: dict.orders.cancel.action, received: dict.orders.received.action, return: dict.orderDetail.return.action, 'buy-again': dict.orders.buyAgain };

  it.each(sets)('draws the buttons of a %s order\'s actions in the drawn order', async (status) => {
    const actions = ORDER_ACTIONS[status];
    await renderView(order({ status, actions }));
    expect(buttons()).toEqual((['cancel', 'received', 'return', 'buy-again'] as const).filter((a) => actions.includes(a)).map((a) => DRAWN[a]));
    expect(document.querySelector('[data-sticky-bar]') !== null).toBe(buttons().length > 0);
  });

  it('shows "Đang đóng gói" (cancel only) with "Huỷ đơn hàng" alone in the bar, and no "Mua lại"', async () => {
    await renderView(order({ status: 'packed', actions: ['cancel'] }));
    expect(buttons()).toEqual([dict.orders.cancel.action]);
    expect(document.querySelector('[data-sticky-bar]')).not.toBeNull();
    expect(screen.queryByRole('button', { name: dict.orders.buyAgain })).not.toBeInTheDocument();
  });

  it('is one set of buttons: the sticky bar on a phone, right-aligned from desktop', async () => {
    await renderView(order({ status: 'delivered', actions: ['return', 'buy-again'] }));
    const bar = document.querySelector('[data-sticky-bar]')!;
    expect(bar).toHaveClass('fixed', 'bottom-0', 'lg:static', 'lg:justify-end');
    expect(within(bar as HTMLElement).getAllByRole('button')).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: dict.orders.buyAgain })).toHaveLength(1);
  });

  it('"Mua lại" puts the lines back in the cart and opens the cart page', async () => {
    await renderView(order({ status: 'delivered', actions: ['return', 'buy-again'] }));
    await userEvent.click(screen.getByRole('button', { name: dict.orders.buyAgain }));
    expect(useCartStore.getState().lines.map((l) => l.variantId)).toEqual(['p-aqua-daily-30']);
    expect(push).toHaveBeenCalledWith('/vi/cart');
  });

  it.each(locales)('"Hoàn hàng" opens a pop-up with the line, the hotline as a call link and a Zalo button, in %s', async (locale) => {
    const t = getDictionary(locale).orderDetail.return;
    await renderView(order({ status: 'delivered', actions: ['return', 'buy-again'] }), { locale });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: t.action }));
    const popup = within(await screen.findByRole('dialog', { name: t.title }));
    expect(popup.getByText(t.text)).toBeInTheDocument();
    const hotline = contactHotline();
    expect(popup.getByRole('link', { name: hotline.value })).toHaveAttribute('href', hotline.href);
    expect(popup.getByRole('link', { name: t.zalo })).toHaveAttribute('href', contactZalo().href);
    expect(contactZalo().href).toBe(`https://zalo.me/${hotline.value.replace(/\D/g, '')}`);
    expect(popup.getByRole('link', { name: t.zalo })).toHaveAttribute('target', '_blank');
  });

  it('closes the pop-up with its close button and leaves the order as it was', async () => {
    await renderView(order({ status: 'delivered', actions: ['return', 'buy-again'] }));
    await userEvent.click(screen.getByRole('button', { name: dict.orderDetail.return.action }));
    await userEvent.click(await screen.findByRole('button', { name: dict.common.close }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('draws no buttons and no bar on the tracking result, whatever the order\'s status', async () => {
    await renderView(order({ status: 'delivered' }), { signedIn: false, actions: false });
    expect(buttons()).toEqual([]);
    expect(document.querySelector('[data-sticky-bar]')).toBeNull();
  });

  // The tracking page renders the view as a Server Component: a function prop on any element it returns crosses to a client
  // component and the page answers 500 ("Event handlers cannot be passed to Client Component props"). jsdom never serialises
  // props, so walk the elements the server would.
  it('passes no function prop to any element when rendered without `onOrder`, as the tracking page (a Server Component) does', async () => {
    const { actions: _actions, ...publicOrder } = order({ status: 'delivered' });
    const tree = OrderDetailView({ order: publicOrder, lines: await withProducts(publicOrder.lines), locale: 'vi', dict: getDictionary('vi'), signedIn: false });
    const functionProps: string[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!isValidElement(node)) return;
      const props = node.props as Record<string, unknown>;
      for (const [key, value] of Object.entries(props)) if (typeof value === 'function') functionProps.push(key);
      walk(props.children);
    };
    walk(tree);
    expect(functionProps).toEqual([]);
  });
});

describe('OrderDetailView back link', () => {
  const dict = getDictionary('vi');
  const backLink = () => screen.getByRole('link', { name: dict.orders.title });

  it('goes to the order list, as a link to a real page', async () => {
    await renderView(order());
    const href = backLink().getAttribute('href')!;
    expect(href).toBe('/vi/account/orders');
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true }))).not.toBeNull();
  });

  it('is drawn for a signed-in member only', async () => {
    await renderView(order(), { signedIn: false, actions: false });
    expect(screen.queryByRole('link', { name: dict.orders.title })).not.toBeInTheDocument();
  });

  it('opened any other way, follows its address and does not go Back', async () => {
    await renderView(order());
    await userEvent.click(backLink());
    expect(back).not.toHaveBeenCalled();
  });

  it('opened from the order list, goes Back to it, so its tab, page and scroll return', async () => {
    markOpenedFromList(DETAIL_PATH);
    await renderView(order());
    await userEvent.click(backLink());
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('still goes Back after a reload of the detail, but not when the same address is opened later by another way', async () => {
    markOpenedFromList(DETAIL_PATH);
    const first = render(await detailElement());
    first.unmount(); // the reload: the mark was spent on the entry, the storage is empty
    expect(sessionStorage.getItem('vivimoon:order-opened-from-list')).toBeNull();
    render(await detailElement());
    await userEvent.click(backLink());
    expect(back).toHaveBeenCalledTimes(1);
    cleanup();
    history.replaceState(null, ''); // a pasted address: a new entry, no mark
    render(await detailElement());
    await userEvent.click(backLink());
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('does not go Back on a modified click (Cmd-click opens a new tab)', async () => {
    markOpenedFromList(DETAIL_PATH);
    await renderView(order());
    const user = userEvent.setup();
    await user.keyboard('{Meta>}');
    await user.click(backLink());
    expect(back).not.toHaveBeenCalled();
  });

  it('does not go Back when the list was left for another order', async () => {
    markOpenedFromList('/vi/account/orders/another');
    await renderView(order());
    await userEvent.click(backLink());
    expect(back).not.toHaveBeenCalled();
  });
});

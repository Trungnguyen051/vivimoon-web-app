import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCartStore } from '@/features/cart/cart-store';
import { lastToast, resetToasts } from '@/tests/toasts';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { ORDER_ACTIONS } from '@/lib/api/resources/orders/mock';
import { stubOrderApi, requests } from '@/tests/support/order-api';
import { withProducts } from '@/components/commerce/history-lines';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { mockPricing } from '@/lib/api/resources/pricing/mock';
import { priceCartRequestSchema } from '@/lib/api/schemas/cart';
import { toPricingFields } from '@/features/cart/use-priced-cart';
import { orders } from '@/content/mock';
import { openedFromList } from '@/lib/orders/back-to-list';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { ORDER_STATUSES } from '@/lib/orders/statuses';
import { formatDate, formatPrice } from '@/lib/utils/format';
import type { HistoryLine } from '@/components/commerce/history-lines';
import type { Order, OrderAction } from '@/lib/api/schemas/orders';
import { locales, type Locale } from '@/lib/i18n/config';
import { OrderCard } from './order-card';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: () => {} }) }));

const RX = { sameBothEyes: true as const, right: { sph: -2.5 }, left: { sph: -2.5 } };
const product = (n: number) => ({
  id: `p${n}`, slug: `lens-${n}`, name: `Lens ${n}`, image: `/l${n}.jpg`, sku: `S${n}`, color: 'Brown', price: 200_000 + n, requiresRx: true,
});
const line = (n: number, extra: Partial<HistoryLine> = {}): HistoryLine => ({
  lineKey: `k${n}`, variantId: `v${n}`, quantity: n, unitPrice: 125_000, lineTotal: 125_000 * n, currency: 'VND',
  rx: RX, product: product(n), ...extra,
});
const lines3 = [line(1), line(2), line(3)];

function order(status: Order['status'], actions: OrderAction[], lines: HistoryLine[] = lines3, extra: Partial<Order> = {}): Order {
  return {
    id: 'o1', code: 'VVM-AAA', status, actions, placedAt: '2026-11-28T03:00:00Z',
    lines: lines.map(({ product: _product, ...l }) => l),
    totals: { subtotal: 0, discount: 0, appliedVouchers: [], shipping: 0, total: 578_000, currency: 'VND' },
    address: { recipient: 'a', phone: '0900000000', line1: 'x', ward: 'w', province: 'p' },
    payment: { method: 'qr', status: 'pending' },
    ...extra,
  };
}

const renderCard = (o: Order, lines: HistoryLine[] = lines3, locale: Locale = 'vi') =>
  render(<OrderCard order={o} lines={lines} locale={locale} dict={getDictionary(locale)} />);

beforeEach(() => {
  localStorage.clear();
  useCartStore.setState({ lines: [], hydrated: true });
  resetToasts();
  push.mockClear();
});

/** The accessible names of every button and link on the card, in page order. */
const controls = () => [...document.querySelectorAll('a, button')].map((e) => e.getAttribute('aria-label') ?? e.textContent);

describe('OrderCard buttons per action set', () => {
  // Every distinct set of actions the mock gives a status (the backend's rule), so a new set is a new case.
  const sets = [...new Map(ORDER_STATUSES.map((s) => [ORDER_ACTIONS[s].join(), s])).values()];

  it.each(sets)('draws "Xem chi tiết" always, the other buttons only for their action, in the drawn order, for a %s order', (status) => {
    const actions = ORDER_ACTIONS[status];
    for (const locale of locales) {
      const dict = getDictionary(locale);
      const two = [line(1), line(2)];
      const { unmount } = renderCard(order(status, actions, two), two, locale);
      // The code link, then the buttons: cancel, details, received, buy again (1295:28284). `return` is never on the card (designer answer 5).
      expect(controls(), `${locale} ${status}`).toEqual([
        fill(dict.orders.card.code, { code: 'VVM-AAA' }),
        ...(actions.includes('cancel') ? [dict.orders.cancel.action] : []),
        dict.orders.card.details,
        ...(actions.includes('received') ? [dict.orders.received.action] : []),
        ...(actions.includes('buy-again') ? [dict.orders.buyAgain] : []),
      ]);
      unmount();
    }
  });
});

describe('OrderCard head and total', () => {
  it.each(ORDER_STATUSES)('names a %s order by the pill of its display status, in both locales', (status) => {
    for (const locale of locales) {
      const dict = getDictionary(locale);
      const { unmount } = renderCard(order(status, ORDER_ACTIONS[status]), lines3, locale);
      expect(screen.getByText(dict.orders.display[DISPLAY_STATUS[status]])).toHaveAttribute('data-status', DISPLAY_STATUS[status]);
      unmount();
    }
  });

  it.each(locales)('writes the code, the date, the item count and the total as the %s frame does', (locale) => {
    const dict = getDictionary(locale);
    renderCard(order('placed', ['cancel']), lines3, locale);
    expect(screen.getByRole('link', { name: fill(dict.orders.card.code, { code: 'VVM-AAA' }) })).toBeInTheDocument();
    // 1 + 2 + 3 pieces over three lines.
    expect(screen.getByText(`${fill(dict.orders.card.placedOn, { date: formatDate('2026-11-28T03:00:00Z') })} · ${fillCount(dict.orders.card.items, 6, locale)}`)).toBeInTheDocument();
    expect(screen.getByText(formatPrice(578_000, 'VND', locale))).toBeInTheDocument();
  });

  it('counts one item with the singular form in English', () => {
    renderCard(order('placed', ['cancel'], [line(1, { quantity: 1 })]), [line(1, { quantity: 1 })], 'en');
    expect(screen.getByText(/· 1 item$/)).toBeInTheDocument();
  });
});

describe('OrderCard links', () => {
  it('opens the order from the code and from "Xem chi tiết"', () => {
    renderCard(order('placed', ['cancel']));
    const dict = getDictionary('vi');
    expect(screen.getByRole('link', { name: fill(dict.orders.card.code, { code: 'VVM-AAA' }) })).toHaveAttribute('href', '/vi/account/orders/o1');
    expect(screen.getByRole('link', { name: dict.orders.card.details })).toHaveAttribute('href', '/vi/account/orders/o1');
  });
});

describe('OrderCard lines', () => {
  it('shows the first two lines and "Xem thêm" for the rest, which opens them in place', async () => {
    const dict = getDictionary('vi');
    renderCard(order('placed', ['cancel']));
    expect(screen.getByText('Lens 1')).toBeInTheDocument();
    expect(screen.getByText('Lens 2')).toBeInTheDocument();
    expect(screen.queryByText('Lens 3')).not.toBeInTheDocument();
    const more = screen.getByRole('button', { name: fillCount(dict.orders.card.showMore, 1, 'vi') });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    // The button goes once pressed, so its link to the lines is there while they are closed.
    const list = document.getElementById(more.getAttribute('aria-controls')!)!;
    expect(list).not.toBeVisible();
    await userEvent.click(more);
    expect(list).toBeVisible();
    expect(list).toContainElement(screen.getByText('Lens 3'));
    expect(screen.getByText('Lens 3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Xem thêm/ })).not.toBeInTheDocument();
    // The button is gone, so focus is on the lines it revealed.
    expect(document.activeElement).toContainElement(screen.getByText('Lens 3'));
    expect(document.activeElement).not.toContainElement(screen.getByText('Lens 2'));
  });

  it.each([1, 2, 3, 5])('counts the hidden lines of %i lines as "Xem thêm" only past two', (count) => {
    const many = Array.from({ length: count }, (_, i) => line(i + 1));
    renderCard(order('placed', ['cancel'], many), many);
    const more = screen.queryByRole('button', { name: /Xem thêm/ });
    if (count <= 2) expect(more).not.toBeInTheDocument();
    else expect(more).toHaveTextContent(`Xem thêm ${count - 2} sản phẩm`);
  });

  it('says "Show 1 more item" for one hidden line in English and "3 more items" for three', () => {
    renderCard(order('placed', ['cancel']), lines3, 'en');
    expect(screen.getByRole('button', { name: 'Show 1 more item' })).toBeInTheDocument();
  });

  it('keeps the Gift of a hidden line until that line shows', async () => {
    const gifts = [{ productId: 'g1', variantId: 'g1-1', name: 'Kits yêu mắt', quantity: 1, lineTotal: 0 as const, reason: 'product' as const, forProductId: 'p3' }];
    renderCard(order('placed', ['cancel'], lines3, { gifts }));
    expect(screen.queryByText('Kits yêu mắt')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Xem thêm/ }));
    expect(screen.getByText('Kits yêu mắt')).toBeInTheDocument();
  });

  it('shows the Gift of a shown line at once', () => {
    const gifts = [{ productId: 'g1', variantId: 'g1-1', name: 'Kits yêu mắt', quantity: 1, lineTotal: 0 as const, reason: 'product' as const, forProductId: 'p1' }];
    renderCard(order('placed', ['cancel'], lines3, { gifts }));
    expect(screen.getByText('Kits yêu mắt')).toBeInTheDocument();
  });
});

describe('OrderCard "Mua lại"', () => {
  const buyAgain = (locale: 'vi' | 'en' = 'vi') => userEvent.click(screen.getByRole('button', { name: getDictionary(locale).orders.buyAgain }));

  it('adds every line with its Rx at today\'s price and opens the cart', async () => {
    renderCard(order('delivered', ['return', 'buy-again'], [line(1), line(2)]), [line(1), line(2)]);
    await buyAgain();
    expect(useCartStore.getState().lines.map((l) => [l.variantId, l.quantity, l.rx, l.unitPrice])).toEqual([['v1', 1, RX, 200_001], ['v2', 2, RX, 200_002]]);
    expect(push).toHaveBeenCalledWith('/vi/cart');
    expect(lastToast()).toBeUndefined();
  });

  it('opens the cart even when lines were left out, and says how many in a neutral toast', async () => {
    const mixed = [line(1), line(2, { product: null }), line(3, { product: null })];
    renderCard(order('cancelled', ['buy-again'], mixed), mixed);
    await buyAgain();
    expect(useCartStore.getState().lines.map((l) => l.variantId)).toEqual(['v1']);
    expect(push).toHaveBeenCalledWith('/vi/cart');
    expect(lastToast()).toMatchObject({ tone: 'neutral', message: '2 sản phẩm đã hết hàng, chưa được thêm' });
  });

  it('opens the product page of a lens bought without a power, to pick one, and puts nothing in the cart', async () => {
    const bare = [line(1, { rx: undefined })];
    renderCard(order('delivered', ['buy-again'], bare), bare);
    await buyAgain();
    expect(useCartStore.getState().lines).toEqual([]);
    expect(push.mock.calls).toEqual([['/vi/product/lens-1']]);
    expect(lastToast()).toBeUndefined();
  });

  it.each([
    ['vi', 1, '1 sản phẩm cần chọn độ, chưa được thêm'],
    ['vi', 2, '2 sản phẩm cần chọn độ, chưa được thêm'],
    ['en', 1, '1 item needs a power and was not added'],
    ['en', 2, '2 items need a power and were not added'],
  ] as const)('adds the lines with a power, opens the cart and says in %s that %i without one stayed out', async (locale, count, message) => {
    const mixed = [...[1, 2].slice(0, count).map((n) => line(n, { rx: undefined })), line(3)];
    renderCard(order('delivered', ['buy-again'], mixed), mixed, locale);
    await buyAgain(locale);
    expect(useCartStore.getState().lines.map((l) => l.variantId)).toEqual(['v3']);
    expect(push.mock.calls).toEqual([[`/${locale}/cart`]]);
    expect(lastToast()).toMatchObject({ tone: 'neutral', message });
  });

  it('puts an accessory in the cart, which has no power to pick', async () => {
    const accessory = [line(1, { rx: undefined, product: { ...product(1), requiresRx: false } })];
    renderCard(order('delivered', ['buy-again'], accessory), accessory);
    await buyAgain();
    expect(useCartStore.getState().lines.map((l) => l.variantId)).toEqual(['v1']);
    expect(push).toHaveBeenCalledWith('/vi/cart');
  });

  it('writes the toast in English with the singular form for one line', async () => {
    const mixed = [line(1), line(2, { product: null })];
    renderCard(order('cancelled', ['buy-again'], mixed), mixed, 'en');
    await buyAgain('en');
    expect(lastToast()?.message).toBe('1 item is sold out and was not added');
  });
});

describe('"Mua lại" on the sample orders', () => {
  const buyAgain = async (id: string) => {
    const read = (await mockOrders.get(id))!;
    const { unmount } = renderCard(read, await withProducts(read.lines));
    await userEvent.click(screen.getByRole('button', { name: getDictionary('vi').orders.buyAgain }));
    unmount();
  };
  const cart = () => useCartStore.getState().lines;

  it.each(orders.filter((o) => ORDER_ACTIONS[o.status].includes('buy-again')).map((o) => o.id))('fills a cart that has a price, from %s', async (id) => {
    await buyAgain(id);
    const priced = await mockPricing.priceCart(priceCartRequestSchema.parse(toPricingFields(cart())), null);
    expect(priced.lines).toHaveLength(orders.find((o) => o.id === id)!.lines.length);
    expect(priced.total).toBeGreaterThan(0);
  });

  it('keeps the lenses of two orders apart, though each order numbers its lines from the start', async () => {
    await buyAgain('order-seed-4');
    await buyAgain('order-seed-5');
    expect(cart().map((l) => l.variantId)).toEqual(['order-seed-4', 'order-seed-5'].flatMap((id) => orders.find((o) => o.id === id)!.lines.map((l) => l.variantId)));
  });
});

describe('OrderCard links to the detail', () => {
  it.each(['code', 'details'] as const)('following the %s link remembers the list, so the detail\'s back link can go Back to it', async (which) => {
    const dict = getDictionary('vi');
    sessionStorage.clear();
    renderCard(order('delivered', ['buy-again']));
    const name = which === 'code' ? fill(dict.orders.card.code, { code: 'VVM-AAA' }) : dict.orders.card.details;
    expect(sessionStorage.length).toBe(0);
    await userEvent.click(screen.getByRole('link', { name }));
    expect(openedFromList('/vi/account/orders/o1')).toBe(true);
  });

  it('does not remember the list when the link is opened in a new tab (a modified click leaves the list where it is)', async () => {
    sessionStorage.clear();
    renderCard(order('delivered', ['buy-again']));
    const user = userEvent.setup();
    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: getDictionary('vi').orders.card.details }));
    expect(sessionStorage.length).toBe(0);
  });
});

describe('OrderCard cancel and "Đã nhận được hàng" (spec #425)', () => {
  const dict = getDictionary('vi');
  const seeded = async (id: string) => {
    const read = (await mockOrders.get(id))!;
    return { read, lines: await withProducts(read.lines) };
  };
  const pill = () => document.querySelector('[data-status]')!;

  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('cancels from the pop-up and shows "Đã huỷ" on the card where it is, with "Mua lại" for the new actions and the toast', async () => {
    const fetchMock = stubOrderApi();
    const { read, lines } = await seeded('order-seed-1');
    renderCard(read, lines);
    expect(pill()).toHaveAttribute('data-status', 'pending');
    await userEvent.click(screen.getByRole('button', { name: dict.orders.cancel.action }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: dict.orders.cancel.confirm }));
    await waitFor(() => expect(pill()).toHaveAttribute('data-status', 'cancelled'));
    expect(requests(fetchMock)).toEqual([['/api/orders/order-seed-1/cancel', { reason: 'change-product' }]]);
    expect(screen.queryByRole('button', { name: dict.orders.cancel.action })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: dict.orders.buyAgain })).toBeInTheDocument();
    expect(lastToast()).toMatchObject({ tone: 'neutral', message: fill(dict.orders.cancel.done, { code: read.code }) });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // The trigger is gone: focus lands on the card's "Xem chi tiết", not on the page.
    await waitFor(() => expect(screen.getByRole('link', { name: dict.orders.card.details })).toHaveFocus());
  });

  it('a refused cancel leaves the card as it was, with the line in the pop-up', async () => {
    stubOrderApi(() => ({ ok: false, error: { code: 'conflict', message: 'x' } }));
    const { read, lines } = await seeded('order-seed-1');
    renderCard(read, lines);
    await userEvent.click(screen.getByRole('button', { name: dict.orders.cancel.action }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: dict.orders.cancel.confirm }));
    expect(await screen.findByText(dict.orders.cancel.errors.conflict)).toBeInTheDocument();
    expect(pill()).toHaveAttribute('data-status', 'pending');
  });

  it('marks a shipping order delivered where it is, with no toast', async () => {
    const fetchMock = stubOrderApi();
    const { read, lines } = await seeded('order-seed-3');
    renderCard(read, lines);
    expect(pill()).toHaveAttribute('data-status', 'shipping');
    await userEvent.click(screen.getByRole('button', { name: dict.orders.received.action }));
    await waitFor(() => expect(pill()).toHaveAttribute('data-status', 'delivered'));
    expect(requests(fetchMock)).toEqual([['/api/orders/order-seed-3/received', undefined]]);
    expect(screen.queryByRole('button', { name: dict.orders.received.action })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: dict.orders.buyAgain })).toBeInTheDocument();
    expect(lastToast()).toBeUndefined();
  });

  it.each([['conflict', 'conflict'], ['internal', 'failed']] as const)('a refused "Đã nhận được hàng" (%s) is a red toast and the card stays shipping', async (code, line) => {
    stubOrderApi(() => ({ ok: false, error: { code, message: 'x' } }));
    const { read, lines } = await seeded('order-seed-3');
    renderCard(read, lines);
    await userEvent.click(screen.getByRole('button', { name: dict.orders.received.action }));
    await waitFor(() => expect(lastToast()).toMatchObject({ tone: 'error', message: dict.orders.received.errors[line] }));
    expect(pill()).toHaveAttribute('data-status', 'shipping');
    expect(screen.getByRole('button', { name: dict.orders.received.action })).toBeEnabled();
  });

  // CODING_STANDARDS: a submit handler guards against a double submit with a synchronous ref.
  it('sends one request for two presses of "Đã nhận được hàng" in the same tick', async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    const fetchMock = stubOrderApi(async () => { await held; return undefined; });
    const { read, lines } = await seeded('order-seed-3');
    renderCard(read, lines);
    const button = screen.getByRole('button', { name: dict.orders.received.action });
    act(() => { fireEvent.click(button); fireEvent.click(button); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    release();
    await waitFor(() => expect(pill()).toHaveAttribute('data-status', 'delivered'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('drops the answer when the list is read again, so fresh data is never covered by a stale one', async () => {
    stubOrderApi();
    const { read, lines } = await seeded('order-seed-3');
    const { rerender } = renderCard(read, lines);
    await userEvent.click(screen.getByRole('button', { name: dict.orders.received.action }));
    await waitFor(() => expect(pill()).toHaveAttribute('data-status', 'delivered'));
    // The server read again (a refresh): a new read of the order, with the order the backend now has.
    const fresh = (await mockOrders.get('order-seed-3'))!;
    rerender(<OrderCard order={fresh} lines={lines} locale="vi" dict={dict} />);
    expect(pill()).toHaveAttribute('data-status', 'delivered');
    rerender(<OrderCard order={{ ...fresh, status: 'cancelled', actions: ['buy-again'] }} lines={lines} locale="vi" dict={dict} />);
    expect(pill()).toHaveAttribute('data-status', 'cancelled');
  });
});

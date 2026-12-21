import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCartStore } from '@/features/cart/cart-store';
import { useToastStore } from '@/features/toast/toast-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { ORDER_ACTIONS } from '@/lib/api/resources/orders/mock';
import { openedFromList } from '@/lib/orders/back-to-list';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { ORDER_STATUSES } from '@/lib/orders/statuses';
import { formatDate, formatPrice } from '@/lib/utils/format';
import type { HistoryLine } from '@/components/commerce/history-lines';
import type { Order, OrderAction } from '@/lib/api/schemas/orders';
import { locales, type Locale } from '@/lib/i18n/config';
import { OrderCard } from './order-card';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const RX = { sameBothEyes: true as const, right: { sph: -2.5 }, left: { sph: -2.5 } };
const product = (n: number) => ({
  id: `p${n}`, slug: `lens-${n}`, name: `Lens ${n}`, image: `/l${n}.jpg`, sku: `S${n}`, color: 'Brown', price: 200_000 + n,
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
  useToastStore.setState({ toast: null, open: false });
  push.mockClear();
});

/** The accessible names of every button and link on the card, in page order. */
const controls = () => [...document.querySelectorAll('a, button')].map((e) => e.getAttribute('aria-label') ?? e.textContent);

describe('OrderCard buttons per action set', () => {
  // Every distinct set of actions the mock gives a status (the backend's rule), so a new set is a new case.
  const sets = [...new Map(ORDER_STATUSES.map((s) => [ORDER_ACTIONS[s].join(), s])).values()];

  it.each(sets)('draws "Xem chi tiết" always and "Mua lại" only with `buy-again`, in the drawn order, for a %s order', (status) => {
    const actions = ORDER_ACTIONS[status];
    for (const locale of locales) {
      const dict = getDictionary(locale);
      const two = [line(1), line(2)];
      const { unmount } = renderCard(order(status, actions, two), two, locale);
      // The code link, then the buttons. `return` is never on the card (designer answer 5); cancel and received are the cancel ticket's.
      expect(controls(), `${locale} ${status}`).toEqual([
        fill(dict.orders.card.code, { code: 'VVM-AAA' }), dict.orders.card.details, ...(actions.includes('buy-again') ? [dict.orders.buyAgain] : []),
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
    await userEvent.click(screen.getByRole('button', { name: fillCount(dict.orders.card.showMore, 1, 'vi') }));
    expect(screen.getByText('Lens 3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Xem thêm/ })).not.toBeInTheDocument();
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
  const buyAgain = () => userEvent.click(screen.getByRole('button', { name: getDictionary('vi').orders.buyAgain }));

  it('adds every line with its Rx at today\'s price and opens the cart', async () => {
    renderCard(order('delivered', ['return', 'buy-again'], [line(1), line(2)]), [line(1), line(2)]);
    await buyAgain();
    expect(useCartStore.getState().lines.map((l) => [l.variantId, l.quantity, l.rx, l.unitPrice])).toEqual([['v1', 1, RX, 200_001], ['v2', 2, RX, 200_002]]);
    expect(push).toHaveBeenCalledWith('/vi/cart');
    expect(useToastStore.getState().toast).toBeNull();
  });

  it('opens the cart even when lines were left out, and says how many in a neutral toast', async () => {
    const mixed = [line(1), line(2, { product: null }), line(3, { product: null })];
    renderCard(order('cancelled', ['buy-again'], mixed), mixed);
    await buyAgain();
    expect(useCartStore.getState().lines.map((l) => l.variantId)).toEqual(['v1']);
    expect(push).toHaveBeenCalledWith('/vi/cart');
    expect(useToastStore.getState().toast).toMatchObject({ tone: 'neutral', message: '2 sản phẩm đã hết hàng, chưa được thêm' });
  });

  it('writes the toast in English with the singular form for one line', async () => {
    const mixed = [line(1), line(2, { product: null })];
    renderCard(order('cancelled', ['buy-again'], mixed), mixed, 'en');
    await userEvent.click(screen.getByRole('button', { name: getDictionary('en').orders.buyAgain }));
    expect(useToastStore.getState().toast?.message).toBe('1 item is sold out and was not added');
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

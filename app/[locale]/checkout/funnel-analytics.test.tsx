import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductGrid } from '@/components/commerce/product-grid';
import { AddToCart } from '@/components/commerce/add-to-cart';
import { cartVoucher, shippingOptionLabels, vouchers } from '@/content/mock';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import type { AnalyticsEvent } from '@/lib/analytics/events';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { mockPricing } from '@/lib/api/resources/pricing/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { atWidth } from '@/tests/at-width';
import { fillCheckoutForm, stubFetch } from '@/tests/support/checkout-helpers';
import { CartView } from '../cart/cart-view';
import { CheckoutView } from './(flow)/checkout-view';
import { SuccessView } from './success/success-view';

const track = vi.hoisted(() => vi.fn<(event: AnalyticsEvent) => void>());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));
const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ usePathname: () => '/en', useRouter: () => ({ replace, refresh: vi.fn() }) }));

const dict = getDictionary('en');
const shop = { locale: 'en', dict } as const;
const answer = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });

/** What the server charged for the last order. */
let charged: number;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  track.mockClear();
  replace.mockClear();
  useCartStore.setState({ lines: [], unticked: [], voucherCode: undefined, hydrated: true, buyNowLine: null });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  atWidth(true);
  stubFetch(async (path, init) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (path === '/api/cart/price') return answer(await mockPricing.priceCart(body));
    if (path === '/api/orders') {
      const order = await mockOrders.place(body, null);
      charged = order.totals.total;
      return answer(order);
    }
    if (path.startsWith('/api/products?')) return answer(await mockCatalog.getListing({ ids: new URL(path, 'http://x').searchParams.get('ids')! }));
    return answer({});
  });
});
const all = [...vouchers, cartVoucher];
const statuses = all.map((v) => v.status);
afterEach(() => {
  vi.unstubAllGlobals();
  all.forEach((v, i) => { v.status = statuses[i]; });
});

/** The one event of this name. */
function sent<N extends AnalyticsEvent['name']>(name: N) {
  const events = track.mock.calls.map(([event]) => event).filter((event): event is Extract<AnalyticsEvent, { name: N }> => event.name === name);
  expect(events, name).toHaveLength(1);
  return events[0].params as Extract<AnalyticsEvent, { name: N }>['params'];
}

// A pair of Hazel at 100.000 a lens, and one Sandkiss lens at 95.000. The powers and the code must reach no event.
it.each([
  { voucher: 'no Voucher', code: undefined, pairs: 1, goods: 295_000, paid: 295_000, shipping: 50_000 },
  { voucher: 'a Voucher on the goods', code: 'SAVE15', pairs: 1, goods: 295_000, paid: 220_000, shipping: 50_000 },
  { voucher: 'a Voucher on the goods, two pairs', code: 'SAVE15', pairs: 2, goods: 495_000, paid: 420_000, shipping: 0 },
  { voucher: 'a Voucher on the shipping', code: 'FREESHIP', pairs: 1, goods: 295_000, paid: 295_000, shipping: 0 },
  { voucher: 'no Voucher, and a Spend Tier', code: undefined, pairs: 4, goods: 895_000, paid: 845_000, shipping: 0 },
])('a pair and a single lens are named and priced the same from the list to the purchase, with $voucher', async ({ code, pairs, goods, paid, shipping }) => {
  // The mock applies the best Voucher by itself: for none, all have run out.
  if (!code) for (const v of all) v.status = 'expired';
  const { products } = (await mockCatalog.getListing({ ids: 'p-hazel-monthly,p-sandkiss' }))!;
  const [hazel, sandkiss] = ['p-hazel-monthly', 'p-sandkiss'].map((id) => products.find((p) => p.id === id)!);
  const bought = [
    { item_id: 'p-hazel-monthly', item_variant: 'HZM-BR-30', price: 200_000, quantity: pairs },
    { item_id: 'p-sandkiss', item_variant: 'SDK-BR', price: 95_000, quantity: 1 },
  ];

  render(<ProductGrid products={[hazel, sandkiss]} listId="all-lenses" {...shop} />);
  expect.soft(sent('view_item_list').items).toMatchObject([{ item_id: 'p-hazel-monthly', price: 100_000 }, { item_id: 'p-sandkiss', price: 95_000 }]);
  expect.soft(sent('view_item_list').items.filter((i) => 'item_variant' in i)).toEqual([]);
  cleanup();

  for (const [i, product] of [hazel, sandkiss].entries()) {
    track.mockClear();
    render(<AddToCart product={product} placement="page" {...shop} />);
    // Nobody picks a variant on the product page: it names the lens alone, at the price it shows.
    expect.soft(sent('view_item').items).toEqual([expect.objectContaining({ item_id: product.id, price: product.variants[0].price })]);
    expect.soft(sent('view_item').items[0]).not.toHaveProperty('item_variant');
    if (product === sandkiss) await userEvent.click(screen.getByRole('button', { name: dict.pdp.unitOptions.single }));
    else for (let n = 1; n < pairs; n++) await userEvent.click(screen.getByRole('button', { name: dict.common.increaseQty }));
    for (const name of product === sandkiss ? [dict.rx.power] : [dict.rx.leftGrid, dict.rx.rightGrid]) {
      await userEvent.click(within(screen.getByRole('group', { name })).getByRole('button', { name: '0' }));
    }
    await userEvent.click(screen.getByRole('button', { name: dict.common.addToCart }));
    expect.soft(sent('add_to_cart')).toMatchObject({ value: bought[i].price * bought[i].quantity, items: [bought[i]] });
    cleanup();
  }

  track.mockClear();
  useCartStore.setState({ voucherCode: code });
  await act(async () => { render(<CartView {...shop} />); });
  await waitFor(() => sent('view_cart'));
  expect.soft(sent('view_cart')).toMatchObject({ value: goods, items: bought });
  cleanup();

  await act(async () => { render(<CheckoutView shippingOptions={shippingOptionLabels.en} {...shop} />); });
  await waitFor(() => sent('begin_checkout'));
  expect.soft(sent('begin_checkout')).toMatchObject({ value: goods, items: bought });
  await fillCheckoutForm();
  const pay = within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: dict.checkout.pay });
  await waitFor(() => expect(pay).toBeEnabled());
  await userEvent.click(pay);
  await waitFor(() => expect(replace).toHaveBeenCalled());
  // The amounts stay those checkout began with, though a shipping fee has joined the total since.
  const begun = sent('begin_checkout');
  expect.soft(sent('add_shipping_info')).toEqual({ ...begun, shipping_tier: 'express' });
  expect.soft(sent('add_payment_info')).toEqual({ ...begun, payment_type: 'cod' });
  const orderCode = new URL(replace.mock.lastCall![0], 'http://x').searchParams.get('code')!;
  cleanup();

  await act(async () => { render(<SuccessView order={null} savedCode={orderCode} {...shop} />); });
  expect.soft(sent('purchase')).toMatchObject({ value: paid, shipping, items: bought });
  expect.soft(paid + shipping).toBe(charged);
  expect(useCartStore.getState().lines).toEqual([]);
  // No event says which Voucher it was, nor the Order Code, a power or anything typed into the form.
  const told = JSON.stringify(track.mock.calls);
  for (const secret of [orderCode, 'coupon', 'SAVE15', 'FREESHIP', '"sph"', 'Alice Nguyen', '0912345678', '1 Le Loi', 'Bến Nghé']) expect(told).not.toContain(secret);
});

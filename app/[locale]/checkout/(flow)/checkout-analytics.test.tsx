import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { shippingOptionLabels } from '@/content/mock';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/features/cart/cart.types';
import { useSessionStore } from '@/features/session/session-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { atWidth } from '@/tests/at-width';
import { fillCheckoutForm, pickPlace, pickShipping, stubFetch } from '@/tests/support/checkout-helpers';
import { CheckoutView } from './checkout-view';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));
const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => ({ replace, refresh: vi.fn() }) }));

const dict = getDictionary('en');
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const line = (key: string, overrides: Partial<CartLine> = {}): CartLine => ({
  lineKey: key, productId: 'p0', variantId: `v-${key}`, name: `Lens ${key}`, sku: `SKU-${key}`, unitPrice: 100_000, currency: 'VND', quantity: 1, ...overrides,
});
/** Every price is 111.000 USD, the lines' own 100.000 VND: only the server's prices, subtotal and currency can be what is sent. */
const at = (key: string, quantity = 1) => ({ lineKey: key, variantId: `v-${key}`, quantity, unitPrice: 111_000, lineTotal: 111_000 * quantity, currency: 'USD' });
const PRICED = { lines: [at('a', 2), at('b')], unavailableLines: [], subtotal: 333_000, discount: 13_000, appliedVouchers: [], shipping: 15_000, total: 335_000, currency: 'USD' };
const ORDER = { id: 'order-internal-1', code: 'VVM-SECRET1', status: 'placed', payment: { method: 'cod', status: 'pending' }, totals: { total: 335_000, shipping: 15_000, appliedVouchers: [], currency: 'VND' }, lines: [at('a', 2), at('b')] };
const FAILED = { ok: false, error: { code: 'internal', message: 'x' } };
const item = (key: string, quantity = 1) => ({ item_id: 'p0', item_variant: `SKU-${key}`, item_name: `Lens ${key}`, item_brand: 'Vivimoon', item_category: '', price: 111_000, quantity });

/** Answers each price request with what `price` gives, and every order with `ORDER`. */
function api(price: () => Response | Promise<Response> = () => json({ ok: true, data: PRICED })) {
  const f = vi.fn((path: string) => Promise.resolve(path === '/api/cart/price' ? price() : json({ ok: true, data: path === '/api/orders' ? ORDER : {} })));
  stubFetch(f);
  return { prices: () => f.mock.calls.filter(([path]) => path === '/api/cart/price').length };
}
const open = () => act(async () => { render(<StrictMode><CheckoutView locale="en" dict={dict} shippingOptions={shippingOptionLabels.en} /></StrictMode>); });
const names = () => track.mock.calls.map(([event]) => event.name);
const pay = () => within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: dict.checkout.pay });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  track.mockReset();
  replace.mockClear();
  useCartStore.setState({ lines: [line('a', { quantity: 2 }), line('b'), line('later')], unticked: ['later'], hydrated: true, buyNowLine: null });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  atWidth(true);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('begin_checkout', () => {
  it('carries the ticked Cart Lines with the server\'s subtotal and currency', async () => {
    api();
    await open();
    await waitFor(() => expect(track).toHaveBeenCalledExactlyOnceWith({
      name: 'begin_checkout', params: { currency: 'USD', value: 333_000, items: [item('a', 2), item('b')] },
    }));
  });

  it('leaves out a line the server cannot price, so the items still add up to the subtotal', async () => {
    api(() => json({ ok: true, data: { ...PRICED, lines: [at('a', 2)], unavailableLines: [{ lineKey: 'b', variantId: 'v-b' }], subtotal: 222_000 } }));
    await open();
    await waitFor(() => expect(track).toHaveBeenCalledExactlyOnceWith({
      name: 'begin_checkout', params: { currency: 'USD', value: 222_000, items: [item('a', 2)] },
    }));
  });

  it('carries the Buy Now line alone, without its lens power', async () => {
    api(() => json({ ok: true, data: { ...PRICED, lines: [at('now')], subtotal: 111_000 } }));
    useCartStore.setState({ buyNowLine: line('now', { purchaseUnit: 'pair', rx: { sameBothEyes: false, left: { sph: -3.25 }, right: { sph: -4.5 } } }) });
    await open();
    await waitFor(() => expect(track).toHaveBeenCalledExactlyOnceWith({
      name: 'begin_checkout', params: { currency: 'USD', value: 111_000, items: [item('now')] },
    }));
  });

  it('is sent once per opening: a re-price sends nothing more, another opening does', async () => {
    const { prices } = api();
    await open();
    await waitFor(() => expect(track).toHaveBeenCalledOnce());
    const before = prices();
    await pickPlace('Hồ Chí Minh', 'Bến Nghé');
    await pickShipping(shippingOptionLabels.en[0].label);
    await waitFor(() => expect(prices()).toBeGreaterThan(before));
    await waitFor(() => expect(pay()).toBeEnabled()); // the re-price has answered
    expect(names()).toEqual(['begin_checkout', 'add_shipping_info']);

    cleanup();
    await open();
    await waitFor(() => expect(names()).toEqual(['begin_checkout', 'add_shipping_info', 'begin_checkout']));
  });

  it('waits for the price, through a failed one', async () => {
    let answer!: (r: Response) => void;
    let price: () => Response | Promise<Response> = () => json(FAILED, 500);
    api(() => price());
    await open();
    const retry = await screen.findByRole('button', { name: dict.cart.retry });
    expect(track).not.toHaveBeenCalled();
    price = () => new Promise((resolve) => { answer = resolve; });
    await userEvent.click(retry);
    expect(track).not.toHaveBeenCalled();
    await act(async () => { answer(json({ ok: true, data: PRICED })); });
    await waitFor(() => expect(track).toHaveBeenCalledOnce());
  });

  it('is not sent with nothing priced: an answer that priced no line, or an empty cart', async () => {
    api(() => json({ ok: true, data: { ...PRICED, subtotal: 0, total: 0, currency: undefined } }));
    await open();
    await waitFor(() => expect(pay()).toBeEnabled()); // the answer is in: Pay waits for it
    expect(track).not.toHaveBeenCalled();

    cleanup();
    useCartStore.setState({ lines: [] });
    const { prices } = api();
    await open();
    expect(prices()).toBe(0); // nothing to price is not asked for
    expect(track).not.toHaveBeenCalled();
  });

  it('that throws leaves checkout as it was: the order is placed, its id and amounts saved for the success page', async () => {
    track.mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    api();
    await open();
    await waitFor(() => expect(track).toHaveBeenCalled());
    await fillCheckoutForm();
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/checkout/success?code=VVM-SECRET1'));
    expect(JSON.parse(sessionStorage.getItem('vivimoon-last-order')!)).toMatchObject([{ orderId: 'VVM-SECRET1', order: { id: 'order-internal-1', totals: ORDER.totals, lines: ORDER.lines } }]);
    expect(useCartStore.getState().lines).toHaveLength(3);
    expect(names()).toEqual(['begin_checkout', 'add_shipping_info', 'add_payment_info']);
  });
});

describe('add_shipping_info and add_payment_info', () => {
  const [first, second] = shippingOptionLabels.en;
  const same = { currency: 'USD', value: 333_000, items: [item('a', 2), item('b')] };
  const choose = (name: string | RegExp) => userEvent.click(screen.getByRole('radio', { name }));

  it('are sent at the first pick of each, not when the shopper changes their mind', async () => {
    api();
    await open();
    await waitFor(() => expect(names()).toEqual(['begin_checkout']));
    await choose(/Cash on delivery/);
    expect(track).toHaveBeenLastCalledWith({ name: 'add_payment_info', params: { ...same, payment_type: 'cod' } });
    await choose(first.label);
    expect(track).toHaveBeenLastCalledWith({ name: 'add_shipping_info', params: { ...same, shipping_tier: first.id } });
    await choose(second.label);
    await choose(dict.checkout.payment.methods.qr.name);
    await choose(first.label);
    expect(track).toHaveBeenCalledTimes(3);
  });

  it('picked before the first price wait for begin_checkout', async () => {
    // One gate for every request: Strict Mode drops the first one and sends the live one 300 ms later, before or after the gate opens.
    let answer!: () => void;
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    api(() => gate.then(() => json({ ok: true, data: PRICED })));
    await open();
    await choose(first.label);
    await choose(/Cash on delivery/);
    expect(track).not.toHaveBeenCalled();
    await act(async () => { answer(); });
    await waitFor(() => expect(names()).toEqual(['begin_checkout', 'add_shipping_info', 'add_payment_info']));
  });
});

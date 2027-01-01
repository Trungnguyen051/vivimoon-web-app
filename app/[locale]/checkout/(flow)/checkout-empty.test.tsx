import { shippingOptionLabels } from '@/content/mock';
import { fillCheckoutForm, stubFetch } from '@/tests/support/checkout-helpers';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CartLine } from '@/features/cart/cart.types';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { atWidth } from '@/tests/at-width';
import { CheckoutView } from './checkout-view';

const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => router }));

const dict = getDictionary('en');
const LINE: CartLine = { lineKey: 'a', productId: 'a', variantId: 'a', sku: 'a', name: 'Lens A', unitPrice: 100_000, currency: 'VND', quantity: 1 };
const totals = { subtotal: 100_000, discount: 0, shipping: 0, total: 100_000, currency: 'VND', appliedVouchers: [] };
const ORDER = { id: 'o', code: 'VVM-A', status: 'placed', totals, lines: [], payment: { method: 'cod', status: 'pending' } };
const ok = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });
const open = () => act(async () => { render(<CheckoutView locale="en" dict={dict} shippingOptions={shippingOptionLabels.en} />); });
const pay = () => within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: dict.checkout.pay });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  router.replace.mockClear();
  router.push.mockClear();
  atWidth(true);
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useCartStore.setState({ lines: [], unticked: [], hydrated: true, buyNowLine: null });
  stubFetch(async (path) => ok(path === '/api/orders' ? ORDER : path === '/api/cart/price' ? { ...totals, lines: [], unavailableLines: [] } : {}));
});
afterEach(() => vi.unstubAllGlobals());

describe('checkout with nothing to buy (B9)', () => {
  it.each([
    ['an empty cart', () => {}],
    ['a cart with nothing ticked', () => useCartStore.setState({ lines: [LINE], unticked: ['a'] })],
  ])('sends the shopper to the cart, and never offers Pay: %s', async (_, fill) => {
    fill();
    await open();
    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/en/cart');
    expect(document.querySelector('[data-action-bar]')).toBeNull();
  });

  it('waits for the cart to be read first', async () => {
    useCartStore.setState({ hydrated: false });
    await open();
    expect(router.replace).not.toHaveBeenCalled();
    act(() => useCartStore.setState({ lines: [LINE], hydrated: true }));
    expect(await screen.findByText('Lens A')).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('leaves the shopper on their way to the order just placed, whose lines leave the cart', async () => {
    useCartStore.setState({ lines: [LINE] });
    await open();
    await fillCheckoutForm();
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith('/en/checkout/success?code=VVM-A'));
    act(() => useCartStore.getState().removeLines([LINE]));
    expect(router.replace).toHaveBeenCalledOnce();
    expect(document.querySelector('[data-action-bar]')).not.toBeNull();
  });

  it('waits for an order being placed while another tab empties the cart', async () => {
    let answer!: (r: Response) => void;
    stubFetch((path) => (path === '/api/orders' ? new Promise<Response>((resolve) => { answer = resolve; }) : Promise.resolve(ok({ ...totals, lines: [], unavailableLines: [] }))));
    useCartStore.setState({ lines: [LINE] });
    await open();
    await fillCheckoutForm();
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(answer).toBeDefined());
    act(() => useCartStore.setState({ lines: [] }));
    expect(router.replace).not.toHaveBeenCalled();
    await act(async () => answer(ok(ORDER)));
    await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith('/en/checkout/success?code=VVM-A'));
  });
});

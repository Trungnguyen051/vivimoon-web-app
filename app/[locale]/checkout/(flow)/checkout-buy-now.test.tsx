import { shippingOptionLabels } from '@/content/mock';
import { stubFetch, fillCheckoutForm } from '@/tests/support/checkout-helpers';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { Suspense } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckoutView } from './checkout-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/features/cart/cart.types';

vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

// `use(params)` suspends on first render even for an already-resolved
// promise — same pattern as app/[locale]/cart/page.test.tsx.
async function renderCheckoutPage() {
  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(
      <Suspense fallback={null}>
        <CheckoutView locale="en" dict={getDictionary("en")} shippingOptions={shippingOptionLabels.en} />
      </Suspense>,
    );
    await Promise.resolve();
  });
  return utils;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function makeLine(overrides: Partial<CartLine> = {}): CartLine {
  return {
    lineKey: 'existing', productId: 'p0', variantId: 'p-aqua-daily-30', name: 'Existing',
    sku: 'SKU0', unitPrice: 125_000, currency: 'VND', quantity: 1,
    ...overrides,
  };
}

const ORDER_RESPONSE = {
  id: 'order-1', code: 'VVM-TEST1', status: 'placed', userId: undefined, payment: { method: 'qr', status: 'pending' },
  // Every request gets this one response, the price preview's too.
  appliedVouchers: [], lines: [], unavailableLines: [], subtotal: 110_000, discount: 0, shipping: 0, total: 110_000, currency: 'VND',
  totals: { subtotal: 110_000, discount: 0, shipping: 0, total: 110_000, currency: 'VND' },
};

const fillRequiredFields = () => fillCheckoutForm();

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useCartStore.setState({ lines: [], hydrated: true, buyNowLine: null });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CheckoutPage — Buy Now (Task 12)', () => {
  it('submits only the buyNowLine, leaving a non-empty real cart untouched', async () => {
    useCartStore.getState().add(makeLine());
    useCartStore.getState().setBuyNowLine(makeLine({ lineKey: 'buy-now-line', variantId: 'p-hazel-monthly-brown-30', sku: 'SKU-BN' }));

    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(json({ ok: true, data: ORDER_RESPONSE }))); // a fresh Response each call: a body reads once
    stubFetch(fetchMock);

    await renderCheckoutPage();

    // The real cart is never read into a buy-now checkout.
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(useCartStore.getState().lines[0].lineKey).toBe('existing');

    await fillRequiredFields();
    await waitFor(() => expect(screen.getByRole('button', { name: /^Pay$/ })).toBeEnabled()); // the price is current (#299)
    await userEvent.click(screen.getByRole('button', { name: /^Pay$/ }));

    await waitFor(() => expect(fetchMock.mock.calls.some((c) => c[0] === '/api/orders')).toBe(true));
    // The price preview also fires (M5.4, issue #21) once the address is
    // complete — find the actual order-placement call among the calls.
    const [, init] = fetchMock.mock.calls.find((c) => c[0] === '/api/orders')!;
    const body = JSON.parse(init.body as string);
    expect(body.lines).toHaveLength(1);
    expect(body.lines[0].lineKey).toBe('buy-now-line');

    // Placed: the line is done with, and no later checkout finds it.
    await waitFor(() => expect(useCartStore.getState().buyNowLine).toBeNull());
    expect(sessionStorage.getItem('vivimoon-buy-now')).toBeNull();
    // The real cart still has its one pre-existing line — untouched by submit.
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(useCartStore.getState().lines[0].lineKey).toBe('existing');
  });

  it('a reload keeps the buy-now lens, and does not swap it for the cart (B1)', async () => {
    useCartStore.getState().add(makeLine());
    useCartStore.getState().setBuyNowLine(makeLine({ lineKey: 'buy-now-line', name: 'Savage Gray' }));
    const first = await renderCheckoutPage();
    expect(await screen.findByText('Savage Gray')).toBeInTheDocument();
    first.unmount();

    // A reload: the store starts empty, and the hydrator reads storage after the first drawing.
    const cart = localStorage.getItem('vivimoon-cart')!;
    const buyNow = sessionStorage.getItem('vivimoon-buy-now');
    useCartStore.setState({ lines: [], hydrated: false, buyNowLine: null });
    localStorage.setItem('vivimoon-cart', cart);
    expect(buyNow).not.toBeNull();
    await renderCheckoutPage();
    await act(() => useCartStore.persist.rehydrate());
    expect(await screen.findByText('Savage Gray')).toBeInTheDocument();
    expect(screen.queryByText('Existing')).toBeNull();
  });

  it('abandoning a buy-now checkout (no submit) leaves the real cart intact', async () => {
    useCartStore.getState().add(makeLine());
    useCartStore.getState().setBuyNowLine(makeLine({ lineKey: 'buy-now-line' }));

    const { unmount } = await renderCheckoutPage();
    unmount();

    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(useCartStore.getState().lines[0].lineKey).toBe('existing');
  });

  it('falls back to the real cart lines when no buyNowLine is set', async () => {
    useCartStore.getState().add(makeLine());

    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(json({ ok: true, data: ORDER_RESPONSE }))); // a fresh Response each call: a body reads once
    stubFetch(fetchMock);

    await renderCheckoutPage();
    await fillRequiredFields();
    await waitFor(() => expect(screen.getByRole('button', { name: /^Pay$/ })).toBeEnabled()); // the price is current (#299)
    await userEvent.click(screen.getByRole('button', { name: /^Pay$/ }));

    await waitFor(() => expect(fetchMock.mock.calls.some((c) => c[0] === '/api/orders')).toBe(true));
    const [, init] = fetchMock.mock.calls.find((c) => c[0] === '/api/orders')!;
    const body = JSON.parse(init.body as string);
    expect(body.lines).toHaveLength(1);
    expect(body.lines[0].lineKey).toBe('existing');
  });
});

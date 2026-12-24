import { shippingOptionLabels } from '@/content/mock';
import { stubFetch, pickPlace, pickShipping, fillCheckoutForm } from '@/tests/support/checkout-helpers';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { Suspense } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckoutView } from './checkout-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import type { CartLine } from '@/features/cart/cart.types';

vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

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

const PRICED_RESPONSE = {
  lines: [{ lineKey: 'existing', variantId: 'p-aqua-daily-30', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' }],
  unavailableLines: [],
  subtotal: 125_000, discount: 25_000, saved: 25_000, appliedVouchers: [{ code: 'SAVE5', title: 'x', description: 'x', type: 'fixed', value: 25_000, expiresAt: '2099-01-01', status: 'active' }],
  shipping: 15_000, shippingMethod: 'standard', shippingEtaDays: 2, total: 115_000, currency: 'VND',
};

/** The phone's "Payment details" card, which holds the totals (the jsdom default is a phone). */
const totals = () => within(screen.getByRole('region', { name: getDictionary('en').cart.paymentDetails }));

function fetchRoutingTo(pricePreview: unknown) {
  return vi.fn().mockImplementation((path: string) => {
    if (path === '/api/cart/price') return Promise.resolve(json({ ok: true, data: pricePreview }));
    return Promise.resolve(json({ ok: true, data: {} }));
  });
}

beforeEach(() => {
  localStorage.clear();
  useCartStore.setState({ lines: [makeLine()], hydrated: true, buyNowLine: null });
  useSessionStore.setState({ user: null, status: 'anonymous' });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CheckoutPage — live price preview (M5.4, issue #21)', () => {
  it('prices only the ticked cart lines, with the Voucher picked in the cart (#202)', async () => {
    const fetchMock = fetchRoutingTo(PRICED_RESPONSE);
    stubFetch(fetchMock);
    useCartStore.setState({
      lines: [makeLine(), makeLine({ lineKey: 'later', variantId: 'p-hazel-monthly-brown-30' })],
      unticked: ['later'],
      voucherCode: 'NEW30',
    });
    await renderCheckoutPage();
    await pickPlace('Hồ Chí Minh');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/cart/price', expect.anything()));
    const call = fetchMock.mock.calls.findLast(([path]) => path === '/api/cart/price')!;
    const body = JSON.parse(call[1].body);
    expect(body.lines.map((l: { lineKey: string }) => l.lineKey)).toEqual(['existing']);
    expect(body.voucherCode).toBe('NEW30');
  });

  const NO_SHIPPING = { ...PRICED_RESPONSE, shipping: 0, shippingMethod: undefined, shippingEtaDays: undefined, discount: 0, saved: 0, appliedVouchers: [], total: 125_000 };
  const priceBodies = (f: ReturnType<typeof vi.fn>) => f.mock.calls.filter(([path]) => path === '/api/cart/price').map((c) => JSON.parse(c[1].body as string));

  it('prices without shipping until a province and an option are both picked, then sends the selection and shows the fee', async () => {
    const fetchMock = vi.fn().mockImplementation((path: string, init?: RequestInit) =>
      Promise.resolve(json({ ok: true, data: path !== '/api/cart/price' ? {} : JSON.parse(init!.body as string).shipping ? PRICED_RESPONSE : NO_SHIPPING })));
    stubFetch(fetchMock);
    await renderCheckoutPage();

    await waitFor(() => expect(totals().getByText('Total').nextElementSibling).toHaveTextContent('125.000₫'));
    expect(priceBodies(fetchMock).every((b) => b.shipping === undefined)).toBe(true);

    await pickPlace('Hồ Chí Minh');
    await new Promise((r) => setTimeout(r, 400)); // past the debounce: a province alone sends nothing new
    expect(priceBodies(fetchMock).every((b) => b.shipping === undefined)).toBe(true);

    await pickShipping('Express (1-2 hours)');
    await waitFor(() => expect(totals().getByText('Shipping').nextElementSibling).toHaveTextContent('15.000₫'));
    expect(priceBodies(fetchMock).at(-1).shipping).toEqual({ province: 'Hồ Chí Minh', optionId: 'express' });
    expect(totals().getByText('Discount').nextElementSibling).toHaveTextContent('-25.000₫');
    expect(totals().getByText('Total').nextElementSibling).toHaveTextContent('115.000₫');
  });

  it('reads "Free" for a fee of 0, as the cart does', async () => {
    stubFetch(fetchRoutingTo({ ...PRICED_RESPONSE, shipping: 0, total: 100_000 }));
    await renderCheckoutPage();
    await waitFor(() => expect(totals().getByText('Shipping').nextElementSibling).toHaveTextContent(getDictionary('en').cart.free));
  });

  it("placing the order still re-prices server-side — the preview is never the value order placement trusts", async () => {
    const fetchMock = vi.fn().mockImplementation((path: string) => {
      if (path === '/api/cart/price') return Promise.resolve(json({ ok: true, data: PRICED_RESPONSE }));
      if (path === '/api/orders') {
        return Promise.resolve(json({
          ok: true,
          data: { id: 'o1', code: 'VVM-X', status: 'placed', payment: { method: 'qr', status: 'pending' }, totals: { subtotal: 125_000, discount: 25_000, shipping: 15_000, total: 115_000, currency: 'VND' } },
        }));
      }
      return Promise.resolve(json({ ok: true, data: {} }));
    });
    stubFetch(fetchMock);
    await renderCheckoutPage();
    await fillCheckoutForm();
    await waitFor(() => expect(totals().getByText('Total').nextElementSibling).not.toHaveTextContent('—'));

    await waitFor(() => expect(screen.getByRole('button', { name: /^Pay$/ })).toBeEnabled()); // the price is current (#299)
    await userEvent.click(screen.getByRole('button', { name: /^Pay$/ }));
    await waitFor(() => expect(fetchMock.mock.calls.some((c) => c[0] === '/api/orders')).toBe(true));

    const [, init] = fetchMock.mock.calls.find((c) => c[0] === '/api/orders')!;
    const body = JSON.parse(init.body as string);
    // No client-computed total ever rides along with the order request.
    expect(body).not.toHaveProperty('total');
    expect(body).not.toHaveProperty('subtotal');
  });

  describe('The bar waits for a current price (#299)', () => {
    const placeOrder = () => screen.getByRole('button', { name: /^Pay$/ });

    it('is disabled while the price is pending, and enabled once the fresh price arrives', async () => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      stubFetch(vi.fn().mockImplementation((path: string) =>
        path === '/api/cart/price'
          ? gate.then(() => json({ ok: true, data: PRICED_RESPONSE }))
          : Promise.resolve(json({ ok: true, data: {} }))));
      await renderCheckoutPage();
      expect(placeOrder()).toBeDisabled();

      await act(async () => { release(); });
      await waitFor(() => expect(placeOrder()).toBeEnabled());
      expect(document.querySelector('[data-action-bar]')).toHaveTextContent('115.000₫');
    });

    it('is disabled after a failed re-price, with the failure shown, until a fresh price arrives', async () => {
      let priceResponse: unknown = { ok: true, data: PRICED_RESPONSE };
      stubFetch(vi.fn().mockImplementation((path: string) =>
        Promise.resolve(json(path === '/api/cart/price' ? priceResponse : { ok: true, data: {} }))));
      await renderCheckoutPage();
      await waitFor(() => expect(placeOrder()).toBeEnabled());

      priceResponse = { ok: false, error: { code: 'internal', message: 'x' } };
      await pickPlace('Hà Nội');
      await pickShipping('Express (1-2 hours)');
      const failed = await screen.findByText(getDictionary('en').cart.priceError);
      expect(placeOrder()).toBeDisabled();

      priceResponse = { ok: true, data: PRICED_RESPONSE };
      await pickShipping('Standard (2-3 days)');
      await waitFor(() => expect(placeOrder()).toBeEnabled());
      expect(failed).not.toBeInTheDocument();
    });

    it('shows a retry beside the failure, sends the price request again, and a success enables it', async () => {
      let priceResponse: unknown = { ok: true, data: PRICED_RESPONSE };
      const fetchMock = vi.fn().mockImplementation((path: string) =>
        Promise.resolve(json(path === '/api/cart/price' ? priceResponse : { ok: true, data: {} })));
      stubFetch(fetchMock);
      const priceCalls = () => fetchMock.mock.calls.filter(([path]) => path === '/api/cart/price').length;
      await renderCheckoutPage();
      await waitFor(() => expect(placeOrder()).toBeEnabled());

      priceResponse = { ok: false, error: { code: 'internal', message: 'x' } };
      await pickPlace('Hà Nội');
      await pickShipping('Express (1-2 hours)');
      expect(await screen.findByText(getDictionary('en').cart.priceError)).toBeInTheDocument();
      expect(placeOrder()).toBeDisabled();

      priceResponse = { ok: true, data: PRICED_RESPONSE };
      const before = priceCalls();
      await userEvent.click(totals().getByRole('button', { name: 'Try again' }));
      await waitFor(() => expect(placeOrder()).toBeEnabled());
      expect(priceCalls()).toBe(before + 1);
      expect(screen.queryAllByRole('button', { name: 'Try again' })).toHaveLength(0);
    });
  });
});

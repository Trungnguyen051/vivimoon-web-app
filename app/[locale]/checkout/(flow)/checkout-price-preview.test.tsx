import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { Suspense } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckoutView } from './checkout-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import type { CartLine } from '@/features/cart/cart.types';

vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

async function renderCheckoutPage() {
  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(
      <Suspense fallback={null}>
        <CheckoutView locale="en" dict={getDictionary('en')} />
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
    vi.stubGlobal('fetch', fetchMock);
    useCartStore.setState({
      lines: [makeLine(), makeLine({ lineKey: 'later', variantId: 'p-hazel-monthly-brown-30' })],
      unticked: ['later'],
      voucherCode: 'NEW30',
    });
    await renderCheckoutPage();
    await userEvent.type(screen.getByLabelText('District'), 'District 1');
    await userEvent.type(screen.getByLabelText('Province / City'), 'Ho Chi Minh City');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/cart/price', expect.anything()));
    const call = fetchMock.mock.calls.findLast(([path]) => path === '/api/cart/price')!;
    const body = JSON.parse(call[1].body);
    expect(body.lines.map((l: { lineKey: string }) => l.lineKey)).toEqual(['existing']);
    expect(body.voucherCode).toBe('NEW30');
  });

  it('shows the total as pending, never a wrong or zero number, until the address is complete', async () => {
    vi.stubGlobal('fetch', fetchRoutingTo(PRICED_RESPONSE));
    await renderCheckoutPage();

    await userEvent.type(screen.getByLabelText('Full name'), 'Alice Nguyen');
    await userEvent.type(screen.getByLabelText('Email (optional)'), 'alice@example.com');
    await userEvent.type(screen.getByLabelText('Phone'), '0912345678');
    await userEvent.type(screen.getByLabelText('Street address'), '1 Le Loi');
    await userEvent.type(screen.getByLabelText('Ward'), 'Ben Nghe');
    // District/Province left blank — not complete enough to quote yet.

    expect(totals().getByText('Total').nextElementSibling).toHaveTextContent('—');
    expect(totals().getByText('Shipping').nextElementSibling).toHaveTextContent('—');
  });

  it('fires a price request once province and district are filled, and shows the quoted shipping fee, discount, and total', async () => {
    vi.stubGlobal('fetch', fetchRoutingTo(PRICED_RESPONSE));
    await renderCheckoutPage();

    await userEvent.type(screen.getByLabelText('District'), 'District 1');
    await userEvent.type(screen.getByLabelText('Province / City'), 'Ho Chi Minh City');

    await waitFor(() => expect(totals().getByText('Total').nextElementSibling).not.toHaveTextContent('—'));
    expect(totals().getByText('Shipping').nextElementSibling).toHaveTextContent('15.000₫');
    expect(totals().getByText('Discount').nextElementSibling).toHaveTextContent('-25.000₫');
    expect(totals().getByText('Total').nextElementSibling).toHaveTextContent('115.000₫');
  });

  it('names the delivery option the order will be charged for, once the address can be quoted', async () => {
    vi.stubGlobal('fetch', fetchRoutingTo(PRICED_RESPONSE));
    await renderCheckoutPage();
    const block = screen.getByRole('region', { name: 'Delivery' });
    expect(block).toHaveTextContent('Enter your address to see the delivery option.');

    await userEvent.type(screen.getByLabelText('District'), 'District 1');
    await userEvent.type(screen.getByLabelText('Province / City'), 'Ho Chi Minh City');

    await waitFor(() => expect(block).toHaveTextContent('Standard delivery · 2 days'));
    expect(block).toHaveTextContent('15.000₫');
  });

  it('adds no delivery-method picker — only the three payment cards are choices', async () => {
    vi.stubGlobal('fetch', fetchRoutingTo(PRICED_RESPONSE));
    await renderCheckoutPage();
    await userEvent.type(screen.getByLabelText('District'), 'District 1');
    await userEvent.type(screen.getByLabelText('Province / City'), 'Ho Chi Minh City');
    await waitFor(() => expect(totals().getByText('Total').nextElementSibling).not.toHaveTextContent('—'));

    expect(screen.queryByRole('radio', { name: /standard|express/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole('radio', { name: /transfer|cash|e-wallet/i })).toHaveLength(3);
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
    vi.stubGlobal('fetch', fetchMock);
    await renderCheckoutPage();

    await userEvent.type(screen.getByLabelText('Full name'), 'Alice Nguyen');
    await userEvent.type(screen.getByLabelText('Email (optional)'), 'alice@example.com');
    await userEvent.type(screen.getByLabelText('Phone'), '0912345678');
    await userEvent.type(screen.getByLabelText('Street address'), '1 Le Loi');
    await userEvent.type(screen.getByLabelText('Ward'), 'Ben Nghe');
    await userEvent.type(screen.getByLabelText('District'), 'District 1');
    await userEvent.type(screen.getByLabelText('Province / City'), 'Ho Chi Minh City');
    await waitFor(() => expect(totals().getByText('Total').nextElementSibling).not.toHaveTextContent('—'));

    await waitFor(() => expect(screen.getByRole('button', { name: /^Pay$/ })).toBeEnabled()); // the price is current (#299)
    await userEvent.click(screen.getByRole('button', { name: /^Pay$/ }));
    await waitFor(() => expect(fetchMock.mock.calls.some((c) => c[0] === '/api/orders')).toBe(true));

    const [, init] = fetchMock.mock.calls.find((c) => c[0] === '/api/orders')!;
    const body = JSON.parse(init.body as string);
    // The order request carries only lines/address/email/paymentMethod —
    // no client-computed total ever rides along with it.
    expect(body).not.toHaveProperty('total');
    expect(body).not.toHaveProperty('subtotal');
  });

  describe('The bar waits for a current price (#299)', () => {
    const placeOrder = () => screen.getByRole('button', { name: /^Pay$/ });

    it('is disabled while the price is pending, and enabled once the fresh price arrives', async () => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      vi.stubGlobal('fetch', vi.fn().mockImplementation((path: string) =>
        path === '/api/cart/price'
          ? gate.then(() => json({ ok: true, data: PRICED_RESPONSE }))
          : Promise.resolve(json({ ok: true, data: {} }))));
      await renderCheckoutPage();
      // Nothing to price yet, so nothing to wait for: a click must still reach the form's validation.
      expect(placeOrder()).toBeEnabled();

      await userEvent.type(screen.getByLabelText('District'), 'District 1');
      await userEvent.type(screen.getByLabelText('Province / City'), 'Ho Chi Minh City');
      expect(placeOrder()).toBeDisabled();

      await act(async () => { release(); });
      await waitFor(() => expect(placeOrder()).toBeEnabled());
      expect(document.querySelector('[data-action-bar]')).toHaveTextContent('115.000₫');
    });

    it('is disabled after a failed re-price, with the failure shown, until a fresh price arrives', async () => {
      let priceResponse: unknown = { ok: true, data: PRICED_RESPONSE };
      vi.stubGlobal('fetch', vi.fn().mockImplementation((path: string) =>
        Promise.resolve(json(path === '/api/cart/price' ? priceResponse : { ok: true, data: {} }))));
      await renderCheckoutPage();
      await userEvent.type(screen.getByLabelText('District'), 'District 1');
      await userEvent.type(screen.getByLabelText('Province / City'), 'Ho Chi Minh City');
      await waitFor(() => expect(document.querySelector('[data-action-bar]')).toHaveTextContent('115.000₫'));
      await waitFor(() => expect(placeOrder()).toBeEnabled());

      priceResponse = { ok: false, error: { code: 'internal', message: 'x' } };
      await userEvent.type(screen.getByLabelText('District'), '0');
      const failed = await screen.findByText(getDictionary('en').checkout.shipping.failed);
      expect(placeOrder()).toBeDisabled();

      priceResponse = { ok: true, data: PRICED_RESPONSE };
      await userEvent.type(screen.getByLabelText('District'), '1');
      await waitFor(() => expect(placeOrder()).toBeEnabled());
      expect(failed).not.toBeInTheDocument();
    });

    it('shows a retry beside the failure, sends the price request again, and a success enables it', async () => {
      let priceResponse: unknown = { ok: true, data: PRICED_RESPONSE };
      const fetchMock = vi.fn().mockImplementation((path: string) =>
        Promise.resolve(json(path === '/api/cart/price' ? priceResponse : { ok: true, data: {} })));
      vi.stubGlobal('fetch', fetchMock);
      const priceCalls = () => fetchMock.mock.calls.filter(([path]) => path === '/api/cart/price').length;
      await renderCheckoutPage();
      await userEvent.type(screen.getByLabelText('District'), 'District 1');
      await userEvent.type(screen.getByLabelText('Province / City'), 'Ho Chi Minh City');
      await waitFor(() => expect(placeOrder()).toBeEnabled());

      priceResponse = { ok: false, error: { code: 'internal', message: 'x' } };
      await userEvent.type(screen.getByLabelText('District'), '0');
      const en = getDictionary('en');
      expect(await screen.findByText(en.checkout.shipping.failed)).toBeInTheDocument();
      expect(en.checkout.shipping.failed).toBe('We could not quote delivery just now. Try again to place your order.');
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

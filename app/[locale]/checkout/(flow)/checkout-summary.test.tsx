import { shippingOptionLabels } from '@/content/mock';
import { stubFetch, pickPlace, fillCheckoutForm } from '@/tests/support/checkout-helpers';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { Suspense } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckoutView } from './checkout-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import type { CartLine } from '@/features/cart/cart.types';
import { atWidth } from '@/tests/at-width';

vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const dict = getDictionary('en');

async function renderCheckoutPage() {
  await act(async () => {
    render(<Suspense fallback={null}><CheckoutView locale="en" dict={dict} shippingOptions={shippingOptionLabels.en} /></Suspense>);
    await Promise.resolve();
  });
}

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

const line = (o: Partial<CartLine> = {}): CartLine => ({
  lineKey: 'a', productId: 'p-a', variantId: 'p-aqua-daily-30', name: 'Sandkiss', sku: 'S1', unitPrice: 125_000, currency: 'VND', quantity: 2,
  purchaseUnit: 'pair', rx: { sameBothEyes: false, left: { sph: 0 }, right: { sph: -0.5 } }, ...o,
});
const accessoryLine = line({ lineKey: 'b', productId: 'acc', variantId: 'acc-1', name: 'Lens case', quantity: 1, purchaseUnit: undefined, rx: undefined, variantLabel: '120ml' });

const PRICED = {
  lines: [
    { lineKey: 'a', variantId: 'p-aqua-daily-30', quantity: 2, unitPrice: 125_000, lineTotal: 190_000, currency: 'VND', discountPercent: 24 },
    { lineKey: 'b', variantId: 'acc-1', quantity: 1, unitPrice: 50_000, lineTotal: 50_000, currency: 'VND' },
  ],
  unavailableLines: [], subtotal: 300_000, discount: 10_000, productDiscount: 20_000, saved: 30_000,
  appliedVouchers: [{ code: 'VIVI10', title: 'x', description: 'x', type: 'percent', value: 10, expiresAt: '2099-01-01', status: 'active' }],
  gifts: [
    { productId: 'kit', variantId: 'kit-1', name: 'Kits yêu mắt', quantity: 1, lineTotal: 0, reason: 'product', forProductId: 'p-a' },
    { productId: 'tray', variantId: 'tray-1', name: 'Loose tray', quantity: 1, lineTotal: 0, reason: 'spendTier' },
  ],
  shipping: 0, total: 270_000, currency: 'VND',
};

const ORDER = { id: 'o1', code: 'VVM-X', status: 'placed', payment: { method: 'cod', status: 'pending' }, totals: { total: 1, currency: 'VND' } };

type Handler = (body: Record<string, unknown>) => unknown;
function stub(price: Handler = () => PRICED) {
  const fetchMock = vi.fn().mockImplementation((path: string, init?: RequestInit) =>
    Promise.resolve(json({ ok: true, data: path === '/api/cart/price' ? price(JSON.parse(init!.body as string)) : path === '/api/orders' ? ORDER : {} })));
  stubFetch(fetchMock);
  return fetchMock;
}
const priceBodies = (f: ReturnType<typeof stub>) => f.mock.calls.filter((c) => c[0] === '/api/cart/price').map((c) => JSON.parse(c[1].body as string));

/** An address complete enough to quote: the price waits for it. */
async function quote() {
  await pickPlace('Hồ Chí Minh');
}

beforeEach(() => {
  localStorage.clear();
  useCartStore.setState({ lines: [line(), accessoryLine], hydrated: true, buyNowLine: null, voucherCode: undefined });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  atWidth(false);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Checkout summary — desktop', () => {
  beforeEach(() => atWidth(true));

  it('lists every line read-only with its Gift, a loose Gift on its own row, then the cart’s rows', async () => {
    stub();
    await renderCheckoutPage();
    await quote();
    const card = await screen.findByRole('region', { name: dict.cart.orderSummary });
    await waitFor(() => expect(within(card).getByText('-24%')).toBeInTheDocument());
    const rows = within(card).getAllByRole('listitem');
    // Two lines, then the loose Gift's row.
    expect(rows).toHaveLength(3);
    expect(within(rows[0]).getByText('Sandkiss')).toBeInTheDocument();
    expect(within(rows[0]).getByText('x2')).toBeInTheDocument();
    expect(within(rows[0]).getByText('190.000₫')).toBeInTheDocument();
    expect(within(rows[0]).getByText('Kits yêu mắt')).toBeInTheDocument();
    // An accessory's option is its summary.
    expect(within(rows[1]).getByText('120ml')).toBeInTheDocument();
    expect(within(rows[2]).getByText('Loose tray')).toBeInTheDocument();
    expect(within(card).getByText('Subtotal (3)')).toBeInTheDocument();
    expect(within(card).getByText('Discount').nextElementSibling).toHaveTextContent('-30.000₫');
    expect(within(card).getByText('Shipping').nextElementSibling).toHaveTextContent('Free');
    expect(within(card).getByText('Total').nextElementSibling).toHaveTextContent('270.000₫');
    expect(screen.queryByRole('region', { name: dict.cart.paymentDetails })).not.toBeInTheDocument();
  });

  it('draws none of the removed blocks', async () => {
    stub();
    await renderCheckoutPage();
    await quote();
    await screen.findByText('Subtotal (3)');
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /edit cart/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/promo code|change code/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /place order/i })).not.toBeInTheDocument();
  });

  it('has no chevron and no sheet on the bar', async () => {
    stub();
    await renderCheckoutPage();
    expect(screen.queryByRole('button', { name: new RegExp(dict.cart.showDetails) })).not.toBeInTheDocument();
  });
});

describe('Checkout summary — phone', () => {
  it('opens the order list on arrival and folds it with "Collapse", then reads "Show details"', async () => {
    stub();
    await renderCheckoutPage();
    await quote();
    const list = screen.getByRole('region', { name: 'Order (3 items)' });
    const toggle = within(list).getByRole('button', { name: dict.checkout.summary.collapse });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(await within(list).findByText('Sandkiss')).toBeVisible();
    const controlled = () => document.getElementById(toggle.getAttribute('aria-controls')!);
    expect(controlled()).toContainElement(within(list).getByText('Sandkiss'));
    await userEvent.click(toggle);
    expect(controlled()).toContainElement(within(list).getByText('Sandkiss'));
    expect(within(list).getByRole('button', { name: dict.checkout.summary.expand })).toHaveAttribute('aria-expanded', 'false');
    expect(within(list).getByText('Sandkiss')).not.toBeVisible();
  });

  it('puts "Payment details" under the form, with the totals and no lines', async () => {
    stub();
    await renderCheckoutPage();
    await quote();
    const card = screen.getByRole('region', { name: dict.cart.paymentDetails });
    await waitFor(() => expect(within(card).getByText('Total').nextElementSibling).toHaveTextContent('270.000₫'));
    expect(within(card).queryByText('Sandkiss')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: dict.cart.orderSummary })).not.toBeInTheDocument();
  });

  it('opens the cart’s "Payment details" sheet from the bar’s chevron, with the split rows', async () => {
    stub();
    await renderCheckoutPage();
    await quote();
    const bar = document.querySelector('[data-action-bar]') as HTMLElement;
    await waitFor(() => expect(within(bar).getByText('270.000₫')).toBeInTheDocument());
    await userEvent.click(within(bar).getByRole('button', { name: new RegExp(dict.cart.showDetails) }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText(dict.cart.productDiscount).nextElementSibling).toHaveTextContent('-20.000₫');
    expect(within(sheet).getByText('Voucher (VIVI10)').nextElementSibling).toHaveTextContent('-10.000₫');
  });
});

describe('Checkout bar', () => {
  it('closes the sheet when its "Pay" is pressed, so the form’s errors show on the page', async () => {
    stub();
    await renderCheckoutPage();
    await userEvent.click(within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: new RegExp(dict.cart.showDetails) }));
    const sheet = await screen.findByRole('dialog');
    await userEvent.click(within(sheet).getByRole('button', { name: dict.checkout.pay }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await screen.findAllByText(dict.checkout.errors.required)).length).toBeGreaterThan(0);
  });

  const bar = () => document.querySelector('[data-action-bar]') as HTMLElement;
  const pay = () => within(bar()).getByRole('button', { name: dict.checkout.pay });

  it('shows the response’s total and "Save …", and submits the form', async () => {
    stub();
    await renderCheckoutPage();
    await quote();
    await waitFor(() => expect(pay()).toBeEnabled());
    expect(within(bar()).getByText('270.000₫')).toBeInTheDocument();
    expect(within(bar()).getByText(/30\.000₫/)).toBeInTheDocument();
    expect(pay()).toHaveAttribute('type', 'submit');
    expect(pay()).toHaveAttribute('form', 'checkout-form');
  });

  it('is not disabled for empty fields: pressing it shows the errors', async () => {
    stub();
    await renderCheckoutPage();
    await userEvent.click(pay());
    expect((await screen.findAllByText(dict.checkout.errors.required)).length).toBeGreaterThan(0);
  });

  it('is disabled while a line is no longer sold, and says such lines are not counted', async () => {
    stub(() => ({ ...PRICED, lines: PRICED.lines.slice(1), unavailableLines: [{ lineKey: 'a', variantId: 'p-aqua-daily-30' }] }));
    await renderCheckoutPage();
    await quote();
    expect(await screen.findByText(dict.cart.unavailableNote)).toBeInTheDocument();
    expect(pay()).toBeDisabled();
  });

  it('is disabled while a lens carries no power, and says that, not that it is no longer sold', async () => {
    stub(() => ({ ...PRICED, lines: PRICED.lines.slice(1), unavailableLines: [{ lineKey: 'a', variantId: 'p-aqua-daily-30', reason: 'needsRx' }] }));
    await renderCheckoutPage();
    await quote();
    expect(await screen.findByText(dict.cart.needsRxNote)).toBeInTheDocument();
    expect(screen.getByText(dict.cart.needsRxBlocksCheckout)).toBeInTheDocument();
    expect(screen.queryByText(dict.cart.unavailableNote)).not.toBeInTheDocument();
    expect(pay()).toBeDisabled();
  });

  it('is disabled while the order is being placed', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    stubFetch(vi.fn().mockImplementation((path: string) =>
      path === '/api/orders' ? gate.then(() => json({ ok: false, error: { code: 'internal', message: 'x' } }))
        : Promise.resolve(json({ ok: true, data: path === '/api/cart/price' ? PRICED : {} }))));
    await renderCheckoutPage();
    await fillCheckoutForm();
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(pay()).toBeDisabled());
    await act(async () => { release(); });
    await waitFor(() => expect(pay()).toBeEnabled());
  });

  it('says pricing failed with "Try again" in the totals', async () => {
    stubFetch(vi.fn().mockImplementation((path: string) =>
      Promise.resolve(json(path === '/api/cart/price' ? { ok: false, error: { code: 'internal', message: 'x' } } : { ok: true, data: {} }))));
    await renderCheckoutPage();
    await quote();
    const card = screen.getByRole('region', { name: dict.cart.paymentDetails });
    expect(await within(card).findByText(dict.cart.priceError)).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: dict.cart.retry })).toBeInTheDocument();
    expect(pay()).toBeDisabled();
  });
});

describe('The cart’s Voucher pick at checkout', () => {
  it('prices with the pick for the cart’s lines', async () => {
    const f = stub();
    useCartStore.setState({ voucherCode: 'NEW30' });
    await renderCheckoutPage();
    await quote();
    await waitFor(() => expect(priceBodies(f).length).toBeGreaterThan(0));
    expect(priceBodies(f).at(-1)).toMatchObject({ voucherCode: 'NEW30' });
  });

  it('sends no code for Buy Now, and leaves the cart’s pick alone', async () => {
    const f = stub();
    useCartStore.setState({ voucherCode: 'NEW30' });
    useCartStore.getState().setBuyNowLine(line({ lineKey: 'bn' }));
    await renderCheckoutPage();
    await quote();
    await waitFor(() => expect(priceBodies(f).length).toBeGreaterThan(0));
    expect(priceBodies(f).at(-1)).not.toHaveProperty('voucherCode');
    expect(useCartStore.getState().voucherCode).toBe('NEW30');
    // Places with no code too.
    await fillCheckoutForm();
    const pay = within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: dict.checkout.pay });
    await waitFor(() => expect(pay).toBeEnabled());
    await userEvent.click(pay);
    await waitFor(() => expect(f.mock.calls.some((c) => c[0] === '/api/orders')).toBe(true));
    expect(JSON.parse(f.mock.calls.find((c) => c[0] === '/api/orders')![1].body as string)).not.toHaveProperty('voucherCode');
  });

  it('clears the cart’s pick when the response refuses it', async () => {
    stub(() => ({ ...PRICED, voucherError: { code: 'NEW30', reason: 'expired' } }));
    useCartStore.setState({ voucherCode: 'NEW30' });
    await renderCheckoutPage();
    await quote();
    await waitFor(() => expect(useCartStore.getState().voucherCode).toBeUndefined());
  });
});

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { shippingOptionLabels } from '@/content/mock';
import type { CartLine } from '@/features/cart/cart.types';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { atWidth } from '@/tests/at-width';
import { fillCheckoutForm, stubFetch } from '@/tests/support/checkout-helpers';
import { CheckoutView } from './(flow)/checkout-view';
import { QrTransferView } from './(flow)/qr/[code]/qr-transfer-view';
import { SuccessView } from './success/success-view';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));
const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => ({ replace, refresh: vi.fn() }) }));

const dict = getDictionary('en');
const shop = { locale: 'en', dict } as const;
const line = (key: string): CartLine => ({ lineKey: key, productId: key, variantId: key, sku: key, name: `Lens ${key}`, unitPrice: 100_000, currency: 'VND', quantity: 1 });
const totals = { subtotal: 100_000, discount: 0, shipping: 0, total: 100_000, currency: 'VND' as const, appliedVouchers: [] };
const order = (key: string): PaymentOrder => ({
  id: `id-${key}`, code: `VVM-${key}`, status: 'placed', placedAt: new Date().toISOString(), totals,
  lines: [{ lineKey: key, variantId: key, quantity: 1, unitPrice: 100_000, lineTotal: 100_000, currency: 'VND' }],
  address: { recipient: 'A', phone: '0912345678', line1: 'B', ward: 'C', province: 'D' },
  payment: { method: 'qr', status: 'pending', intent: { id: 'pi', method: 'qr', status: 'pending', qrCode: 'x' } },
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  track.mockClear();
  replace.mockClear();
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useCartStore.setState({ lines: [line('A'), line('B')], unticked: [], voucherCode: undefined, hydrated: true, buyNowLine: null });
  atWidth(true);
  stubFetch(async (path, init) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const data = path === '/api/orders' ? order(body.lines[0].lineKey) : path === '/api/cart/price' ? { ...totals, lines: order(body.lines[0].lineKey).lines, unavailableLines: [] } : {};
    return new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });
  });
});
afterEach(() => { vi.unstubAllGlobals(); });

/** Places a QR order for one line of the cart, the other left unticked, and leaves its QR page without paying. */
async function place(key: 'A' | 'B') {
  useCartStore.setState({ unticked: [key === 'A' ? 'B' : 'A'] });
  await act(async () => { render(<CheckoutView shippingOptions={shippingOptionLabels.en} {...shop} />); });
  await fillCheckoutForm({ payment: /Scan QR/ });
  const pay = within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: dict.checkout.pay });
  await waitFor(() => expect(pay).toBeEnabled());
  await userEvent.click(pay);
  await waitFor(() => expect(replace).toHaveBeenLastCalledWith(`/en/checkout/qr/VVM-${key}`));
  cleanup();
}
async function openPaid(key: 'A' | 'B') {
  await act(async () => { render(<SuccessView order={{ ...order(key), payment: { method: 'qr', status: 'paid' } }} {...shop} />); });
  cleanup();
}
const inCart = () => useCartStore.getState().lines.map((l) => l.lineKey);
const counted = () => track.mock.calls.map(([event]) => event).filter((event) => event.name === 'purchase').map((event) => event.params.transaction_id);

it('two unpaid orders in one tab: each one paid takes out its own lines and is counted once, by its id (#562)', async () => {
  await place('A');
  await place('B');

  await openPaid('A');
  expect.soft(inCart()).toEqual(['B']);
  expect.soft(counted()).toEqual(['id-A']);

  await openPaid('B');
  await openPaid('A');
  expect.soft(inCart()).toEqual([]);
  expect.soft(counted()).toEqual(['id-A', 'id-B']);
  expect(JSON.stringify(track.mock.calls)).not.toContain('VVM-');
});

it('cancelling one order leaves the other one saved (#562)', async () => {
  await place('A');
  await place('B');

  render(<QrTransferView order={order('A')} lines={[line('A')]} now={Date.now()} {...shop} />);
  await userEvent.click(screen.getByRole('button', { name: dict.qrPayment.cancel }));
  await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: dict.qrPayment.cancel }));
  await waitFor(() => expect(replace).toHaveBeenLastCalledWith('/en/cart'));
  cleanup();

  await openPaid('A'); // nothing is saved for it any more
  expect.soft(inCart()).toEqual(['A', 'B']);
  await openPaid('B');
  expect.soft(inCart()).toEqual(['A']);
  expect(counted()).toEqual(['id-B']);
});

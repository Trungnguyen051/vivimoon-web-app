import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ZodType } from 'zod';
import { CartView } from '@/app/[locale]/cart/cart-view';
import { CancelOrderDialog } from '@/components/commerce/cancel-order-dialog';
import { CheckoutFormSections } from '@/components/commerce/checkout-form-sections';
import { SearchField } from '@/components/commerce/search-field';
import { VoucherCodeBox } from '@/components/commerce/voucher-code-box';
import { useCartStore } from '@/features/cart/cart-store';
import { priceCartRequestSchema, VOUCHER_CODE_MAX, voucherSaveSchema } from '@/lib/api/schemas/cart';
import { cancelRequestSchema, placeOrderRequestSchema } from '@/lib/api/schemas/orders';
import { searchWordsSchema } from '@/lib/api/schemas/search';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { atWidth } from './at-width';
import { enter } from './enter';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }), usePathname: () => '/vi/cart' }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));
const { POST: priceRoute } = await import('@/app/api/cart/price/route');

const dict = getDictionary('vi');
/** A promotion message, as a shopper pastes it. */
const MESSAGE = 'Nhập mã VIVIMOON50 để được giảm 50.000 đồng cho đơn đầu';
const noop = () => {};
const values = { recipient: '', phone: '', loyaltyPhone: '', email: '', line1: '', province: '', ward: '', note: '' };
const noLocations = { provinces: [], wards: [], provincesLoading: false, wardsLoading: false, failed: false, onRetry: noop };

/** Every box whose text the server takes up to a length. The member's name answers with its own line instead: `account-info.test.tsx`. */
const BOXES: [string, ReactElement, string, ZodType][] = [
  ['the cart\'s voucher box', <VoucherCodeBox key="c" dict={dict.cart.voucher} error={undefined} onApply={noop} onType={noop} />, dict.cart.voucher.label, priceCartRequestSchema.shape.voucherCode],
  ['the wallet\'s voucher box', <VoucherCodeBox key="w" variant="wallet" dict={dict.cart.voucher} error={undefined} onApply={noop} onType={noop} />, dict.cart.voucher.label, voucherSaveSchema.shape.code],
  ['checkout\'s note', (
    <CheckoutFormSections
      key="n" values={values} onChange={noop} locations={noLocations} shippingOptions={[]} shippingOptionId="" onShippingOption={noop}
      paymentMethod={undefined} onPaymentMethod={noop} dict={dict}
    />
  ), dict.checkout.contact.note, placeOrderRequestSchema.shape.note],
  ['the search box', <SearchField key="s" action="/vi/search" dict={dict.search.field} />, dict.search.field.label, searchWordsSchema],
];

describe('a text longer than the server takes', () => {
  it.each(BOXES)('is cut to what it takes by %s', async (_, box, label, schema) => {
    render(box);
    const field = screen.getByLabelText<HTMLInputElement>(label);
    const limit = field.maxLength;
    expect(limit).toBeGreaterThan(0);
    expect([schema.safeParse('a'.repeat(limit)).success, schema.safeParse('a'.repeat(limit + 1)).success]).toEqual([true, false]);
  });

  it('is cut to what it takes by the note of a cancel', async () => {
    render(<CancelOrderDialog order={{ id: 'o1', code: 'VVM-AAA', payment: { method: 'qr', status: 'paid' } }} open onOpenChange={noop} onCancelled={noop} dict={dict.orders.cancel} closeLabel="x" />);
    await userEvent.click(screen.getByRole('radio', { name: dict.orders.cancel.reasons.other }));
    const { maxLength } = screen.getByLabelText<HTMLInputElement>(dict.orders.cancel.noteLabel);
    const takes = (length: number) => cancelRequestSchema.safeParse({ reason: 'other', note: 'a'.repeat(length) }).success;
    expect([maxLength > 0, takes(maxLength), takes(maxLength + 1)]).toEqual([true, true, false]);
  });
});

describe('a message pasted as a voucher code', () => {
  beforeEach(() => {
    localStorage.clear();
    atWidth(true);
    vi.stubGlobal('fetch', (path: string, init: RequestInit) => priceRoute(new Request(`http://localhost${path}`, init)));
    useCartStore.setState({
      lines: [{ lineKey: 'a', productId: 'p-aqua-daily', variantId: 'p-aqua-daily-30', name: 'Aqua', sku: 'S', unitPrice: 125_000, currency: 'VND', quantity: 1, purchaseUnit: 'single', rx: { sph: -1 } }],
      unticked: [], voucherCode: undefined, hydrated: true,
    });
  });
  const total = () => document.querySelector('[data-action-bar]')!.textContent;

  it('is said not to exist, as any wrong code, and the cart keeps its price', async () => {
    render(<CartView locale="vi" dict={dict} lenses={[]} />);
    await waitFor(() => expect(total()).toMatch(/\d₫|\d đ|\dđ/));
    const before = total();
    await enter(screen.getByLabelText(dict.cart.voucher.label), MESSAGE);
    await userEvent.click(screen.getByRole('button', { name: dict.cart.voucher.apply }));
    expect(await screen.findByRole('alert', {}, { timeout: 2000 })).toHaveTextContent(fill(dict.cart.voucher.errors.unknown, { code: MESSAGE.slice(0, VOUCHER_CODE_MAX).trim() }));
    await waitFor(() => expect(useCartStore.getState().voucherCode).toBeUndefined());
    await waitFor(() => expect(total()).toBe(before), { timeout: 2000 });
  });
});

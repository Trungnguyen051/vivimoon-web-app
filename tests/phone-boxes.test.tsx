import { Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckoutView } from '@/app/[locale]/checkout/(flow)/checkout-view';
import { LoyaltyView } from '@/app/[locale]/loyalty/loyalty-view';
import { AddressBookForm } from '@/components/commerce/address-book';
import { shippingOptionLabels } from '@/content/mock';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { useCartStore } from '@/features/cart/cart-store';
import { carouselLabels } from '@/lib/i18n/carousel-labels';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fail, fillSignUp, ok, open, renderPopup, resetPopup } from './auth-popup';
import { enter } from './enter';
import { PHONE_WAYS, PHONE_WRITTEN } from './phone-ways';
import { fillCheckoutForm, pickPlace, stubFetch } from './support/checkout-helpers';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }), usePathname: () => '/en' }));

/**
 * Every box that takes a phone takes it in every way people write one, and sends the one clean number.
 * A new phone box joins `BOXES`. The server refuses each request, so the form stays open for the next way.
 */
const dict = getDictionary('en');
const t = dict.checkout;

const PRICED = { lines: [], unavailableLines: [], subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 15_000, total: 140_000, currency: 'VND' };

type Box = {
  /** Opens the form with everything but the phone filled in. */
  open: () => Promise<unknown> | unknown;
  label: string;
  submit: () => HTMLElement;
  path: string;
  /** The phone in what was sent. */
  sent: (body: Record<string, never>) => unknown;
};
const button = (name: string) => () => screen.getByRole('button', { name });

async function openCheckout() {
  useCartStore.setState({
    lines: [{ lineKey: 'a', productId: 'p-aqua-daily', variantId: 'p-aqua-daily-30', name: 'Aqua', sku: 'S', unitPrice: 125_000, currency: 'VND', quantity: 1 }],
    hydrated: true, buyNowLine: null,
  });
  await act(async () => {
    render(<Suspense fallback={null}><CheckoutView locale="en" dict={dict} shippingOptions={shippingOptionLabels.en} /></Suspense>);
    await Promise.resolve();
  });
  await fillCheckoutForm();
}
const checkoutBox = (label: string, sent: Box['sent']): Box => ({
  open: openCheckout, label, sent, path: '/api/orders',
  submit: () => within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: t.pay }),
});

const BOXES: Record<string, Box> = {
  'sign-in': {
    open: async () => { renderPopup('en'); open('sign-in'); await enter(screen.getByLabelText(dict.auth.password), 'vivimoon123'); },
    label: dict.auth.phone, submit: button(dict.auth.submitSignIn), path: '/api/auth/login', sent: (b) => b.identifier,
  },
  'sign-up': {
    open: async () => { renderPopup('en'); open('sign-up'); await fillSignUp(dict, { phone: '' }); },
    label: dict.auth.phone, submit: button(dict.auth.signUp.submit), path: '/api/auth/register', sent: (b) => b.phone,
  },
  'forgotten password': {
    open: () => { renderPopup('en'); open('forgot-password'); },
    label: dict.auth.phone, submit: button(dict.auth.forgot.submit), path: '/api/auth/otp/request', sent: (b) => b.identifier,
  },
  loyalty: {
    open: async () => { const club = await mockLoyalty.club(); render(<LoyaltyView locale="en" dict={{ ...dict, close: dict.common.close, invalidPhone: t.errors.invalidPhone, carousel: carouselLabels(dict.common) }} own={null} club={club} />); },
    label: dict.auth.phone, submit: button(dict.loyaltyLookup.submit), path: '/api/loyalty/lookup', sent: (b) => b.phone,
  },
  'checkout, the recipient': checkoutBox(t.phone, (b) => (b.address as { phone: string }).phone),
  'checkout, the loyalty phone': checkoutBox(t.loyaltyPhone, (b) => b.loyaltyPhone),
  'address book': {
    open: async () => {
      render(<AddressBookForm memberId="u-001" dict={dict} onBack={() => {}} onChanged={() => {}} />);
      await enter(screen.getByLabelText(t.recipient), 'Mai');
      await pickPlace('Hồ Chí Minh', 'Bến Nghé');
      await enter(screen.getByLabelText(t.line1), '1 Le Loi');
    },
    label: t.phone, submit: button(dict.addressBook.saveNew), path: '/api/account/addresses', sent: (b) => b.phone,
  },
};

let requests: { path: string; body: Record<string, never> }[] = [];
beforeEach(() => {
  requests = [];
  localStorage.clear();
  sessionStorage.clear();
  resetPopup();
  stubFetch(async (path, init) => {
    if (init?.body) requests.push({ path, body: JSON.parse(init.body as string) });
    // Checkout pays only once its price is in.
    if (path === '/api/cart/price') return ok(PRICED);
    // The address book asks this before it sends anything.
    if (path === '/api/auth/session') return ok({ user: null });
    return fail({ code: 'internal', message: 'Down' }, 500);
  });
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('a phone box', () => {
  it.each(Object.entries(BOXES))('%s takes a number however it is written, and sends the clean one', async (_, box) => {
    await box.open();
    const got: Record<string, unknown> = {};
    for (const written of PHONE_WAYS) {
      const field = screen.getByLabelText(box.label);
      await userEvent.clear(field);
      await enter(field, written);
      requests = [];
      // Off while the last request or a price is on its way; for good when the box takes the number for a wrong one.
      await waitFor(() => expect(box.submit()).toBeEnabled(), { timeout: 1000 }).catch(() => {});
      await userEvent.click(box.submit());
      await waitFor(() => expect(requests.some((r) => r.path === box.path)).toBe(true), { timeout: 500 }).catch(() => {});
      const request = requests.find((r) => r.path === box.path);
      got[written] = request ? box.sent(request.body) : 'refused';
    }
    expect(got).toEqual(Object.fromEntries(PHONE_WAYS.map((written) => [written, PHONE_WRITTEN])));
  });
});

import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { paymentMethodTypeSchema } from '@/lib/api/schemas/payments';
import { Suspense } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckoutView } from './checkout-view';
import { SuccessView } from '../success/success-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locations, shippingOptionLabels } from '@/content/mock';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import { lastToast, resetToasts } from '@/tests/toasts';
import type { CartLine } from '@/features/cart/cart.types';
import { AuthPopupMount, authDialog } from '@/tests/auth-popup';
import { atWidth } from '@/tests/at-width';
import { enter } from '@/tests/enter';
import { fillCheckoutForm, pick, pickPlace, pickShipping, stubFetch } from '@/tests/support/checkout-helpers';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => ({ replace, push, refresh: vi.fn() }) }));

const dict = getDictionary('en');
const t = dict.checkout;
const options = shippingOptionLabels.en;

async function renderCheckoutPage() {
  await act(async () => {
    render(
      <Suspense fallback={null}>
        <CheckoutView locale="en" dict={dict} shippingOptions={options} />
        <AuthPopupMount locale="en" />
      </Suspense>,
    );
    await Promise.resolve();
  });
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const LINE: CartLine = { lineKey: 'a', productId: 'p0', variantId: 'p-aqua-daily-30', name: 'Existing', sku: 'S0', unitPrice: 125_000, currency: 'VND', quantity: 1 };
const PRICED = {
  lines: [{ lineKey: 'a', variantId: 'p-aqua-daily-30', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' }],
  unavailableLines: [], subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 15_000, total: 140_000, currency: 'VND',
};
const ORDER = { id: 'o1', code: 'VVM-X', status: 'placed', payment: { method: 'cod', status: 'pending' }, totals: { total: 140_000, currency: 'VND' } };

const ADDRESS = { recipient: 'Mai Nguyễn', phone: '0987654321', email: 'saved@example.vn', line1: '12 Lê Lợi', ward: 'Bến Nghé', province: 'Hồ Chí Minh' };
const MEMBER = { id: 'u-001', name: 'Mai', phone: '0912345678', email: 'mai@example.vn' };

function api(order: () => Response = () => json({ ok: true, data: ORDER }), checkout: () => unknown = () => ({})) {
  const fetchMock = vi.fn().mockImplementation((path: string) => {
    if (path === '/api/orders') return Promise.resolve(order());
    if (path === '/api/checkout') return Promise.resolve(checkout()).then((data) => json({ ok: true, data }));
    return Promise.resolve(json({ ok: true, data: path === '/api/cart/price' ? PRICED : {} }));
  });
  stubFetch(fetchMock);
  return fetchMock;
}
const orderBody = (f: ReturnType<typeof api>) => JSON.parse(f.mock.calls.find((c) => c[0] === '/api/orders')![1].body as string);
const pay = () => within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: t.pay });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  replace.mockClear();
  push.mockClear();
  useAuthStore.setState({ isOpen: false, step: 'sign-in' });
  useCartStore.setState({ lines: [LINE], hydrated: true, buyNowLine: null });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  resetToasts();
  atWidth(true);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Checkout form: the page', () => {
  it('is titled "Checkout" with its three numbered sections', async () => {
    api();
    await renderCheckoutPage();
    expect(screen.getByRole('heading', { level: 1, name: t.title })).toBeInTheDocument();
    for (const name of [t.contact.title, t.shipping.title, t.payment.title]) expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
  });

  it('draws the fields in the drawn order, with the drawn placeholders, empty for a member with no Address to fill in', async () => {
    api();
    useSessionStore.setState({ user: { id: 'u-001', name: 'Mai', phone: '0912345678', email: 'mai@example.vn' }, status: 'authenticated' });
    await renderCheckoutPage();
    const labels = [t.recipient, t.phone, t.loyaltyPhone, t.email, t.province, t.ward, t.line1, t.contact.note];
    const fields = labels.map((l) => screen.getByLabelText(l));
    for (let i = 1; i < fields.length; i++) expect(fields[i - 1].compareDocumentPosition(fields[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const [label, placeholder] of [
      [t.recipient, t.contact.recipientPlaceholder], [t.phone, t.contact.phonePlaceholder], [t.loyaltyPhone, t.contact.loyaltyPhonePlaceholder],
      [t.email, t.contact.emailPlaceholder], [t.line1, t.contact.line1Placeholder], [t.contact.note, t.contact.notePlaceholder],
    ]) {
      expect(screen.getByLabelText(label)).toHaveValue('');
      expect(screen.getByLabelText(label)).toHaveAttribute('placeholder', placeholder);
    }
    expect(screen.getByRole('combobox', { name: t.province })).toHaveTextContent(t.locations.selectProvince);
    // Nothing is picked, and no payment method comes from the account's preference.
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
  });

  it('draws none of the removed blocks', async () => {
    api();
    await renderCheckoutPage();
    for (const gone of [/Not you\?/, /Create an account/, /Update via|Send order updates/, /Google/, /Zalo/, /Remembered|last order/i, /Please fix the following/]) {
      expect(screen.queryByText(gone)).not.toBeInTheDocument();
    }
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('waits for the cart with a skeleton, then draws the page', async () => {
    api();
    useCartStore.setState({ hydrated: false });
    await renderCheckoutPage();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="skeleton"]')).not.toBeNull();
    await act(async () => { useCartStore.setState({ hydrated: true }); });
    expect(screen.getByRole('heading', { level: 1, name: t.title })).toBeInTheDocument();
  });
});

describe("Checkout form: a member's Address from the checkout read", () => {
  const signedIn = () => useSessionStore.setState({ user: MEMBER, status: 'authenticated' });

  it.each([['1440', true], ['375', false]])('fills the form as "Sử dụng" would, at %s', async (_, wide) => {
    atWidth(wide);
    api(undefined, () => ({ address: ADDRESS }));
    signedIn();
    await renderCheckoutPage();
    await waitFor(() => expect(screen.getByLabelText(t.recipient)).toHaveValue(ADDRESS.recipient));
    expect(screen.getByLabelText(t.phone)).toHaveValue(ADDRESS.phone);
    expect(screen.getByLabelText(t.loyaltyPhone)).toHaveValue(MEMBER.phone);
    expect(screen.getByLabelText(t.email)).toHaveValue(ADDRESS.email);
    expect(screen.getByLabelText(t.line1)).toHaveValue(ADDRESS.line1);
    expect(screen.getByRole('combobox', { name: t.province })).toHaveTextContent(ADDRESS.province);
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
  });

  it('is not read for a guest, whose form is empty', async () => {
    const f = api(undefined, () => ({ address: ADDRESS }));
    await renderCheckoutPage();
    expect(f.mock.calls.map((c) => c[0])).not.toContain('/api/checkout');
    expect(screen.getByLabelText(t.recipient)).toHaveValue('');
  });

  it('keeps what the shopper typed before the read answered', async () => {
    let answer!: (data: unknown) => void;
    api(undefined, () => new Promise((resolve) => { answer = resolve; }));
    signedIn();
    await renderCheckoutPage();
    await enter(screen.getByLabelText(t.recipient), 'Alice Nguyen');
    await act(async () => { answer({ address: ADDRESS }); });
    expect(screen.getByLabelText(t.recipient)).toHaveValue('Alice Nguyen');
    expect(screen.getByLabelText(t.line1)).toHaveValue('');
  });

  it('clears the errors of the fields it fills when "Pay" was pressed before the read answered', async () => {
    let answer!: (data: unknown) => void;
    api(undefined, () => new Promise((resolve) => { answer = resolve; }));
    signedIn();
    await renderCheckoutPage();
    await userEvent.click(pay());
    await waitFor(() => expect(screen.getByLabelText(t.recipient)).toHaveAttribute('aria-invalid', 'true'));
    await act(async () => { answer({ address: ADDRESS }); });
    await waitFor(() => expect(screen.getByLabelText(t.recipient)).not.toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getByLabelText(t.phone)).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('fills an untouched form when the shopper signs in on checkout', async () => {
    api(undefined, () => ({ address: ADDRESS }));
    await renderCheckoutPage();
    await act(async () => { signedIn(); });
    await waitFor(() => expect(screen.getByLabelText(t.recipient)).toHaveValue(ADDRESS.recipient));
  });
});

describe('Checkout form: another member signs in over it', () => {
  const OTHER = { id: 'u-002', name: 'Bình', phone: '0901234567' };
  const THEIRS = { ...ADDRESS, recipient: 'Trần Bình', phone: '0901234567', line1: '7 Pasteur' };
  /** The first member's checkout, filled from their Address; `signedIn` is who the server knows, whatever this tab does. */
  const openFilled = async () => {
    const server = { signedIn: MEMBER as typeof OTHER };
    const f = vi.fn().mockImplementation(async (path: string) => json({ ok: true, data:
      path === '/api/auth/session' ? { user: server.signedIn }
      : path === '/api/checkout' ? { address: server.signedIn.id === OTHER.id ? THEIRS : ADDRESS }
      : path === '/api/cart/price' ? PRICED : path === '/api/orders' ? ORDER : {} }));
    stubFetch(f);
    useSessionStore.setState({ user: MEMBER, status: 'authenticated' });
    await renderCheckoutPage();
    await waitFor(() => expect(screen.getByLabelText(t.recipient)).toHaveValue(ADDRESS.recipient));
    return { server, f };
  };

  it('places no order with the last member’s details when they signed in in a second tab, and starts with their own', async () => {
    const { server, f } = await openFilled();
    await pickShipping('Express (1-2 hours)');
    await userEvent.click(screen.getByRole('radio', { name: /Cash on delivery/ }));
    await waitFor(() => expect(pay()).toBeEnabled());
    server.signedIn = OTHER;
    await userEvent.click(pay());
    await waitFor(() => expect(screen.getByLabelText(t.recipient)).toHaveValue(THEIRS.recipient));
    expect(screen.getByLabelText(t.loyaltyPhone)).toHaveValue('0901234567');
    expect(f.mock.calls.map(([path]) => path)).not.toContain('/api/orders');
  });

  it('places no order with the last member’s details either when their session had ended before', async () => {
    const { server, f } = await openFilled();
    await pickShipping('Express (1-2 hours)');
    await userEvent.click(screen.getByRole('radio', { name: /Cash on delivery/ }));
    act(() => useSessionStore.getState().clear());
    server.signedIn = OTHER;
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(screen.getByLabelText(t.recipient)).toHaveValue(THEIRS.recipient));
    expect(f.mock.calls.map(([path]) => path)).not.toContain('/api/orders');
  });

  it('starts with their own details when they sign in in this tab, also after the last session ended', async () => {
    const { server } = await openFilled();
    act(() => useSessionStore.getState().clear());
    expect(screen.getByLabelText(t.recipient)).toHaveValue(ADDRESS.recipient);
    server.signedIn = OTHER;
    act(() => useSessionStore.getState().setUser(OTHER));
    await waitFor(() => expect(screen.getByLabelText(t.recipient)).toHaveValue(THEIRS.recipient));
  });

  it('keeps what the same member typed when they sign in again', async () => {
    await openFilled();
    await userEvent.clear(screen.getByLabelText(t.recipient));
    await enter(screen.getByLabelText(t.recipient), 'Người nhận khác');
    act(() => useSessionStore.getState().clear());
    await act(async () => useSessionStore.getState().setUser(MEMBER));
    expect(screen.getByLabelText(t.recipient)).toHaveValue('Người nhận khác');
  });
});

describe('Checkout form: the sign-in banner', () => {
  it.each([['guest', null], ['member', MEMBER]])('draws a returning %s on a phone as the check then says, and asks for the price once (#604)', async (_, was) => {
    atWidth(false);
    const fetchMock = api();
    useSessionStore.getState().setUser(was);
    useSessionStore.setState({ user: null, status: 'unknown' });
    await renderCheckoutPage();
    const banner = () => screen.queryByText(getDictionary('en').signInBanner.title) !== null;
    expect(banner()).toBe(was === null);
    await act(async () => useSessionStore.getState().setUser(was));
    expect(banner()).toBe(was === null);
    expect(fetchMock.mock.calls.filter(([path]) => path === '/api/cart/price')).toHaveLength(1);
  });

  it('shows a phone guest the banner, whose button opens sign-in over a form that keeps its values', async () => {
    atWidth(false);
    api();
    await renderCheckoutPage();
    await enter(screen.getByLabelText(t.recipient), 'Alice Nguyen');
    expect(screen.getByText(dict.signInBanner.title)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: dict.signInBanner.action }));
    const popup = await authDialog();
    await userEvent.click(within(popup).getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByLabelText(t.recipient)).toHaveValue('Alice Nguyen');
    expect(replace).not.toHaveBeenCalled();
  });

  it('draws none on desktop, and none for a member on a phone', async () => {
    api();
    await renderCheckoutPage();
    expect(screen.queryByText(dict.signInBanner.title)).not.toBeInTheDocument();
  });

  it('draws none for a member on a phone', async () => {
    atWidth(false);
    api();
    useSessionStore.setState({ user: { id: 'u-001', name: 'Mai', phone: '0912345678' }, status: 'authenticated' });
    await renderCheckoutPage();
    expect(screen.queryByText(dict.signInBanner.title)).not.toBeInTheDocument();
  });
});

describe('Checkout form: province and ward', () => {
  it('keeps the ward disabled until a province is picked, lists its wards, and clears it when the province changes', async () => {
    api();
    await renderCheckoutPage();
    expect(screen.getByRole('combobox', { name: t.ward })).toBeDisabled();
    await pickPlace('Hà Nội', locations['Hà Nội'][0]);
    expect(screen.getByRole('combobox', { name: t.ward })).toHaveTextContent(locations['Hà Nội'][0]);
    await pick(t.province, 'Hồ Chí Minh');
    expect(screen.getByRole('combobox', { name: t.ward })).toHaveTextContent(t.locations.selectWard);
  });

  it('says the list could not be loaded, with "Try again"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation((path: string) =>
      Promise.resolve(path.startsWith('/api/locations') ? json({ ok: false, error: { code: 'internal', message: 'x' } }, 500) : json({ ok: true, data: path === '/api/cart/price' ? PRICED : {} }))));
    await renderCheckoutPage();
    expect(await screen.findByText(t.locations.loadFailed)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.locations.retry })).toBeInTheDocument();
  });
});

describe('Checkout form: the list retry', () => {
  it('"Try again" reads the locations again', async () => {
    let failing = true;
    const fetchMock = vi.fn().mockImplementation((path: string) => Promise.resolve(
      path.startsWith('/api/locations') ? (failing ? json({ ok: false, error: { code: 'internal', message: 'x' } }, 500) : json({ ok: true, data: [] })) : json({ ok: true, data: path === '/api/cart/price' ? PRICED : {} })));
    vi.stubGlobal('fetch', fetchMock);
    await renderCheckoutPage();
    const retry = await screen.findByRole('button', { name: t.locations.retry });
    const reads = () => fetchMock.mock.calls.filter((c) => String(c[0]).startsWith('/api/locations')).length;
    const before = reads();
    failing = false;
    await userEvent.click(retry);
    await waitFor(() => expect(reads()).toBeGreaterThan(before));
    await waitFor(() => expect(screen.queryByText(t.locations.loadFailed)).not.toBeInTheDocument());
  });
});

describe('Checkout form: pressing "Pay"', () => {
  it('shows "Please enter this information" under every empty required field, and the two option messages, and focuses the first', async () => {
    const f = api();
    await renderCheckoutPage();
    await userEvent.click(pay());

    await waitFor(() => expect(screen.getAllByText(t.errors.required)).toHaveLength(6));
    for (const label of [t.recipient, t.phone, t.loyaltyPhone, t.province, t.ward, t.line1]) {
      expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true');
    }
    for (const label of [t.email, t.contact.note]) expect(screen.getByLabelText(label)).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(t.errors.shippingRequired)).toBeInTheDocument();
    expect(screen.getByText(t.errors.paymentRequired)).toBeInTheDocument();
    expect(screen.getByLabelText(t.recipient)).toHaveFocus();
    expect(f.mock.calls.some((c) => c[0] === '/api/orders')).toBe(false);
  });

  it('focuses the first option group when only the choices are missing', async () => {
    api();
    await renderCheckoutPage();
    await enter(screen.getByLabelText(t.recipient), 'Alice');
    await enter(screen.getByLabelText(t.phone), '0912345678');
    await enter(screen.getByLabelText(t.loyaltyPhone), '0912345678');
    await pickPlace('Hồ Chí Minh', 'Bến Nghé');
    await enter(screen.getByLabelText(t.line1), '1 Le Loi');
    await userEvent.click(pay());
    expect(await screen.findByText(t.errors.shippingRequired)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: options[0].label })).toHaveFocus();
    await pickShipping(options[0].label);
    await waitFor(() => expect(screen.queryByText(t.errors.shippingRequired)).not.toBeInTheDocument());
    expect(screen.getByText(t.errors.paymentRequired)).toBeInTheDocument();
  });

  it('keeps the format messages for a wrong phone, Loyalty Phone or email, and clears an error as the field is fixed', async () => {
    api();
    await renderCheckoutPage();
    await enter(screen.getByLabelText(t.phone), '123');
    await enter(screen.getByLabelText(t.loyaltyPhone), '456');
    await enter(screen.getByLabelText(t.email), 'nope');
    await userEvent.click(pay());
    await waitFor(() => expect(screen.getAllByText(t.errors.invalidPhone)).toHaveLength(2));
    expect(screen.getByText(t.errors.invalidEmail)).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText(t.phone));
    await enter(screen.getByLabelText(t.phone), '0912345678');
    await waitFor(() => expect(screen.getAllByText(t.errors.invalidPhone)).toHaveLength(1));
  });
});

describe('Checkout form: placing the order', () => {
  it('sends the Loyalty Phone and the picked Shipping Option, no channel, no points flag, and the email only when given', async () => {
    const f = api();
    await renderCheckoutPage();
    await fillCheckoutForm({ shipping: options[1].label });
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/checkout/success?code=VVM-X'));
    const body = orderBody(f);
    expect(body).toMatchObject({ loyaltyPhone: '0912345678', shippingOptionId: options[1].id, paymentMethod: 'cod', address: { province: 'Hồ Chí Minh', ward: 'Bến Nghé' } });
    expect(Object.keys(body).filter((k) => /channel|points|^email$/i.test(k))).toEqual([]);
  });

  it('sends the email when given, and the same body for a member', async () => {
    const f = api();
    useSessionStore.setState({ user: { id: 'u-001', name: 'Mai', phone: '0912345678', email: 'acct@example.vn' }, status: 'authenticated' });
    await renderCheckoutPage();
    await fillCheckoutForm();
    await enter(screen.getByLabelText(t.email), 'alice@example.com');
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(f.mock.calls.some((c) => c[0] === '/api/orders')).toBe(true));
    expect(orderBody(f)).toMatchObject({ email: 'alice@example.com', loyaltyPhone: '0912345678' });
  });

  it('keeps lines and Buy Now in the success snapshot, and writes no account or email to it', async () => {
    api();
    await renderCheckoutPage();
    await fillCheckoutForm();
    await enter(screen.getByLabelText(t.email), 'alice@example.com');
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(replace).toHaveBeenCalled());
    const [snapshot] = JSON.parse(sessionStorage.getItem('vivimoon-last-order')!);
    expect(snapshot).toMatchObject({ orderId: 'VVM-X', isBuyNow: false, lines: [expect.objectContaining({ lineKey: 'a' })] });
    expect(snapshot).not.toHaveProperty('createAccount');
    expect(snapshot).not.toHaveProperty('email');
  });

  // The success address needs it when the server cannot name the order: a saved QR order is never thanked for there.
  it.each(paymentMethodTypeSchema.options)('saves the payment method the placed order says, %s, with the success snapshot', async (method) => {
    api(() => json({ ok: true, data: { ...ORDER, payment: { method, status: 'pending' } } }));
    await renderCheckoutPage();
    await fillCheckoutForm();
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(JSON.parse(sessionStorage.getItem('vivimoon-last-order')!)).toMatchObject([{ paymentMethod: method }]);
  });

  it.each([
    { storage: 'free', method: 'cod', payment: undefined, lands: '/en/checkout/success?code=VVM-X' },
    { storage: 'full', method: 'cod', payment: undefined, lands: '/en/checkout/success?code=VVM-X' },
    { storage: 'full', method: 'qr', payment: /Scan QR/, lands: '/en/checkout/qr/VVM-X' },
  ])('an accepted $method order goes on, Pay goes off, and it is placed once (storage $storage) (#508)', async ({ storage, method, payment, lands }) => {
    const f = api(() => json({ ok: true, data: { ...ORDER, payment: { method, status: 'pending', ...(method === 'qr' ? { intent: { id: 'pi-1', method, status: 'pending', qrCode: 'x' } } : {}) } } }));
    if (storage === 'full') vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full.', 'QuotaExceededError'); });
    await renderCheckoutPage();
    await fillCheckoutForm({ payment });
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(replace).toHaveBeenCalledWith(lands));
    await act(async () => { await new Promise((done) => setTimeout(done, 50)); });
    expect(pay()).toBeDisabled();
    await act(async () => { fireEvent.submit(document.getElementById('checkout-form')!); await new Promise((done) => setTimeout(done, 50)); });
    expect(f.mock.calls.filter((c) => c[0] === '/api/orders')).toHaveLength(1);

    // The success page still knows the order: its lines leave the cart.
    cleanup();
    // As the server names it there: a QR order only once it is paid.
    const named = { ...ORDER, payment: { method, status: method === 'qr' ? 'paid' : 'pending' } } as PaymentOrder;
    render(<SuccessView order={named} locale="en" dict={dict} />);
    await waitFor(() => expect(useCartStore.getState().lines).toEqual([]));
  });

  it('a refused order can be placed again', async () => {
    let refuse = true;
    const f = api(() => (refuse ? json({ ok: false, error: { code: 'internal', message: 'x' } }, 500) : json({ ok: true, data: ORDER })));
    await renderCheckoutPage();
    await fillCheckoutForm();
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(lastToast()).toMatchObject({ tone: 'error' }));
    refuse = false;
    await userEvent.click(pay());
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/checkout/success?code=VVM-X'));
    expect(f.mock.calls.filter((c) => c[0] === '/api/orders')).toHaveLength(2);
  });

  it('a shopper who pressed Back before the order was accepted keeps the page they are on in the history (#566)', async () => {
    window.history.replaceState(null, '', '/en/checkout');
    api(() => {
      window.history.replaceState(null, '', '/en/cart');
      return json({ ok: true, data: ORDER });
    });
    await renderCheckoutPage();
    await fillCheckoutForm();
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(push).toHaveBeenCalledWith('/en/checkout/success?code=VVM-X'));
    expect(replace).not.toHaveBeenCalled();
  });

  it('sends a QR order to its transfer page', async () => {
    api(() => json({ ok: true, data: { ...ORDER, code: 'VVM-QR1', payment: { method: 'qr', status: 'pending', intent: { id: 'pi-1', method: 'qr', status: 'pending', qrCode: 'x' } } } }));
    await renderCheckoutPage();
    await fillCheckoutForm({ payment: /Scan QR/ });
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/checkout/qr/VVM-QR1'));
  });

  it('says so in an error toast when placing fails, and the form keeps its values', async () => {
    api(() => json({ ok: false, error: { code: 'internal', message: 'x' } }, 500));
    await renderCheckoutPage();
    await fillCheckoutForm();
    await waitFor(() => expect(pay()).toBeEnabled());
    await userEvent.click(pay());
    await waitFor(() => expect(lastToast()).toMatchObject({ tone: 'error', message: t.errors.orderFailed }));
    expect(screen.getByLabelText(t.recipient)).toHaveValue('Alice Nguyen');
    expect(screen.getByRole('radio', { name: /Cash on delivery/ })).toBeChecked();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('Checkout form: the Address Book link', () => {
  const MAI = { id: 'addr-1', recipient: 'Mai', phone: '0911111111', line1: '12 Lê Lợi', ward: 'Bến Nghé', province: 'Hồ Chí Minh', isDefault: true };
  const book = (address: typeof MAI & { email?: string } = MAI) => stubFetch((path: string) => Promise.resolve(json({ ok: true, data: path === '/api/account/addresses' ? { addresses: [address], limit: 10 } : path === '/api/cart/price' ? PRICED : {} })));

  it('is for a member only', async () => {
    api();
    await renderCheckoutPage();
    expect(screen.queryByRole('button', { name: dict.addressBook.title })).not.toBeInTheDocument();
  });

  it('fills the form from "Use", takes the Loyalty Phone from the account, and says so', async () => {
    book();
    useSessionStore.setState({ user: { id: 'u-001', name: 'Mai', phone: '0912345678', email: 'mai@example.vn' }, status: 'authenticated' });
    await renderCheckoutPage();
    await userEvent.click(screen.getByRole('button', { name: dict.addressBook.title }));
    await userEvent.click(await screen.findByRole('button', { name: dict.addressBook.use }));
    expect(screen.getByLabelText(t.recipient)).toHaveValue('Mai');
    expect(screen.getByLabelText(t.phone)).toHaveValue('0911111111');
    expect(screen.getByLabelText(t.loyaltyPhone)).toHaveValue('0912345678');
    expect(screen.getByLabelText(t.email)).toHaveValue(''); // this Address holds none; the account's is not used
    expect(screen.getByLabelText(t.line1)).toHaveValue('12 Lê Lợi');
    expect(screen.getByRole('combobox', { name: t.province })).toHaveTextContent('Hồ Chí Minh');
    expect(screen.getByRole('combobox', { name: t.ward })).toHaveTextContent('Bến Nghé');
    expect(lastToast()?.message).toBe('Applied the address of Mai');
  });

  it('fills the email from an Address that holds one, over a typed one', async () => {
    book({ ...MAI, email: 'saved@example.vn' });
    useSessionStore.setState({ user: { id: 'u-001', name: 'Mai' }, status: 'authenticated' } as never);
    await renderCheckoutPage();
    await enter(screen.getByLabelText(t.email), 'typed@example.vn');
    await userEvent.click(screen.getByRole('button', { name: dict.addressBook.title }));
    await userEvent.click(await screen.findByRole('button', { name: dict.addressBook.use }));
    expect(screen.getByLabelText(t.email)).toHaveValue('saved@example.vn');
  });

  it('keeps a typed Loyalty Phone and email when the account has no phone and the Address no email', async () => {
    book();
    useSessionStore.setState({ user: { id: 'u-001', name: 'Mai' }, status: 'authenticated' } as never);
    await renderCheckoutPage();
    await enter(screen.getByLabelText(t.loyaltyPhone), '0987654321');
    await enter(screen.getByLabelText(t.email), 'typed@example.vn');
    await userEvent.click(screen.getByRole('button', { name: dict.addressBook.title }));
    await userEvent.click(await screen.findByRole('button', { name: dict.addressBook.use }));
    expect(screen.getByLabelText(t.loyaltyPhone)).toHaveValue('0987654321');
    expect(screen.getByLabelText(t.email)).toHaveValue('typed@example.vn');
  });
});

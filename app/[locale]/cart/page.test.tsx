import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Suspense } from 'react';
import userEvent from '@testing-library/user-event';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { apiRequest } from '@/lib/api/client';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { CartView } from './cart-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { CartLine } from '@/features/cart/cart.types';
import type { PriceCartRequest, PricedCart } from '@/lib/api/schemas/cart';
import { mockPricing } from '@/lib/api/resources/pricing/mock';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { formatPrice } from '@/lib/utils/format';
import { fill } from '@/lib/i18n/fill';
import { locales, type Locale } from '@/lib/i18n/config';
import { useAuthStore } from '@/features/auth/auth-store';
import { AuthPopupMount, authDialog } from '@/tests/auth-popup';
import { atWidth } from '@/tests/at-width';
import { formatDate, formatTime } from '@/lib/utils/format';

vi.mock('@/lib/api/client', () => ({ apiRequest: vi.fn() }));
const mockedApiRequest = vi.mocked(apiRequest);

const push = vi.fn();
vi.mock('next/navigation', () => ({ usePathname: () => '/vi', useRouter: () => ({ push, refresh: vi.fn() }) }));

const track = vi.fn();
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));

function makeLine(overrides: Partial<CartLine> = {}): CartLine {
  return {
    lineKey: 'k1', productId: 'p1', variantId: 'v1', name: 'Aqua', sku: 'SKU1',
    unitPrice: 125_000, currency: 'VND', quantity: 1,
    ...overrides,
  };
}

// `use(params)` suspends on the first render because a freshly-created
// promise (even one already resolved) has not settled its microtask yet.
// Rendering inside `act` and flushing a microtask lets the resolved value
// land before assertions run.
async function renderCartPage(locale: Locale = 'en') {
  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(
      <Suspense fallback={null}>
        <CartView locale={locale} dict={getDictionary(locale)} />
        <AuthPopupMount locale={locale} />
      </Suspense>,
    );
    await Promise.resolve();
  });
  return utils;
}

beforeEach(() => {
  mockedApiRequest.mockReset();
  track.mockReset();
  push.mockReset();
  useAuthStore.setState({ isOpen: false, step: 'sign-in' });
  useCartStore.setState({ lines: [], unticked: [], voucherCode: undefined, hydrated: false });
});

describe('CartPage', () => {
  it('matches each line total back to the cart by lineKey, not by array position', async () => {
    const lineA = makeLine({ lineKey: 'kA', quantity: 1 });
    const lineB = makeLine({ lineKey: 'kB', quantity: 2 });
    // Response order deliberately differs from the cart's line order, so a
    // positional (index-based) match would attach the wrong total to each line.
    const priced: PricedCart = {
      lines: [
        { lineKey: 'kB', variantId: lineB.variantId, quantity: 2, unitPrice: 125_000, lineTotal: 4_995_000, currency: 'VND' },
        { lineKey: 'kA', variantId: lineA.variantId, quantity: 1, unitPrice: 125_000, lineTotal: 555_000, currency: 'VND' },
      ],
      unavailableLines: [],
      subtotal: 5_550_000, discount: 0, appliedVouchers: [], shipping: 0, total: 5_550_000, currency: 'VND',
    };
    mockedApiRequest.mockResolvedValue({ ok: true, data: priced });
    useCartStore.setState({ lines: [lineA, lineB], hydrated: true });

    await renderCartPage();

    await waitFor(() => expect(screen.getByText('555.000₫')).toBeInTheDocument(), { timeout: 2000 });
    expect(screen.getByText('4.995.000₫')).toBeInTheDocument();
  });

  it('formats in the server’s currency, not a stale one saved on the line (#210)', async () => {
    // A cart persisted before the catalogue moved to VND still says USD on its lines.
    const stale = makeLine({ unitPrice: 25, currency: 'USD' });
    mockedApiRequest.mockResolvedValue({
      ok: true,
      data: {
        lines: [{ lineKey: 'k1', variantId: 'v1', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' }],
        unavailableLines: [],
        subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 0, total: 125_000, currency: 'VND',
      } satisfies PricedCart,
    });
    useCartStore.setState({ lines: [stale], hydrated: true });

    await renderCartPage();

    await waitFor(() => expect(screen.getAllByText('125.000₫').length).toBeGreaterThan(0), { timeout: 2000 });
    expect(screen.queryByText(/US\$|\$/)).toBeNull();
  });

  // ADR-0012 / issue #29. A cart persisted in localStorage outlives a
  // catalogue change, so one stale line used to blank out every total and
  // leave the shopper stuck with no explanation.
  describe('a line the catalogue can no longer price', () => {
    const gone = makeLine({ lineKey: 'kGone', variantId: 'vGone', name: 'Ocean' });
    const kept = makeLine({ lineKey: 'kKept', variantId: 'vKept', name: 'Aqua' });
    const partiallyPriced: PricedCart = {
      lines: [
        { lineKey: 'kKept', variantId: 'vKept', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' },
      ],
      unavailableLines: [{ lineKey: 'kGone', variantId: 'vGone' }],
      subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 0, total: 125_000, currency: 'VND',
    };

    async function renderWithStaleLine() {
      mockedApiRequest.mockResolvedValue({ ok: true, data: partiallyPriced });
      useCartStore.setState({ lines: [kept, gone], hydrated: true });
      await renderCartPage();
      await waitFor(() => expect(screen.getByText('No longer available')).toBeInTheDocument(), { timeout: 2000 });
    }

    it('still shows the rest of the cart its real total', async () => {
      await renderWithStaleLine();
      // The surviving line's total — not the blank '—' the whole cart used
      // to collapse to when one line went missing.
      expect(screen.getAllByText('125.000₫').length).toBeGreaterThan(0);
    });

    it('keeps the stale line visible and removable rather than dropping it', async () => {
      await renderWithStaleLine();
      expect(screen.getByText('Ocean')).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(2);
    });

    it('blocks checkout, naming what has to happen first', async () => {
      await renderWithStaleLine();
      expect(screen.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled();
      expect(screen.getByText('Remove unavailable items to continue.')).toBeInTheDocument();
      expect(screen.getByText('Unavailable items are not included in the total.')).toBeInTheDocument();
    });

    it('does not block checkout when every line prices', async () => {
      mockedApiRequest.mockResolvedValue({
        ok: true,
        data: { ...partiallyPriced, unavailableLines: [] },
      });
      useCartStore.setState({ lines: [kept], hydrated: true });
      await renderCartPage();
      await waitFor(() => expect(screen.getByRole('link', { name: 'Proceed to checkout' })).toBeInTheDocument(), { timeout: 2000 });
      expect(screen.queryByText('No longer available')).not.toBeInTheDocument();
    });
  });

  it('says so when the price request fails, instead of leaving a stale total to read as current', async () => {
    mockedApiRequest.mockResolvedValue({ ok: false, error: { code: 'internal', message: 'boom' } });
    useCartStore.setState({ lines: [makeLine()], hydrated: true });
    await renderCartPage();
    await waitFor(
      () => expect(screen.getByText('We couldn’t update your total. Please try again.')).toBeInTheDocument(),
      { timeout: 2000 },
    );
    expect(screen.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled();
  });

  it('fires view_cart exactly once per cart view, even through a later re-price', async () => {
    const line = makeLine();
    const priced: PricedCart = {
      lines: [{ lineKey: line.lineKey, variantId: line.variantId, quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' }],
      unavailableLines: [],
      subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 0, total: 125_000, currency: 'VND',
    };
    mockedApiRequest.mockResolvedValue({ ok: true, data: priced });
    useCartStore.setState({ lines: [line], hydrated: true });

    await renderCartPage();

    await waitFor(() => expect(track).toHaveBeenCalledTimes(1), { timeout: 2000 });
    expect(track).toHaveBeenCalledWith({
      name: 'view_cart',
      params: { currency: 'VND', value: 125_000, items: expect.any(Array) },
    });

    // A rapid quantity change re-prices the cart. That must not fire a second view_cart.
    const line2 = makeLine({ quantity: 2 });
    const priced2: PricedCart = {
      lines: [{ lineKey: line2.lineKey, variantId: line2.variantId, quantity: 2, unitPrice: 125_000, lineTotal: 250_000, currency: 'VND' }],
      unavailableLines: [],
      subtotal: 250_000, discount: 0, appliedVouchers: [], shipping: 0, total: 250_000, currency: 'VND',
    };
    mockedApiRequest.mockResolvedValue({ ok: true, data: priced2 });
    useCartStore.setState({ lines: [line2] });

    // 250.000₫ shows up in the line item AND the order summary (subtotal + total)
    // once re-priced — wait for at least one occurrence rather than a single unique match.
    await waitFor(() => expect(screen.getAllByText('250.000₫').length).toBeGreaterThan(0), { timeout: 2000 });
    expect(track).toHaveBeenCalledTimes(1);
  });

  it('shows a loading skeleton, not the empty state, before hydration completes', async () => {
    useCartStore.setState({ lines: [], hydrated: false });
    await renderCartPage();
    expect(screen.queryByText('Your cart is empty')).not.toBeInTheDocument();
    expect(document.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
  });

  it('an empty cart points on to the lens listing, and no longer to the scored quiz (#261, spec #365)', async () => {
    useCartStore.setState({ lines: [], hydrated: true });
    await renderCartPage();
    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explore lenses' })).toHaveAttribute('href', '/en/collection/all-lenses');
    expect(document.querySelectorAll('a[href*="/quiz"]')).toHaveLength(0);
  });
});

describe('CartPage — Spend Tier discount (#198)', () => {
  it('shows the 800.000₫ tier as its own row, so the rows add up to the total', async () => {
    // The real pricing: 7 x 125.000 = 875.000 single lenses, over the 800.000 tier.
    realPricing();
    useCartStore.setState({
      lines: [makeLine({ lineKey: 'k', variantId: 'p-aqua-daily-30', quantity: 7, purchaseUnit: 'single', rx: { sph: -2.5 } })],
      hydrated: true,
    });
    await renderCartPage();
    const dict = getDictionary('en');
    const vnd = (n: number) => formatPrice(n, 'VND', 'en');
    const row = (label: string) => screen.getByText(label).parentElement!.lastElementChild!.textContent;

    const priced = await mockPricing.priceCart({ lines: [{ lineKey: 'k', variantId: 'p-aqua-daily-30', quantity: 7, purchaseUnit: 'single', rx: { sph: -2.5 } }] });
    const voucherRow = fill(dict.cart.voucherRow, { code: priced.appliedVouchers[0].code });
    await waitFor(() => expect(screen.getByText(voucherRow)).toBeInTheDocument());
    expect(row(fill(dict.cart.subtotalCount, { count: '7' }))).toBe(vnd(875_000));
    expect(row(voucherRow)).toBe(`-${vnd(priced.discount)}`);
    expect(row(fill(dict.cart.tierDiscount, { threshold: vnd(800_000) }))).toBe(`-${vnd(50_000)}`);
    expect(row(dict.cart.shipping)).toBe(dict.cart.free);
    expect(row(dict.cart.total)).toBe(vnd(875_000 - priced.discount - 50_000));
  });
});

/** The real pricing behind the mocked client, recording each request body. */
function realPricing() {
  const bodies: PriceCartRequest[] = [];
  mockedApiRequest.mockImplementation(async (url, init) => {
    if (url.startsWith('/api/products?')) {
      return { ok: true, data: await mockCatalog.getListing({ ids: new URL(url, 'http://x').searchParams.get('ids')! }) } as never;
    }
    if (url !== '/api/cart/price') return { ok: true, data: [] } as never;
    const body = init!.body as PriceCartRequest;
    bodies.push(body);
    return { ok: true, data: await mockPricing.priceCart(body) } as never;
  });
  return bodies;
}

const lens = (lineKey: string, variantId: string, quantity = 1) =>
  makeLine({ lineKey, variantId, name: lineKey, quantity, purchaseUnit: 'single', rx: { sph: -2.5 } });

describe('CartPage — ticked lines (#202)', () => {
  it('prices only the ticked lines, and re-prices when one is unticked', async () => {
    const bodies = realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30', 2), lens('Hazel', 'p-hazel-monthly-brown-30')], hydrated: true });
    await renderCartPage();
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0].lines.map((l) => l.lineKey)).toEqual(['Aqua', 'Hazel']);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Hazel' }));
    await waitFor(() => expect(bodies.at(-1)!.lines.map((l) => l.lineKey)).toEqual(['Aqua']), { timeout: 2000 });
    // Unticked, not removed.
    expect(useCartStore.getState().lines).toHaveLength(2);
    expect(screen.getByText('Hazel')).toBeInTheDocument();
  });

  it('blocks checkout when nothing is ticked', async () => {
    realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30')], hydrated: true });
    await renderCartPage();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all (1)' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled());
    expect(screen.getByText('Select at least one item to check out.')).toBeInTheDocument();
  });

  it('draws a Gift under the line it comes with, and one tied to no line as its own row (spec #399)', async () => {
    realPricing();
    const { products } = await import('@/content/mock');
    const sixMonth = products.find((p) => p.replacement === 'sixMonth')!;
    useCartStore.setState({
      lines: [makeLine({ lineKey: 'six', productId: sixMonth.id, variantId: sixMonth.variants[0].id, name: sixMonth.name, replacement: 'sixMonth', purchaseUnit: 'single', rx: { sph: -1 } })],
      hydrated: true,
    });
    await renderCartPage();
    const dict = getDictionary('en');
    const name = await screen.findAllByText('Kits Yêu Mắt', {}, { timeout: 2000 });
    // The Gift is inside the line's own block, not a row of its own.
    const underLine = name.find((n) => n.closest('div.border-b')?.contains(screen.getByRole('button', { name: dict.cart.remove })));
    expect(underLine).toBeTruthy();
    expect(within(underLine!.closest('p')!).getByText(dict.cart.giftLabel)).toBeInTheDocument();
  });
});

const AQUA_AND_HAZEL = () => [lens('Aqua', 'p-aqua-daily-30', 2), lens('Hazel', 'p-hazel-monthly-brown-30')];
const pricedFor = (lines: CartLine[]) =>
  mockPricing.priceCart({ lines: lines.map((l) => ({ lineKey: l.lineKey, variantId: l.variantId, purchaseUnit: l.purchaseUnit, rx: l.rx, quantity: l.quantity })) });

describe('CartPage — the "Mã giảm giá" card (#402)', () => {
  it.each(locales)('is titled, lists the usable vouchers as one radio group in the response\'s order, and offers a sideways row, in %s', async (locale) => {
    realPricing();
    const lines = AQUA_AND_HAZEL();
    useCartStore.setState({ lines, hydrated: true });
    await renderCartPage(locale);
    const dict = getDictionary(locale);
    const priced = await pricedFor(lines);
    const usable = priced.vouchers!.filter((v) => v.usable !== false);
    // A voucher below its minimum is in the response but not drawn in the row.
    expect(usable.length).toBeLessThan(priced.vouchers!.length);
    const group = await screen.findByRole('radiogroup', { name: dict.cart.voucher.list }, { timeout: 2000 });
    expect(within(group).getAllByRole('radio').map((r) => r.getAttribute('aria-labelledby')).map((id) => document.getElementById(id!)!.textContent))
      .toEqual(usable.map((v) => v.title));
    expect(screen.getByRole('heading', { name: dict.cart.voucher.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: dict.cart.voucher.viewAll })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: priced.appliedVouchers[0].title })).toBeChecked();
  });

  it('picks a ticket and prices with its code; the best voucher is checked until then, and there is no "no voucher" choice', async () => {
    const bodies = realPricing();
    const lines = AQUA_AND_HAZEL();
    useCartStore.setState({ lines, hydrated: true });
    await renderCartPage();
    const priced = await pricedFor(lines);
    const best = await screen.findByRole('radio', { name: priced.appliedVouchers[0].title }, { timeout: 2000 });
    expect(best).toBeChecked();
    expect(bodies[0].voucherCode).toBeUndefined();
    const other = priced.vouchers!.find((v) => v.code === 'NEW30')!;

    fireEvent.click(screen.getByRole('radio', { name: other.title }));
    await waitFor(() => expect(screen.getByRole('radio', { name: other.title })).toBeChecked(), { timeout: 2000 });
    expect(bodies.at(-1)!.voucherCode).toBe('NEW30');
    expect(useCartStore.getState().voucherCode).toBe('NEW30');
    expect(screen.getByText('Voucher NEW30').parentElement!.lastElementChild!.textContent).toBe('-30.000₫');
  });

  it('prices with a pick kept on the device, and its radio is the filled one', async () => {
    const bodies = realPricing();
    const lines = AQUA_AND_HAZEL();
    useCartStore.setState({ lines, hydrated: true, voucherCode: 'NEW30' });
    await renderCartPage();
    expect(await screen.findByRole('radio', { name: 'Giảm 30K đơn đầu tiên' }, { timeout: 2000 })).toBeChecked();
    expect(bodies[0].voucherCode).toBe('NEW30');
  });

  it('keeps "Áp dụng" off while the box is empty, applies a typed code, and a refused one shows its reason and is cleared from the pick', async () => {
    const bodies = realPricing();
    const lines = AQUA_AND_HAZEL();
    useCartStore.setState({ lines, hydrated: true });
    await renderCartPage();
    const priced = await pricedFor(lines);
    const field = await screen.findByPlaceholderText('Enter a voucher code');
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();

    fireEvent.change(field, { target: { value: 'MEMBER20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByRole('alert', {}, { timeout: 2000 })).toHaveTextContent('Code MEMBER20 is for members. Sign in to use it.');
    // The slot is cleared, so the best voucher applies from then on; the reason stays until the shopper types or picks.
    await waitFor(() => expect(useCartStore.getState().voucherCode).toBeUndefined());
    await waitFor(() => expect(bodies.at(-1)!.voucherCode).toBeUndefined(), { timeout: 2000 });
    expect(screen.getByRole('radio', { name: priced.appliedVouchers[0].title })).toBeChecked();
    expect(screen.getByRole('alert')).toHaveTextContent('MEMBER20');

    fireEvent.change(field, { target: { value: 'MEMBER2' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('clears a stored pick the backend refuses (outgrown or expired)', async () => {
    realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30')], hydrated: true, voucherCode: 'BIGSPEND' });
    await renderCartPage();
    expect(await screen.findByRole('alert', {}, { timeout: 2000 })).toBeInTheDocument();
    await waitFor(() => expect(useCartStore.getState().voucherCode).toBeUndefined());
  });

  it('shows "Điều kiện" with the voucher\'s title and terms, and closes', async () => {
    realPricing();
    const lines = AQUA_AND_HAZEL();
    useCartStore.setState({ lines, hydrated: true });
    await renderCartPage();
    const priced = await pricedFor(lines);
    const first = priced.vouchers!.find((v) => v.usable !== false)!;
    const [button] = await screen.findAllByRole('button', { name: 'Conditions' }, { timeout: 2000 });
    fireEvent.click(button);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(first.title)).toBeInTheDocument();
    expect(within(dialog).getByText(first.description)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each(locales)('draws the Freeship bar from the response\'s figures while free shipping is not reached, and not once it is, in %s', async (locale) => {
    realPricing();
    const dict = getDictionary(locale);
    const small = [lens('Aqua', 'p-aqua-daily-30')];
    useCartStore.setState({ lines: small, hydrated: true });
    const { unmount } = await renderCartPage(locale);
    const priced = await pricedFor(small);
    const { threshold, missing } = priced.freeShipping!;
    const bar = await screen.findByRole('progressbar', { name: dict.freeship.progress }, { timeout: 2000 });
    expect(bar).toHaveAttribute('aria-valuenow', String(Math.round(((threshold - missing) / threshold) * 100)));
    expect(screen.getByText(fill(dict.freeship.remaining, { amount: formatPrice(missing, 'VND', locale) }))).toBeInTheDocument();
    expect(screen.getByText(formatPrice(threshold, 'VND', locale))).toBeInTheDocument();
    unmount();

    const big = AQUA_AND_HAZEL();
    useCartStore.setState({ lines: big, hydrated: true });
    await renderCartPage(locale);
    await screen.findByRole('radiogroup', {}, { timeout: 2000 });
    expect(screen.queryByRole('progressbar', { name: dict.freeship.progress })).not.toBeInTheDocument();
  });

  it('leaves out the multi-tier Spend Tier bar', async () => {
    realPricing();
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    await renderCartPage();
    await screen.findByRole('radiogroup', {}, { timeout: 2000 });
    expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
  });

  it('leaves the row out with no voucher, and the code box stays', async () => {
    mockedApiRequest.mockImplementation(async (url) => (url.startsWith('/api/products?')
      ? { ok: false, error: { code: 'internal', message: 'x' } }
      : { ok: true, data: { lines: [], unavailableLines: [], subtotal: 0, discount: 0, appliedVouchers: [], vouchers: [], shipping: 0, total: 0 } satisfies PricedCart }) as never);
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30')], hydrated: true });
    await renderCartPage();
    expect(await screen.findByPlaceholderText('Enter a voucher code')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it.each(locales)('offers a guest the sign-in banner, opens the pop-up over the cart and shows a member none, in %s', async (locale) => {
    realPricing();
    const dict = getDictionary(locale);
    useSessionStore.setState({ status: 'anonymous' });
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    const { unmount } = await renderCartPage(locale);
    expect(screen.getByText(dict.signInBanner.title)).toBeInTheDocument();
    expect(screen.getByText(dict.signInBanner.body)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: dict.signInBanner.action }));
    expect(await authDialog()).toHaveAccessibleName(dict.auth.signInTitle);
    unmount();

    useAuthStore.setState({ isOpen: false, step: 'sign-in' });
    useSessionStore.setState({ status: 'authenticated' });
    await renderCartPage(locale);
    expect(screen.queryByText(dict.signInBanner.title)).not.toBeInTheDocument();
  });

  it('prices again after signing in', async () => {
    const bodies = realPricing();
    useSessionStore.setState({ status: 'anonymous' });
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    await renderCartPage();
    await waitFor(() => expect(bodies).toHaveLength(1));
    act(() => useSessionStore.setState({ status: 'authenticated' }));
    await waitFor(() => expect(bodies).toHaveLength(2));
  });
});

describe('CartPage — Loyalty (#204)', () => {
  it('tells a guest what signing in would let them spend and earn, and opens sign-in over the cart', async () => {
    realPricing();
    useSessionStore.setState({ status: 'anonymous' });
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30', 2), lens('Hazel', 'p-hazel-monthly-brown-30')], hydrated: true });
    await renderCartPage();
    // 350.000 subtotal: 10% = 350 points; 275.000 paid after SAVE15 earns 27.
    const prompt = await screen.findByRole('button', { name: 'Sign in to use 350 points & earn 27 more' }, { timeout: 2000 });
    fireEvent.click(prompt);
    expect(await authDialog()).toHaveAccessibleName(getDictionary('en').auth.signInTitle);
  });

  it('leaves the cart as it was when the pop-up closes', async () => {
    realPricing();
    useSessionStore.setState({ status: 'anonymous' });
    const lines = [lens('Aqua', 'p-aqua-daily-30', 2), lens('Hazel', 'p-hazel-monthly-brown-30')];
    useCartStore.setState({ lines, unticked: ['Hazel'], hydrated: true });
    await renderCartPage();
    fireEvent.click(await screen.findByRole('button', { name: /^Sign in to use/ }, { timeout: 2000 }));
    fireEvent.click(within(await authDialog()).getByRole('button', { name: getDictionary('en').common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(push).not.toHaveBeenCalled();
    expect(useCartStore.getState()).toMatchObject({ lines, unticked: ['Hazel'] });
    expect(screen.getByRole('checkbox', { name: /Hazel/ })).not.toBeChecked();
  });
});

describe('CartPage — the list (spec #399)', () => {
  const dict = getDictionary('en');

  it('titles the page with every unit and offers neither "Tiếp tục mua sắm" nor "move to Yêu thích"', async () => {
    realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30', 2), lens('Hazel', 'p-hazel-monthly-brown-30', 3)], hydrated: true });
    await renderCartPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(fill(dict.cart.titleCount, { count: '5' }));
    expect(screen.getByText(fill(dict.cart.selectAll, { count: '2' }))).toBeInTheDocument();
    expect(screen.queryByText(/Continue shopping|Shop more|Favorites/)).not.toBeInTheDocument();
    expect(document.querySelectorAll('a[href="/en"]')).toHaveLength(0);
  });

  it('"Xoá tất cả" empties the cart at once and sends one remove_from_cart with every line', async () => {
    realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30', 2), lens('Hazel', 'p-hazel-monthly-brown-30')], hydrated: true });
    await renderCartPage();
    fireEvent.click(screen.getByRole('button', { name: dict.cart.removeAll }));
    expect(useCartStore.getState().lines).toEqual([]);
    const removes = track.mock.calls.filter(([e]) => e.name === 'remove_from_cart');
    expect(removes).toHaveLength(1);
    expect(removes[0][0].params.items).toHaveLength(2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('"Xoá" on a line removes it at once and sends its remove_from_cart', async () => {
    realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30'), lens('Hazel', 'p-hazel-monthly-brown-30')], hydrated: true });
    await renderCartPage();
    fireEvent.click(screen.getAllByRole('button', { name: dict.cart.remove })[0]);
    expect(useCartStore.getState().lines.map((l) => l.lineKey)).toEqual(['Hazel']);
    expect(track.mock.calls.filter(([e]) => e.name === 'remove_from_cart')).toHaveLength(1);
  });

  it('minus at quantity 1 removes the line, through the stepper', async () => {
    realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30'), lens('Hazel', 'p-hazel-monthly-brown-30')], hydrated: true });
    await renderCartPage();
    fireEvent.click(screen.getAllByRole('button', { name: dict.common.decreaseQty })[0]);
    expect(useCartStore.getState().lines.map((l) => l.lineKey)).toEqual(['Hazel']);
  });

  it('shows the pill and the line total from the response, and "—" for an unticked line', async () => {
    realPricing();
    const sand = makeLine({ lineKey: 'sand', productId: 'p-sandkiss', variantId: 'p-sandkiss-brown', name: 'Sandkiss', purchaseUnit: 'single', rx: { sph: -2.5 } });
    const aqua = lens('Aqua', 'p-aqua-daily-30');
    useCartStore.setState({ lines: [sand, aqua], unticked: ['Aqua'], hydrated: true });
    await renderCartPage();
    expect(await screen.findByText('-28%', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(screen.getAllByText('95.000₫').length).toBeGreaterThan(0);
    // The unticked line carries no price and no pill.
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^-\d+%$/)).toHaveLength(1);
  });

  describe('the power selects', () => {
    const aquaLine = () => makeLine({ lineKey: 'aq', productId: 'p-aqua-daily', variantId: 'p-aqua-daily-30', name: 'Aqua', purchaseUnit: 'single', rx: { sph: -2.5 } });

    it('offer the lens powers from GET /api/products?ids=, with the unavailable ones disabled', async () => {
      realPricing();
      const read = await mockCatalog.getListing({ ids: 'p-aqua-daily' });
      const powers = read!.products[0].powers;
      useCartStore.setState({ lines: [aquaLine()], hydrated: true });
      await renderCartPage();
      const select = screen.getByRole('combobox', { name: dict.rx.power });
      await waitFor(() => expect(select).toBeEnabled(), { timeout: 2000 });
      expect(mockedApiRequest).toHaveBeenCalledWith('/api/products?ids=p-aqua-daily');
      fireEvent.click(select);
      const options = await screen.findAllByRole('option');
      // The line's own power is listed even if the read does not list it.
      expect(powers.length).toBeGreaterThan(0);
      for (const power of powers) {
        const option = options.find((o) => o.textContent === String(Math.abs(power.sph)))!;
        expect(option, String(power.sph)).toBeTruthy();
        if (!power.available) expect(option).toHaveAttribute('aria-disabled', 'true');
      }
    });

    it('changing one re-keys the line and keeps its quantity', async () => {
      realPricing();
      useCartStore.setState({ lines: [{ ...aquaLine(), quantity: 3 }], hydrated: true });
      await renderCartPage();
      const select = screen.getByRole('combobox', { name: dict.rx.power });
      await waitFor(() => expect(select).toBeEnabled(), { timeout: 2000 });
      await userEvent.click(select);
      const read = await mockCatalog.getListing({ ids: 'p-aqua-daily' });
      const other = read!.products[0].powers.find((p) => p.available && p.sph !== -2.5 && p.sph !== 0)!;
      await userEvent.click(await screen.findByRole('option', { name: String(Math.abs(other.sph)) }));
      const [line] = useCartStore.getState().lines;
      expect(line).toMatchObject({ quantity: 3, rx: { sph: other.sph } });
      expect(line.lineKey).not.toBe('aq');
    });

    it('stay disabled on the current power, with one notice, when the read fails; the line still works', async () => {
      mockedApiRequest.mockImplementation(async (url) => (
        url.startsWith('/api/products?') ? { ok: false, error: { code: 'internal', message: 'boom' } } : { ok: true, data: await mockPricing.priceCart({ lines: [{ lineKey: 'aq', variantId: 'p-aqua-daily-30', purchaseUnit: 'single', rx: { sph: -2.5 }, quantity: 1 }] }) }
      ) as never);
      useCartStore.setState({ lines: [aquaLine()], hydrated: true });
      await renderCartPage();
      expect(await screen.findByText(dict.cart.powersFailed)).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: dict.rx.power })).toBeDisabled();
      expect(screen.getByRole('combobox', { name: dict.rx.power })).toHaveTextContent('2.5');
      fireEvent.click(screen.getByRole('button', { name: dict.common.increaseQty }));
      expect(useCartStore.getState().lines[0].quantity).toBe(2);
    });

    it('are disabled while the read is pending, with no notice', async () => {
      mockedApiRequest.mockImplementation((url) => (url.startsWith('/api/products?') ? new Promise(() => {}) : Promise.resolve({ ok: false, error: { code: 'internal', message: 'x' } })) as never);
      useCartStore.setState({ lines: [aquaLine()], hydrated: true });
      await renderCartPage();
      expect(screen.getByRole('combobox', { name: dict.rx.power })).toBeDisabled();
      expect(screen.queryByText(dict.cart.powersFailed)).not.toBeInTheDocument();
    });
  });
});

describe('CartPage — the mobile voucher pop-up (#404)', () => {
  const open = async (locale: Locale) => {
    realPricing();
    const lines = AQUA_AND_HAZEL();
    useCartStore.setState({ lines, hydrated: true });
    await renderCartPage(locale);
    const priced = await pricedFor(lines);
    await userEvent.click(await screen.findByRole('button', { name: getDictionary(locale).cart.voucher.viewAll }, { timeout: 2000 }));
    return { priced, dialog: await screen.findByRole('dialog'), dict: getDictionary(locale) };
  };

  it.each(locales)('opens from "Xem tất cả" with the code box, the guest banner and every voucher in the response\'s order, greyed ones disabled, in %s', async (locale) => {
    atWidth(false);
    useSessionStore.setState({ status: 'anonymous' } as never);
    const { priced, dialog, dict } = await open(locale);
    expect(within(dialog).getByRole('heading', { name: dict.cart.voucher.title })).toBeInTheDocument();
    expect(within(dialog).getByLabelText(dict.cart.voucher.label)).toBeInTheDocument();
    expect(within(dialog).getByText(dict.signInBanner.title)).toBeInTheDocument();
    expect(within(dialog).getByText(dict.cart.voucher.popupList)).toBeInTheDocument();
    const radios = within(dialog).getAllByRole('radio');
    expect(radios.map((r) => document.getElementById(r.getAttribute('aria-labelledby')!)!.textContent)).toEqual(priced.vouchers!.map((v) => v.title));
    priced.vouchers!.forEach((v, i) => expect(radios[i]).toHaveProperty('disabled', v.usable === false));
    const first = priced.vouchers![0];
    expect(within(dialog).getAllByText(fill(dict.voucherTicket.expiresAt, { time: formatTime(first.expiresAt, locale, 'Asia/Ho_Chi_Minh'), date: formatDate(first.expiresAt) }))).not.toHaveLength(0);
  });

  it.each(locales)('shows "Mua thêm … để sử dụng mã cuối" only when the last ticket is greyed with an amount missing, in %s', async (locale) => {
    atWidth(false);
    const { priced, dialog, dict } = await open(locale);
    const last = priced.vouchers!.at(-1)!;
    const text = last.usable === false && last.missing ? fill(dict.cart.voucher.lastMissing, { amount: formatPrice(last.missing, 'VND', locale) }) : undefined;
    expect(text, 'the mock cart must end with a greyed voucher').toBeDefined();
    expect(within(dialog).getByText(text!)).toBeInTheDocument();
  });

  it('picks at once, stays open, and the card shows the same pick', async () => {
    atWidth(false);
    const bodies = realPricing();
    const lines = AQUA_AND_HAZEL();
    useCartStore.setState({ lines, hydrated: true });
    await renderCartPage();
    const dict = getDictionary('en');
    const priced = await pricedFor(lines);
    const other = priced.vouchers!.find((v) => v.code === 'NEW30')!;
    await userEvent.click(await screen.findByRole('button', { name: dict.cart.voucher.viewAll }, { timeout: 2000 }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('radio', { name: other.title }));
    await waitFor(() => expect(bodies.at(-1)!.voucherCode).toBe('NEW30'), { timeout: 2000 });
    expect(screen.getByRole('dialog')).toBe(dialog);
    await waitFor(() => expect(within(dialog).getByRole('radio', { name: other.title })).toBeChecked());
    // The card behind the pop-up is hidden from the accessibility tree while it is modal.
    const card = screen.getAllByRole('radiogroup', { name: dict.cart.voucher.list, hidden: true }).find((g) => !dialog.contains(g))!;
    expect(within(card).getByRole('radio', { name: other.title, hidden: true })).toBeChecked();
  });

  it('shows a refusal once for both: typing in the card clears it in the pop-up', async () => {
    atWidth(false);
    realPricing();
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    await renderCartPage();
    const dict = getDictionary('en');
    const cardBox = await screen.findByLabelText(dict.cart.voucher.label, undefined, { timeout: 2000 });
    await userEvent.type(cardBox, 'EXPIRED50{Enter}');
    expect(await screen.findByRole('alert', undefined, { timeout: 2000 })).toBeInTheDocument();
    await userEvent.type(cardBox, 'x');
    await userEvent.click(screen.getByRole('button', { name: dict.cart.voucher.viewAll }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('applies a typed code at once from the pop-up and shows a refusal in it', async () => {
    atWidth(false);
    const bodies = realPricing();
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    await renderCartPage();
    const dict = getDictionary('en');
    await userEvent.click(await screen.findByRole('button', { name: dict.cart.voucher.viewAll }, { timeout: 2000 }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(dict.cart.voucher.label), 'EXPIRED50');
    await userEvent.click(within(dialog).getByRole('button', { name: dict.cart.voucher.apply }));
    await waitFor(() => expect(bodies.at(-1)!.voucherCode).toBe('EXPIRED50'), { timeout: 2000 });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(fill(dict.cart.voucher.errors.expired, { code: 'EXPIRED50' }));
  });

  it('closes when the window reaches the desktop breakpoint', async () => {
    atWidth(false);
    realPricing();
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    const { rerender } = await renderCartPage();
    await userEvent.click(await screen.findByRole('button', { name: getDictionary('en').cart.voucher.viewAll }, { timeout: 2000 }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    vi.restoreAllMocks();
    atWidth(true);
    // jsdom fires no media-query change event: a re-render reads the new width.
    rerender(<Suspense fallback={null}><CartView locale="en" dict={getDictionary('en')} /><AuthPopupMount locale="en" /></Suspense>);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

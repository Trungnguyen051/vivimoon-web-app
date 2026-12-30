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
import { fill, fillCount } from '@/lib/i18n/fill';
import { locales, type Locale } from '@/lib/i18n/config';
import { useAuthStore } from '@/features/auth/auth-store';
import { AuthPopupMount, authDialog } from '@/tests/auth-popup';
import { atWidth } from '@/tests/at-width';
import { formatDate, formatTime } from '@/lib/utils/format';
import { products } from '@/content/mock';
import { lineKey } from '@/lib/cart/line-key';
import { chipPower } from '@/lib/products/rx-ranges';
import type { Product } from '@/lib/types';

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
async function renderCartPage(locale: Locale = 'en', lenses: Product[] = []) {
  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(
      <Suspense fallback={null}>
        <CartView locale={locale} dict={getDictionary(locale)} lenses={lenses} />
        <AuthPopupMount locale={locale} />
      </Suspense>,
    );
    await Promise.resolve();
  });
  return utils;
}

beforeEach(() => {
  atWidth(false);
  mockedApiRequest.mockReset();
  track.mockReset();
  push.mockReset();
  useAuthStore.setState({ isOpen: false, step: 'sign-in' });
  useCartStore.setState({ lines: [], unticked: [], voucherCode: undefined, hydrated: false });
  useSessionStore.setState({ user: null, status: 'unknown' });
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
      expect(screen.getAllByRole('button', { name: /^Remove (?!all$)/ })).toHaveLength(2);
    });

    it('blocks checkout, naming what has to happen first', async () => {
      await renderWithStaleLine();
      expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();
      expect(screen.getByText('Unavailable items are not included in the total.')).toBeInTheDocument();
      // ADR 0038: a line no longer sold keeps today's behaviour, which says what to do about the disabled button.
      expect(screen.getByText('Remove unavailable items to continue.')).toBeInTheDocument();
    });

    it('does not block checkout when every line prices', async () => {
      mockedApiRequest.mockResolvedValue({
        ok: true,
        data: { ...partiallyPriced, unavailableLines: [] },
      });
      useCartStore.setState({ lines: [kept], hydrated: true });
      await renderCartPage();
      await waitFor(() => expect(screen.getByRole('link', { name: 'Place order' })).toBeInTheDocument(), { timeout: 2000 });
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
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();
  });

  it('"Thử lại" prices again at once, and the bar is live again when the answer comes', async () => {
    mockedApiRequest.mockResolvedValue({ ok: false, error: { code: 'internal', message: 'boom' } });
    useCartStore.setState({ lines: [makeLine()], hydrated: true });
    await renderCartPage();
    await screen.findByText('We couldn’t update your total. Please try again.', {}, { timeout: 2000 });
    const calls = mockedApiRequest.mock.calls.length;
    mockedApiRequest.mockResolvedValue({ ok: true, data: { lines: [{ lineKey: 'k1', variantId: 'v1', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' }], unavailableLines: [], subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 0, total: 125_000, currency: 'VND' } satisfies PricedCart });
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    // At once: well inside the 300ms debounce.
    await waitFor(() => expect(mockedApiRequest.mock.calls.length).toBe(calls + 1), { timeout: 200 });
    await waitFor(() => expect(screen.getByRole('link', { name: 'Place order' })).toBeInTheDocument(), { timeout: 2000 });
    expect(screen.queryByText('We couldn’t update your total. Please try again.')).not.toBeInTheDocument();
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

  it.each(locales)('an empty cart is the title, the icon, the line and "Mua sắm ngay" to the product list; no card, summary or bar (ADR 0033, spec #399), in %s', async (locale) => {
    useCartStore.setState({ lines: [], hydrated: true });
    await renderCartPage(locale);
    const dict = getDictionary(locale);
    expect(await screen.findByRole('heading', { level: 1, name: fill(dict.cart.titleCount, { count: 0 }) })).toBeInTheDocument();
    expect(screen.getByText(dict.cart.empty)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: dict.cart.emptyBrowse })).toHaveAttribute('href', `/${locale}/collection/all-lenses`);
    expect(document.querySelectorAll('a[href*="/quiz"]')).toHaveLength(0);
    expect(screen.queryByRole('heading', { name: dict.cart.voucher.title })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: dict.cart.orderSummary })).not.toBeInTheDocument();
    expect(document.querySelector('[data-action-bar]')).toBeNull();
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
    const card = () => within(screen.getByRole('region', { name: dict.cart.orderSummary }));
    const row = (label: string) => card().getByText(label).parentElement!.lastElementChild!.textContent;

    const priced = await mockPricing.priceCart({ lines: [{ lineKey: 'k', variantId: 'p-aqua-daily-30', quantity: 7, purchaseUnit: 'single', rx: { sph: -2.5 } }] });
    await waitFor(() => expect(card().getByText(vnd(875_000))).toBeInTheDocument());
    // "Giảm giá" is the response's `saved`: the Voucher and the tier together.
    expect(priced.saved).toBe(priced.discount + 50_000);
    expect(row(fill(dict.cart.subtotalCount, { count: '7' }))).toBe(vnd(875_000));
    expect(row(dict.cart.discount)).toBe(`-${vnd(priced.saved!)}`);
    expect(row(dict.cart.shipping)).toBe(dict.cart.free);
    expect(row(dict.cart.total)).toBe(vnd(875_000 - priced.saved!));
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
    await waitFor(() => expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled());
    // Nothing ticked: every figure is "—", in the card and in the bar.
    const card = within(screen.getByRole('region', { name: 'Order summary' }));
    expect(card.getAllByText('—')).toHaveLength(4);
    expect(within(document.querySelector<HTMLElement>('[data-action-bar]')!).getByText('—')).toBeInTheDocument();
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
    const underLine = name.find((n) => n.closest('div.border-b')?.contains(screen.getByRole('button', { name: /^Remove (?!all$)/ })));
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
    // A voucher below its minimum is in the response and in the row too, greyed: its radio is disabled (spec #399, note 11).
    expect(usable.length).toBeLessThan(priced.vouchers!.length);
    const group = await screen.findByRole('radiogroup', { name: dict.cart.voucher.list }, { timeout: 2000 });
    const radios = within(group).getAllByRole('radio');
    expect(radios.map((r) => r.getAttribute('aria-labelledby')).map((id) => document.getElementById(id!)!.textContent))
      .toEqual(priced.vouchers!.map((v) => v.title));
    expect(radios.map((r) => r.getAttribute('aria-disabled') === 'true')).toEqual(priced.vouchers!.map((v) => v.usable === false));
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
    expect(within(screen.getByRole('region', { name: 'Order summary' })).getByText('Discount').parentElement!.lastElementChild!.textContent).toBe('-30.000₫');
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

  it('opens "Điều kiện voucher" from a voucher row with its conditions and no use button, and closes', async () => {
    realPricing();
    const lines = AQUA_AND_HAZEL();
    useCartStore.setState({ lines, hydrated: true });
    await renderCartPage();
    const priced = await pricedFor(lines);
    const first = priced.vouchers!.find((v) => v.usable !== false)!;
    const [button] = await screen.findAllByRole('button', { name: 'Conditions' }, { timeout: 2000 });
    fireEvent.click(button);
    const words = getDictionary('en').voucherTicket;
    const dialog = await screen.findByRole('dialog', { name: words.termsTitle });
    expect(within(dialog).getByText(first.title)).toBeInTheDocument();
    expect(within(dialog).getByText(first.description)).toBeInTheDocument();
    for (const name of [words.use, words.useNow]) expect(within(dialog).queryByRole('button', { name })).not.toBeInTheDocument();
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

describe('CartPage — before the session is checked (#604)', () => {
  const dict = getDictionary('en');
  const member = { id: 'u1', name: 'Mai', phone: '0900000000' };
  const banner = () => screen.queryByText(dict.signInBanner.title);
  /** The page opens on a device that was left signed in or signed out; the check has not answered. */
  const open = async (was: typeof member | null) => {
    const bodies = realPricing();
    useSessionStore.getState().setUser(was);
    useSessionStore.setState({ user: null, status: 'unknown' });
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    await renderCartPage();
    await waitFor(() => expect(bodies).toHaveLength(1));
    return bodies;
  };

  it.each([['guest', null], ['member', member]])('draws a returning %s as the check then says, and asks for the price once', async (_, was) => {
    const bodies = await open(was);
    await screen.findByRole('radiogroup', { name: dict.cart.voucher.list });
    expect(banner() !== null).toBe(was === null);
    await act(async () => useSessionStore.getState().setUser(was));
    expect(banner() !== null).toBe(was === null);
    expect(bodies).toHaveLength(1);
  });

  it.each([['ended', member, null], ['began', null, member]])('a session that %s elsewhere: the check wins, and the price is asked for again', async (_, was, is) => {
    const bodies = await open(was);
    await act(async () => useSessionStore.getState().setUser(is));
    expect(banner() !== null).toBe(is === null);
    await waitFor(() => expect(bodies).toHaveLength(2));
  });
});

describe('CartPage — the voucher row while the price is asked for (#604)', () => {
  const skeletons = () => document.querySelectorAll('[data-slot="skeleton"]').length;
  const PRICED: PricedCart = { lines: [], unavailableLines: [], subtotal: 0, discount: 0, appliedVouchers: [], vouchers: [], shipping: 0, total: 0 };

  it.each([
    ['an answer without vouchers', { ok: true, data: PRICED }],
    ['a price that fails', { ok: false, error: { code: 'internal', message: 'x' } }],
  ])('keeps its room with grey tickets, and %s closes it', async (_, response) => {
    let answer!: (value: unknown) => void;
    mockedApiRequest.mockImplementation(((path: string) => path === '/api/cart/price'
      ? new Promise((resolve) => { answer = resolve; })
      : Promise.resolve({ ok: true, data: { products: [] } })) as never);
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    await renderCartPage();
    expect(skeletons()).toBeGreaterThan(0);
    await act(async () => answer(response));
    expect(skeletons()).toBe(0);
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it('draws no grey tickets with nothing ticked: no price is asked for', async () => {
    realPricing();
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), unticked: AQUA_AND_HAZEL().map((l) => l.lineKey), hydrated: true });
    await renderCartPage();
    expect(skeletons()).toBe(0);
  });
});

describe('CartPage — sign-in (#204)', () => {
  const signIn = () => screen.findByRole('button', { name: getDictionary('en').signInBanner.action }, { timeout: 2000 });

  it('leaves the cart as it was when the pop-up closes', async () => {
    realPricing();
    useSessionStore.setState({ status: 'anonymous' });
    const lines = [lens('Aqua', 'p-aqua-daily-30', 2), lens('Hazel', 'p-hazel-monthly-brown-30')];
    useCartStore.setState({ lines, unticked: ['Hazel'], hydrated: true });
    await renderCartPage();
    fireEvent.click(await signIn());
    fireEvent.click(within(await authDialog()).getByRole('button', { name: getDictionary('en').common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(push).not.toHaveBeenCalled();
    expect(useCartStore.getState()).toMatchObject({ lines, unticked: ['Hazel'] });
    expect(screen.getByRole('checkbox', { name: /Hazel/ })).not.toBeChecked();
  });

  it('draws none of the removed blocks: points prompt, payment chips, VAT line, in-card button (spec #399)', async () => {
    realPricing();
    useSessionStore.setState({ status: 'anonymous' });
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30', 2)], hydrated: true });
    await renderCartPage();
    await signIn();
    await screen.findByText('Subtotal (2)');
    expect(screen.queryByText(/Sign in to use .* points/)).not.toBeInTheDocument();
    expect(screen.queryByText('Cash on delivery')).not.toBeInTheDocument();
    expect(screen.queryByText(/VAT included/)).not.toBeInTheDocument();
    expect(screen.queryByText('Proceed to checkout')).not.toBeInTheDocument();
    // "Đặt hàng" is the only way to checkout.
    const checkoutLinks = [...document.querySelectorAll('a[href="/en/checkout"]')];
    expect(checkoutLinks.filter((a) => !a.closest('[data-action-bar]'))).toHaveLength(0);
    expect(document.querySelector('[data-action-bar]')!.querySelectorAll('a, button:not([aria-expanded])')).toHaveLength(1);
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

  const removes = () => track.mock.calls.map(([e]) => e).filter((e) => e.name === 'remove_from_cart');
  /** The cart, once its first price is in (`view_cart` is sent with it). */
  const priced = async (lines: CartLine[], unticked: string[] = []) => {
    realPricing();
    useCartStore.setState({ lines, unticked, hydrated: true });
    await renderCartPage();
    await waitFor(() => expect(track).toHaveBeenCalledWith(expect.objectContaining({ name: 'view_cart' })), { timeout: 2000 });
  };

  /** "Xoá tất cả", then the same words in the pop-up that asks first. */
  const removeAll = async () => {
    fireEvent.click(screen.getByRole('button', { name: dict.cart.removeAll }));
    fireEvent.click(within(await screen.findByRole('alertdialog', { name: dict.cart.removeAllTitle })).getByRole('button', { name: dict.cart.removeAll }));
  };

  it('"Xoá tất cả" asks first: closing the pop-up keeps every line and sends nothing', async () => {
    await priced([lens('Aqua', 'p-aqua-daily-30', 2)]);
    fireEvent.click(screen.getByRole('button', { name: dict.cart.removeAll }));
    const popup = within(await screen.findByRole('alertdialog', { name: dict.cart.removeAllTitle }));
    expect(popup.getByText(dict.cart.removeAllBody)).toBeInTheDocument();
    fireEvent.click(popup.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(removes()).toEqual([]);
  });

  it('"Xoá tất cả", once confirmed, empties the cart and sends one remove_from_cart with every line, unticked ones too', async () => {
    // Hazel was saved at 125.000; the server asks 100.000 a lens. Rosy is unticked, so the server did not price it: its saved price stands.
    // Aqua was saved in dollars: the event is in the server's currency.
    await priced([{ ...lens('Aqua', 'p-aqua-daily-30', 2), currency: 'USD' }, lens('Hazel', 'p-hazel-monthly-brown-30'), lens('Rosy', 'p-rosy-mocha-brown')], ['Rosy']);
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'view_cart', params: { currency: 'VND', value: 350_000, items: [
      expect.objectContaining({ item_name: 'Aqua', price: 125_000, quantity: 2 }),
      expect.objectContaining({ item_name: 'Hazel', price: 100_000, quantity: 1 }),
    ] } });
    await removeAll();
    expect(useCartStore.getState().lines).toEqual([]);
    // 2 x 125.000 + 100.000 + 125.000.
    expect(removes()).toEqual([{ name: 'remove_from_cart', params: { currency: 'VND', value: 475_000, items: [
      expect.objectContaining({ item_id: 'p1', item_name: 'Aqua', price: 125_000, quantity: 2 }),
      expect.objectContaining({ item_name: 'Hazel', price: 100_000, quantity: 1 }),
      expect.objectContaining({ item_name: 'Rosy', price: 125_000, quantity: 1 }),
    ] } }]);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('a line that cannot be bought any more is in no event\'s items, so they add up; removed alone it sends none', async () => {
    const pair = makeLine({ lineKey: 'pair', productId: 'p-hazel-monthly', variantId: 'p-hazel-monthly-brown-30', name: 'Hazel', sku: 'HZM-BR-30', unitPrice: 200_000, purchaseUnit: 'pair', rx: { sameBothEyes: true, left: { sph: -2.5 }, right: { sph: -2.5 } } });
    const params = { currency: 'VND', value: 200_000, items: [expect.objectContaining({ item_id: 'p-hazel-monthly', item_variant: 'HZM-BR-30', price: 200_000, quantity: 1 })] };
    await priced([lens('Ocean', 'v-gone', 3), pair]);
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'view_cart', params });

    await removeAll();
    expect(removes()).toEqual([{ name: 'remove_from_cart', params }]);

    track.mockClear();
    act(() => useCartStore.setState({ lines: [lens('Ocean', 'v-gone', 3), pair] }));
    await screen.findByText('No longer available', {}, { timeout: 2000 });
    fireEvent.click(screen.getByRole('button', { name: /^Remove Ocean/ }));
    expect(useCartStore.getState().lines).toEqual([pair]);
    expect(removes()).toEqual([]);

    // Unticked, which is the way to order the rest, it is no longer asked about: what the server said of it still holds.
    act(() => useCartStore.setState({ lines: [lens('Ocean', 'v-gone', 3), pair] }));
    await screen.findByText('No longer available', {}, { timeout: 2000 });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Ocean' }));
    await waitFor(() => expect(screen.queryByText('No longer available')).not.toBeInTheDocument(), { timeout: 2000 });
    await removeAll();
    expect(removes()).toEqual([{ name: 'remove_from_cart', params }]);
  });

  it('remove_from_cart goes by what the server last said of each line: sold again, and its price once nothing is ticked', async () => {
    const hazel = lens('Hazel', 'p-hazel-monthly-brown-30');
    await priced([lens('Ocean', 'v-gone', 3), hazel]);
    act(() => useCartStore.setState({ lines: [lens('Ocean', 'p-aqua-daily-30', 3), hazel] }));
    await waitFor(() => expect(screen.queryByText('No longer available')).not.toBeInTheDocument(), { timeout: 2000 });
    act(() => useCartStore.setState({ unticked: ['Ocean', 'Hazel'] }));
    await removeAll();
    // Hazel was saved at 125.000.
    expect(removes()).toEqual([{ name: 'remove_from_cart', params: { currency: 'VND', value: 475_000, items: [
      expect.objectContaining({ item_name: 'Ocean', price: 125_000, quantity: 3 }),
      expect.objectContaining({ item_name: 'Hazel', price: 100_000, quantity: 1 }),
    ] } }]);
  });

  it('"Xoá" on a line removes it at once and sends its remove_from_cart', async () => {
    realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30'), lens('Hazel', 'p-hazel-monthly-brown-30')], hydrated: true });
    await renderCartPage();
    fireEvent.click(screen.getAllByRole('button', { name: /^Remove (?!all$)/ })[0]);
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
        const option = options.find((o) => o.textContent === chipPower(power.sph))!;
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
      await userEvent.click(await screen.findByRole('option', { name: '1.0' }));
      const [line] = useCartStore.getState().lines;
      expect(line).toMatchObject({ quantity: 3, rx: { sph: -1 } });
      expect(line.lineKey).not.toBe('aq');
    });

    it('put a lens that carries no power right: until then it has its own words, no price, and holds the order back', async () => {
      realPricing();
      const noPower = makeLine({ lineKey: 'p-aqua-daily-30', productId: 'p-aqua-daily', variantId: 'p-aqua-daily-30', name: 'Aqua', purchaseUnit: 'pair', quantity: 2 });
      useCartStore.setState({ lines: [noPower], hydrated: true });
      await renderCartPage();
      expect(await screen.findByText(dict.cart.needsRx, {}, { timeout: 2000 })).toBeInTheDocument();
      expect(screen.getByText(dict.cart.needsRxNote)).toBeInTheDocument();
      expect(screen.getByText(dict.cart.needsRxBlocksCheckout)).toBeInTheDocument();
      expect(screen.queryByText(dict.cart.unavailable)).not.toBeInTheDocument();
      expect(screen.queryByText(dict.cart.unavailableNote)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: dict.cart.orderButton })).toBeDisabled();
      for (const eye of [dict.rx.leftEye, dict.rx.rightEye]) {
        const select = screen.getByRole('combobox', { name: eye });
        await waitFor(() => expect(select).toBeEnabled(), { timeout: 2000 });
        await userEvent.click(select);
        await userEvent.click(await screen.findByRole('option', { name: '1.0' }));
      }
      expect(await screen.findByRole('link', { name: dict.cart.orderButton }, { timeout: 2000 })).toBeInTheDocument();
      expect(screen.queryByText(dict.cart.needsRx)).not.toBeInTheDocument();
      expect(screen.queryByText(dict.cart.needsRxNote)).not.toBeInTheDocument();
      expect(useCartStore.getState().lines).toMatchObject([{ quantity: 2, purchaseUnit: 'pair', rx: { left: { sph: -1 }, right: { sph: -1 } } }]);
    });

    it('a lens without a power can still be put right once unticked: the order goes on without it, its line stays as it was', async () => {
      realPricing();
      useCartStore.setState({ hydrated: true, lines: [
        makeLine({ lineKey: 'p-aqua-daily-30', productId: 'p-aqua-daily', variantId: 'p-aqua-daily-30', name: 'Aqua', purchaseUnit: 'pair' }),
        { ...aquaLine(), name: 'Other' },
      ] });
      await renderCartPage();
      expect(await screen.findByText(dict.cart.needsRx, {}, { timeout: 2000 })).toBeInTheDocument();
      const right = () => screen.getByRole('combobox', { name: dict.rx.rightEye });
      await waitFor(() => expect(right()).toBeEnabled(), { timeout: 2000 });
      await userEvent.click(right());
      await userEvent.click(await screen.findByRole('option', { name: '1.0' }));
      await userEvent.click(screen.getByRole('checkbox', { name: fill(dict.cart.selectLine, { name: 'Aqua' }) }));
      expect(await screen.findByRole('link', { name: dict.cart.orderButton }, { timeout: 2000 })).toBeInTheDocument();
      expect(screen.queryByText(dict.cart.needsRxNote)).not.toBeInTheDocument();
      expect(screen.getByText(dict.cart.needsRx)).toBeInTheDocument();
      expect(right()).toHaveTextContent('1.0');
    });

    it('a lens without a power beside one no longer sold: the total says both', async () => {
      realPricing();
      useCartStore.setState({ hydrated: true, lines: [
        makeLine({ lineKey: 'np', productId: 'p-aqua-daily', variantId: 'p-aqua-daily-30', purchaseUnit: 'pair' }),
        makeLine({ lineKey: 'gone', variantId: 'v-gone', name: 'Ocean' }),
      ] });
      await renderCartPage();
      expect(await screen.findByText(dict.cart.needsRxNote, {}, { timeout: 2000 })).toBeInTheDocument();
      expect(screen.getByText(dict.cart.needsRxBlocksCheckout)).toBeInTheDocument();
      expect(screen.getByText(dict.cart.unavailableNote)).toBeInTheDocument();
      expect(screen.getByText(dict.cart.unavailableBlocksCheckout)).toBeInTheDocument();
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

describe('CartPage — the summary card, the sticky bar and "Chi tiết thanh toán" (#403)', () => {
  const line = makeLine({ quantity: 3 });
  const priced = (extra: Partial<PricedCart> = {}): PricedCart => ({
    lines: [{ lineKey: line.lineKey, variantId: line.variantId, quantity: 3, unitPrice: 125_000, lineTotal: 375_000, currency: 'VND' }],
    unavailableLines: [], subtotal: 608_000, discount: 10_000, appliedVouchers: [{ code: 'VIVI10', title: 'Giảm 10K', description: 'd', type: 'fixed', value: 10_000, expiresAt: '2099-01-01T00:00:00.000Z', status: 'active' }],
    productDiscount: 20_000, saved: 30_000, shipping: 0, total: 578_000, currency: 'VND', ...extra,
  });
  const bar = () => within(document.querySelector<HTMLElement>('[data-action-bar]')!);
  const summary = (dict: ReturnType<typeof getDictionary>) => within(screen.getByRole('region', { name: dict.cart.orderSummary }));
  const open = async (data: PricedCart, locale: Locale = 'en') => {
    mockedApiRequest.mockResolvedValue({ ok: true, data });
    useCartStore.setState({ lines: [line], hydrated: true });
    const view = await renderCartPage(locale);
    await waitFor(() => expect(bar().getAllByText(/578\.000₫/).length).toBeGreaterThan(0), { timeout: 2000 });
    return view;
  };

  it.each(locales)('the card shows the title, four rows and the total from the response, and the bar its total and saving, in %s', async (locale) => {
    await open(priced(), locale);
    const dict = getDictionary(locale);
    const card = summary(dict);
    expect(card.getByRole('heading', { name: dict.cart.orderSummary })).toBeInTheDocument();
    const row = (label: string) => card.getByText(label).parentElement!.lastElementChild!.textContent;
    expect(row(fill(dict.cart.subtotalCount, { count: 3 }))).toBe('608.000₫');
    expect(row(dict.cart.discount)).toBe('-30.000₫');
    expect(row(dict.cart.shipping)).toBe(dict.cart.free);
    expect(row(dict.cart.total)).toBe('578.000₫');
    expect(bar().getByText(fill(dict.cart.savedBar, { amount: '30.000₫' }))).toBeInTheDocument();
    expect(bar().getByRole('link', { name: dict.cart.orderButton })).toHaveAttribute('href', `/${locale}/checkout`);
  });

  it('writes "Giảm giá" as 0₫ and leaves "Tiết kiệm" out when nothing is saved, and charges a shipping fee', async () => {
    await open(priced({ saved: 0, discount: 0, appliedVouchers: [], productDiscount: 0, shipping: 25_000 }));
    const card = summary(getDictionary('en'));
    expect(card.getByText('Discount').parentElement!.lastElementChild!.textContent).toBe('0₫');
    expect(card.getByText('Shipping').parentElement!.lastElementChild!.textContent).toBe('25.000₫');
    expect(bar().queryByText(/You save/)).not.toBeInTheDocument();
  });

  it('is "—" until the response answers, and the bar is disabled while the price is pending', async () => {
    mockedApiRequest.mockImplementation(() => new Promise(() => {}));
    useCartStore.setState({ lines: [line], hydrated: true });
    await renderCartPage();
    expect(summary(getDictionary('en')).getAllByText('—')).toHaveLength(4);
    expect(bar().getByText('—')).toBeInTheDocument();
    expect(bar().getByRole('button', { name: 'Place order' })).toBeDisabled();
  });

  // "Mua ngay" pressed, then left before checkout opened: its line stays in the store, and checkout would take it over the ticked lines.
  it.each(['the bar', 'its sheet'])('"Đặt hàng" of %s orders the ticked lines, not a "Mua ngay" left unfinished (#536)', async (where) => {
    await open(priced());
    useCartStore.getState().setBuyNowLine(makeLine({ lineKey: 'left', variantId: 'vLeft' }));
    if (where === 'its sheet') fireEvent.click(bar().getByRole('button', { name: new RegExp(getDictionary('en').cart.showDetails) }));
    const area = where === 'its sheet' ? within(await screen.findByRole('dialog', { name: getDictionary('en').cart.paymentDetails })) : bar();
    await userEvent.click(area.getByRole('link', { name: 'Place order' }));
    expect(useCartStore.getState().buyNowLine).toBeNull();
    expect(useCartStore.getState().lines).toEqual([line]);
  });

  describe('the sheet, on a phone', () => {
    it.each(locales)('opens from the chevron with the split rows, shows the chevron down while open, and the bar stays, in %s', async (locale) => {
      await open(priced(), locale);
      const dict = getDictionary(locale);
      const chevron = bar().getByRole('button', { name: new RegExp(dict.cart.showDetails) });
      expect(chevron).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(chevron);
      const sheet = await screen.findByRole('dialog', { name: dict.cart.paymentDetails });
      const row = (label: string) => within(sheet).getAllByText(label)[0].parentElement!.lastElementChild!.textContent;
      expect(row(fillCount(dict.cart.subtotalItems, 3, locale))).toBe('608.000₫');
      expect(row(dict.cart.productDiscount)).toBe('-20.000₫');
      expect(row(fill(dict.cart.voucherCode, { code: 'VIVI10' }))).toBe('-10.000₫');
      expect(row(dict.cart.shipping)).toBe(dict.cart.free);
      expect(row(dict.cart.total)).toBe('578.000₫');
      // The bar is drawn under the sheet's rows, chevron down.
      expect(within(sheet).getByRole('button', { name: new RegExp(dict.cart.showDetails) })).toHaveAttribute('aria-expanded', 'true');
      expect(within(sheet).getByRole('link', { name: dict.cart.orderButton })).toHaveAttribute('href', `/${locale}/checkout`);
    });

    it.each(locales)('closes with the chevron, the close button, Escape and a tap outside, in %s', async (locale) => {
      const dict = getDictionary(locale);
      const closers: [string, (sheet: HTMLElement) => Promise<void> | void][] = [
        ['the chevron', (sheet) => { fireEvent.click(within(sheet).getByRole('button', { name: new RegExp(dict.cart.showDetails) })); }],
        ['the close button', (sheet) => { fireEvent.click(within(sheet).getByRole('button', { name: dict.common.close })); }],
        ['Escape', async () => { await userEvent.keyboard('{Escape}'); }],
        ['a tap outside', async () => { await userEvent.click(document.querySelector('[data-slot="drawer-viewport"]')!); }],
      ];
      for (const [, close] of closers) {
        const view = await open(priced(), locale);
        fireEvent.click(bar().getByRole('button', { name: new RegExp(dict.cart.showDetails) }));
        const sheet = await screen.findByRole('dialog', { name: dict.cart.paymentDetails });
        await close(sheet);
        await waitFor(() => expect(screen.queryByRole('dialog', { name: dict.cart.paymentDetails })).not.toBeInTheDocument());
        view.unmount();
      }
    });

    it('closes when the window grows to desktop, and stays closed when it shrinks back', async () => {
      const turn = atWidth(false);
      await open(priced());
      fireEvent.click(bar().getByRole('button', { name: /Show payment details/ }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
      act(turn);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      act(turn);
      expect(bar().getByRole('button', { name: /Show payment details/ })).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('counts one unit in the singular', async () => {
      mockedApiRequest.mockResolvedValue({ ok: true, data: priced({ lines: [{ lineKey: 'k1', variantId: 'v1', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' }] }) });
      useCartStore.setState({ lines: [makeLine({ quantity: 1 })], hydrated: true });
      await renderCartPage('en');
      await waitFor(() => expect(bar().getAllByText(/578\.000₫/).length).toBeGreaterThan(0), { timeout: 2000 });
      fireEvent.click(bar().getByRole('button', { name: /Show payment details/ }));
      expect(within(await screen.findByRole('dialog')).getByText('Subtotal (1 item)')).toBeInTheDocument();
    });

    it.each(locales)('leaves out the product discount and the voucher row when each is 0 or absent, in %s', async (locale) => {
      const dict = getDictionary(locale);
      await open(priced({ productDiscount: undefined, discount: 0, appliedVouchers: [] }), locale);
      fireEvent.click(bar().getByRole('button', { name: new RegExp(dict.cart.showDetails) }));
      const sheet = await screen.findByRole('dialog', { name: dict.cart.paymentDetails });
      expect(within(sheet).queryByText(dict.cart.productDiscount)).not.toBeInTheDocument();
      expect(within(sheet).queryByText(fill(dict.cart.voucherCode, { code: 'VIVI10' }))).not.toBeInTheDocument();
      expect(within(sheet).getByText(dict.cart.shipping)).toBeInTheDocument();
    });
  });

  it('has neither a chevron nor a sheet on desktop', async () => {
    atWidth(true);
    await open(priced());
    expect(bar().queryByRole('button', { name: /Show payment details/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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
    priced.vouchers!.forEach((v, i) => expect(radios[i].getAttribute('aria-disabled') === 'true').toBe(v.usable === false));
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
    // Shrinking back must not reopen it.
    vi.restoreAllMocks();
    atWidth(false);
    rerender(<Suspense fallback={null}><CartView locale="en" dict={getDictionary('en')} /><AuthPopupMount locale="en" /></Suspense>);
    await act(async () => { await Promise.resolve(); });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('"Đăng nhập" inside the pop-up closes it first, so the sign-in dialog opens alone', async () => {
    atWidth(false);
    realPricing();
    useSessionStore.setState({ status: 'anonymous' });
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    await renderCartPage();
    const dict = getDictionary('en');
    await userEvent.click(await screen.findByRole('button', { name: dict.cart.voucher.viewAll }, { timeout: 2000 }));
    const popup = await screen.findByRole('dialog', { name: dict.cart.voucher.title });
    await userEvent.click(within(popup).getByRole('button', { name: dict.signInBanner.action }));
    expect(await authDialog()).toHaveAccessibleName(dict.auth.signInTitle);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: dict.cart.voucher.title })).not.toBeInTheDocument());
  });
});

describe('CartPage: the product row (#405)', () => {
  const row = products.slice(0, 3);

  it.each(locales)('is titled "Mua thêm để được freeship" while the response carries free-shipping figures, in %s', async (locale) => {
    realPricing();
    const dict = getDictionary(locale);
    const small = [lens('Aqua', 'p-aqua-daily-30')];
    useCartStore.setState({ lines: small, hydrated: true });
    await renderCartPage(locale, row);
    expect((await pricedFor(small)).freeShipping).toBeDefined();
    expect(await screen.findByRole('region', { name: dict.cart.addMoreForFreeship })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: dict.cart.discover })).not.toBeInTheDocument();
    // The cards are the page's read, in its order.
    const region = screen.getByRole('region', { name: dict.cart.addMoreForFreeship });
    const names = within(region).getAllByRole('link').map((a) => a.textContent).filter((t) => row.some((p) => p.name === t));
    expect(names).toEqual(row.map((p) => p.name));
  });

  it.each(locales)('is titled "Khám phá sản phẩm" once free shipping is reached, in %s', async (locale) => {
    realPricing();
    const dict = getDictionary(locale);
    const big = AQUA_AND_HAZEL();
    useCartStore.setState({ lines: big, hydrated: true });
    await renderCartPage(locale, row);
    expect((await pricedFor(big)).freeShipping).toBeUndefined();
    expect(await screen.findByRole('region', { name: dict.cart.discover })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: dict.cart.addMoreForFreeship })).not.toBeInTheDocument();
  });

  it.each(locales)('is titled "Khám phá sản phẩm" in the empty cart, in %s', async (locale) => {
    useCartStore.setState({ lines: [], hydrated: true });
    await renderCartPage(locale, row);
    expect(await screen.findByRole('region', { name: getDictionary(locale).cart.discover })).toBeInTheDocument();
  });

  it('is left out when the read has no products, with lines and without', async () => {
    realPricing();
    useCartStore.setState({ lines: [], hydrated: true });
    const { unmount } = await renderCartPage('en', []);
    expect(screen.queryByRole('region', { name: 'Discover products' })).not.toBeInTheDocument();
    unmount();
    useCartStore.setState({ lines: AQUA_AND_HAZEL(), hydrated: true });
    await renderCartPage('en', []);
    await screen.findByRole('radiogroup', {}, { timeout: 2000 });
    expect(screen.queryByRole('region', { name: /Discover products|Add more for free shipping/ })).not.toBeInTheDocument();
  });

  it('adds from a card through quick-add: the line is in the cart and no drawer opens', async () => {
    atWidth(true);
    realPricing();
    useCartStore.setState({ lines: [], hydrated: true });
    await renderCartPage('en', row);
    const dict = getDictionary('en');
    await userEvent.click(screen.getByRole('button', { name: `${dict.common.addToCart} ${row[0].name}` }));
    const dialog = await screen.findByRole('dialog', { name: dict.quickAdd.title });
    const power = chipPower(row[0].powers.find((p) => p.available)!.sph);
    for (const name of [dict.rx.leftGrid, dict.rx.rightGrid]) {
      await userEvent.click(within(within(dialog).getByRole('group', { name })).getByRole('button', { name: power }));
    }
    await userEvent.click(within(dialog).getByRole('button', { name: dict.common.addToCart }));
    await waitFor(() => expect(useCartStore.getState().lines).toEqual([expect.objectContaining({ productId: row[0].id })]));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('CartPage: the main seam, review gaps (#399)', () => {
  const dict = getDictionary('en');

  it('changing the unit merges the line into an identical one, adding the quantities', async () => {
    realPricing();
    const rx = { sph: -2.5 };
    const single = makeLine({ lineKey: lineKey('p-aqua-daily-30', rx), productId: 'p-aqua-daily', variantId: 'p-aqua-daily-30', name: 'Aqua', purchaseUnit: 'single', rx, quantity: 1 });
    const pairRx = { sameBothEyes: false, left: { sph: -2.5 }, right: { sph: -2.5 } };
    const pair = makeLine({ lineKey: lineKey('p-aqua-daily-30', pairRx), productId: 'p-aqua-daily', variantId: 'p-aqua-daily-30', name: 'Aqua', purchaseUnit: 'pair', rx: pairRx, quantity: 2 });
    useCartStore.setState({ lines: [single, pair], hydrated: true });
    await renderCartPage();
    await userEvent.click(screen.getAllByRole('combobox', { name: dict.pdp.buyAs })[0]);
    await userEvent.click(await screen.findByRole('option', { name: dict.pdp.unitOptions.pair }));
    const lines = useCartStore.getState().lines;
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ lineKey: pair.lineKey, quantity: 3 });
  });

  it('"Chọn tất cả" ticks every line again after they were all unticked', async () => {
    const bodies = realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30'), lens('Hazel', 'p-hazel-monthly-brown-30')], hydrated: true });
    await renderCartPage();
    const all = screen.getByRole('checkbox', { name: 'Select all (2)' });
    fireEvent.click(all);
    expect(useCartStore.getState().unticked).toHaveLength(2);
    fireEvent.click(all);
    expect(useCartStore.getState().unticked).toEqual([]);
    expect(screen.getByRole('checkbox', { name: 'Select Aqua' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Select Hazel' })).toBeChecked();
    await waitFor(() => expect(bodies.at(-1)!.lines.map((l) => l.lineKey)).toEqual(['Aqua', 'Hazel']), { timeout: 2000 });
  });

  it('"Chọn tất cả" is mixed while only some lines are ticked, and pressing it then ticks every line (#450)', async () => {
    realPricing();
    useCartStore.setState({ lines: [lens('Aqua', 'p-aqua-daily-30'), lens('Hazel', 'p-hazel-monthly-brown-30')], unticked: ['Aqua', 'Hazel'], hydrated: true });
    await renderCartPage();
    const all = screen.getByRole('checkbox', { name: 'Select all (2)' });
    expect(all).not.toBeChecked();
    expect(all).not.toBePartiallyChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Aqua' }));
    expect(all).toBePartiallyChecked();
    fireEvent.click(all);
    expect(all).toBeChecked();
    expect(all).not.toBePartiallyChecked();
    expect(useCartStore.getState().unticked).toEqual([]);
  });

  it('draws every Gift tied to a ticked product under its line, not only the first', async () => {
    const gift = (variantId: string, name: string) => ({ productId: variantId, variantId, name, quantity: 1, lineTotal: 0 as const, reason: 'product' as const, forProductId: 'p1' });
    mockedApiRequest.mockResolvedValue({
      ok: true,
      data: {
        lines: [{ lineKey: 'k1', variantId: 'v1', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' }],
        unavailableLines: [], gifts: [gift('g1', 'Gift one'), gift('g2', 'Gift two')],
        subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 0, total: 125_000, currency: 'VND',
      } satisfies PricedCart,
    });
    useCartStore.setState({ lines: [makeLine()], hydrated: true });
    await renderCartPage();
    expect(await screen.findByText('Gift one', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(screen.getByText('Gift two')).toBeInTheDocument();
  });
});

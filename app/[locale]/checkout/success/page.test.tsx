import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Component, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { cleanup, render, screen } from '@testing-library/react';
import { getURLFromRedirectError } from 'next/dist/client/components/redirect';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import { catalog } from '@/lib/api/resources/catalog';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/features/cart/cart.types';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import { paymentMethodTypeSchema, paymentStatusSchema } from '@/lib/api/schemas/payments';
import { dropSavedOrder, saveOrder } from '@/lib/checkout/saved-orders';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));
/** The browser's own forward. */
const replace = vi.hoisted(() => vi.fn<(to: string) => void>());
vi.mock('next/navigation', async (original) => {
  const router = { replace, push: vi.fn() };
  return { ...(await original<typeof import('next/navigation')>()), useRouter: () => router };
});

type Method = PaymentOrder['payment']['method'];
type Status = PaymentOrder['payment']['status'];
const CODE = 'VVM-ABC123';
/** The order's internal id: the only name Google gets for it. */
const ID = 'order-1';
/** The order the reads answer with; `null` is a code no order has. */
let order: PaymentOrder | null;
/** How the read fails, when it does: a 500 with the route's answer, one that is not JSON, or no answer at all. */
let down: 'error' | 'not-json' | 'no-answer' | undefined;
/** Which page's reads fail; both pages ask the same route. */
let asking: 'success' | 'qr';
let failing: ReadonlyArray<typeof asking>;
/** How a read in `failing` fails: a 500, or "no such order". */
let failsWith: 'error' | 'not-found';
/** Whether each next read fails, before `failing` takes over. */
let flickering: boolean[];
/** Every order read asked for. */
const asked: string[] = [];
/** 100.000 of goods and 30.000 of shipping. */
const TOTALS = { subtotal: 100_000, discount: 0, shipping: 30_000, total: 130_000, currency: 'VND' as const, appliedVouchers: [] };
const orderWith = (method: Method, status: Status, state: 'placed' | 'cancelled' = 'placed'): PaymentOrder => ({
  id: ID, code: CODE, status: state, lines: [], placedAt: '2026-12-01T00:00:00.000Z', payment: { method, status },
  totals: TOTALS,
  address: { recipient: 'A', phone: '0912345678', line1: 'B', ward: 'C', province: 'D' },
});
vi.mock('@/lib/api/server-fetch', () => ({
  fetchViaSelf: async (path: string) => {
    asked.push(path);
    const how = down ?? (flickering.shift() ?? failing.includes(asking) ? failsWith : undefined);
    if (how === 'no-answer') throw new TypeError('fetch failed');
    if (how === 'not-json') return new Response('<html>Bad gateway</html>', { status: 502 });
    if (how === 'error') return Response.json({ ok: false, error: { code: 'server', message: 'down' } }, { status: 500 });
    return order && !how
      ? Response.json({ ok: true, data: order })
      : Response.json({ ok: false, error: { code: 'not_found', message: 'no order' } }, { status: 404 });
  },
}));

const { default: SuccessPage, generateMetadata } = await import('./page');
const { default: QrTransferPage } = await import('../(flow)/qr/[code]/page');

/** Where an address forwards to, or what it draws there. */
async function ask(address: string): Promise<{ to: string } | { page: React.ReactNode }> {
  const url = new URL(address, 'https://vivimoon.test');
  const locale = url.pathname.split('/')[1];
  const qr = url.pathname.match(/\/checkout\/qr\/(.+)$/);
  asking = qr ? 'qr' : 'success';
  try {
    return {
      page: qr
        ? await QrTransferPage({ params: Promise.resolve({ locale, code: qr[1] }) })
        : await SuccessPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(Object.fromEntries(url.searchParams)) }),
    };
  } catch (error) {
    if (isRedirectError(error)) return { to: getURLFromRedirectError(error) };
    throw error;
  }
}

const successAt = (locale: Locale) => `/${locale}/checkout/success?code=${CODE}`;
const qrAt = (locale: Locale) => `/${locale}/checkout/qr/${CODE}`;
/** The success address as the QR page forwards to it: with its mark. */
const markedAt = (locale: Locale) => `${successAt(locale)}&from=qr`;
const heading = (locale: Locale) => screen.queryByRole('heading', { name: getDictionary(locale).orderSuccess.title });

const line = { lineKey: 'l1', productId: 'p1', variantId: 'v1', name: 'Lens', sku: 'S', unitPrice: 100_000, currency: 'VND' as const, quantity: 1 };
/** What checkout saves for an order, as `overrides` say it differs. */
const save = (overrides: Record<string, unknown> = {}) => sessionStorage.setItem('vivimoon-last-order', JSON.stringify(
  { orderId: CODE, order: { id: ID, totals: TOTALS, lines: [] }, lines: [line], isBuyNow: false, paymentMethod: 'cod', ...overrides },
));

/** What checkout left behind for this order: its snapshot, and the line it was placed with still in the cart. */
beforeEach(() => {
  track.mockClear();
  replace.mockClear();
  down = undefined;
  failing = [];
  failsWith = 'error';
  flickering = [];
  asked.length = 0;
  sessionStorage.clear();
  useCartStore.setState({ lines: [line], hydrated: true, buyNowLine: null });
  save();
});
afterEach(() => { vi.restoreAllMocks(); });

describe.each(locales)('Success page (%s)', (locale) => {
  it('still thanks the shopper when the lens row read fails, and leaves the server a log line', async () => {
    const down = new Error('down');
    vi.spyOn(catalog, 'listProducts').mockRejectedValueOnce(down);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    order = orderWith('cod', 'pending');
    render(((await ask(successAt(locale))) as { page: React.ReactNode }).page);
    expect(heading(locale)).toBeInTheDocument();
    expect(log).toHaveBeenCalledExactlyOnceWith('Success lens row read failed', down);
  });

  it.each([
    ['a paid QR order', 'qr', 'paid'],
    ['a cash order', 'cod', 'pending'],
    ['a delivered cash order', 'cod', 'paid'],
    ['an e-wallet order', 'ewallet', 'pending'],
  ].flatMap((row) => [[...row, 'plain', successAt(locale)], [...row, 'marked', markedAt(locale)]]) as [string, Method, Status, string, string][])(
    'thanks the shopper for %s, counts the purchase once and empties the cart (%s, %s, %s address)', async (_, method, status, _mark, address) => {
    order = orderWith(method, status);
    const answer = await ask(address);
    expect(answer).not.toHaveProperty('to');
    render((answer as { page: React.ReactNode }).page);
    expect(heading(locale)).toBeInTheDocument();
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'purchase', params: expect.objectContaining({ transaction_id: ID, value: 100_000, shipping: 30_000 }) });
    expect(useCartStore.getState().lines).toEqual([]);
    expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
  });

  it('names the purchase by the internal id, at the prices of the order the server names: the Order Code is nowhere in the event', async () => {
    const sold = { lineKey: 'l1', variantId: 'v1', quantity: 1, unitPrice: 90_000, lineTotal: 90_000, currency: 'USD' as const };
    const voucher = { code: 'VIP-MAI', title: '', description: '', type: 'fixed' as const, value: 20_000, expiresAt: '2099-01-01T00:00:00.000Z', status: 'active' as const };
    order = { ...orderWith('cod', 'pending'), lines: [sold], totals: { subtotal: 90_000, discount: 20_000, shipping: 30_000, total: 100_000, currency: 'USD', appliedVouchers: [voucher] } };
    render((await ask(successAt(locale)) as { page: React.ReactNode }).page);
    expect(track).toHaveBeenCalledExactlyOnceWith({
      name: 'purchase',
      params: {
        transaction_id: ID, currency: 'USD', value: 70_000, shipping: 30_000,
        items: [{ item_id: 'p1', item_variant: 'S', item_name: 'Lens', item_brand: 'Vivimoon', item_category: '', price: 90_000, quantity: 1 }],
      },
    });
    expect(JSON.stringify(track.mock.calls)).not.toMatch(new RegExp(`${CODE}|${voucher.code}`));
  });

  /** One of several unpaid QR orders of this tab, saved as checkout does; `pay` opens its success page. */
  const placeOrder = (code: string, lines: CartLine[] = [line], isBuyNow = false) =>
    saveOrder({ orderId: code, order: { id: `id-${code}`, totals: TOTALS, lines: [] }, lines, isBuyNow, paymentMethod: 'qr' });
  const pay = async (code: string) => {
    cleanup();
    order = { ...orderWith('qr', 'paid'), id: `id-${code}`, code };
    render((await ask(`/${locale}/checkout/success?code=${code}`) as { page: React.ReactNode }).page);
  };

  // The same lens in several orders of one tab: a line leaves the cart once, with the first of them whose success page shows (#569).
  describe('with the same lens in an older order, unpaid', () => {
    const other = { ...line, lineKey: 'l2', productId: 'p2', sku: 'S2' };
    const place = placeOrder;
    const placeCart = (code: string) => place(code, useCartStore.getState().lines);
    const addAgain = () => useCartStore.getState().add(line);
    const inCart = () => useCartStore.getState().lines.map((l) => l.lineKey);
    const counted = () => track.mock.calls.map(([{ params }]) => [params.transaction_id, params.items.map((i: { item_id: string }) => i.item_id)]);
    beforeEach(() => {
      sessionStorage.clear();
      useCartStore.setState({ lines: [line, other] });
      place('VVM-A', [line, other]);
    });

    it.each([['VVM-B', 'VVM-A'], ['VVM-A', 'VVM-B']] as const)('keeps the lens added again after %s was paid when %s is paid too, and counts each with its own lines', async (first, second) => {
      place('VVM-B');
      await pay(first);
      addAgain();
      await pay(second);
      expect(inCart()).toEqual(['l1']);
      const items = { 'VVM-A': ['p1', 'p2'], 'VVM-B': ['p1'] };
      expect(counted()).toEqual([first, second].map((code) => [`id-${code}`, items[code]]));
      expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
    });

    it('still takes out the lines no paid order took', async () => {
      place('VVM-B');
      await pay('VVM-B');
      expect(inCart()).toEqual(['l2']);
      await pay('VVM-A');
      expect(inCart()).toEqual([]);
    });

    it('takes the lens added again with the order placed for it, though an older one is paid in between', async () => {
      place('VVM-B');
      await pay('VVM-B');
      useCartStore.setState({ lines: [] });
      addAgain();
      placeCart('VVM-C');
      await pay('VVM-A');
      expect(inCart()).toEqual(['l1']);
      await pay('VVM-C');
      expect(inCart()).toEqual([]);
    });

    it.each([
      ['a buy-now order is paid', async () => { place('VVM-B', [line], true); await pay('VVM-B'); }],
      ['a newer order is cancelled', async () => { place('VVM-B'); dropSavedOrder('VVM-B'); }],
    ])('takes them all out when %s: that took nothing from the cart', async (_, between) => {
      await between();
      expect(inCart()).toEqual(['l1', 'l2']);
      await pay('VVM-A');
      expect(inCart()).toEqual([]);
    });

    it('keeps the third lens when an entry saved before lines had an id marks its own as taken', async () => {
      sessionStorage.clear();
      useCartStore.setState({ lines: [line] });
      place('VVM-A', [{ ...line, taken: true } as typeof line]);
      await pay('VVM-A');
      expect(inCart()).toEqual(['l1']);
    });
  });

  // An order takes what it was placed with, not whatever stands under the same key when it is paid (#651, #652).
  describe('with an order unpaid while its lens changes in the cart', () => {
    const cart = () => useCartStore.getState();
    const place = (code: string) => placeOrder(code, cart().lines);
    const left = () => cart().lines.map((l) => [l.lineKey, l.quantity]);
    const counted = () => track.mock.calls.map(([{ params }]) => [params.transaction_id, params.items.map((i: { quantity: number }) => i.quantity)]);
    beforeEach(() => {
      sessionStorage.clear();
      useCartStore.setState({ lines: [] });
      cart().add(line);
      place('VVM-A');
    });

    it('keeps the lens deleted and added again', async () => {
      cart().remove('l1');
      cart().add(line);
      await pay('VVM-A');
      expect(left()).toEqual([['l1', 1]]);
      expect(counted()).toEqual([['id-VVM-A', [1]]]);
    });

    it.each([
      ['the stepper', () => cart().updateQty('l1', 2)],
      ['adding it again', () => cart().add(line)],
    ])('leaves the lens that was not bought when %s made it two', async (_, raise) => {
      raise();
      await pay('VVM-A');
      expect(left()).toEqual([['l1', 1]]);
      expect(counted()).toEqual([['id-VVM-A', [1]]]);
    });

    it('counts a cart and its orders saved before lines had an id the same way', async () => {
      sessionStorage.clear();
      useCartStore.setState({ lines: [line] });
      place('VVM-A');
      place('VVM-B');
      cart().add(line);
      expect(left()).toEqual([['l1', 2]]);
      await pay('VVM-A');
      await pay('VVM-B');
      expect(left()).toEqual([['l1', 1]]);
    });

    it('takes the line whole when it was lowered below what was bought', async () => {
      cart().updateQty('l1', 2);
      place('VVM-B');
      cart().updateQty('l1', 1);
      await pay('VVM-B');
      expect(left()).toEqual([]);
    });

    it('takes the first lens once, though two orders bought it, and then the one left', async () => {
      place('VVM-B');
      cart().updateQty('l1', 2);
      await pay('VVM-A');
      await pay('VVM-B');
      expect(left()).toEqual([['l1', 1]]);
      place('VVM-C');
      await pay('VVM-C');
      expect(left()).toEqual([]);
    });

    it.each([['VVM-A', 'VVM-B'], ['VVM-B', 'VVM-A']])('leaves nothing when an order of one and an order of both are paid, %s first', async (first, second) => {
      cart().updateQty('l1', 2);
      place('VVM-B');
      await pay(first);
      await pay(second);
      expect(left()).toEqual([]);
    });

    it('keeps a third lens when the order that took the first was paid in another tab', async () => {
      const thisTab = sessionStorage.getItem('vivimoon-last-order')!;
      sessionStorage.clear();
      place('VVM-B');
      await pay('VVM-B');
      sessionStorage.setItem('vivimoon-last-order', thisTab);
      cart().add(line);
      await pay('VVM-A');
      expect(left()).toEqual([['l1', 1]]);
      expect(counted()).toEqual([['id-VVM-B', [1]], ['id-VVM-A', [1]]]);
    });
  });

  // The pick belongs to the cart the shopper has now (#653).
  describe('with a voucher picked in the cart', () => {
    const voucher = (code: string) => ({ code, title: '', description: '', type: 'fixed' as const, value: 20_000, expiresAt: '2099-01-01T00:00:00.000Z', status: 'active' as const });
    const pick = () => useCartStore.getState().voucherCode;
    const pay = async (code: string, lines: CartLine[] = [line, { ...line, lineKey: 'l2' }]) => {
      useCartStore.setState({ lines, voucherCode: 'NEW30' });
      order = { ...orderWith('qr', 'paid'), totals: { ...TOTALS, appliedVouchers: [voucher(code)] } };
      render((await ask(successAt(locale)) as { page: React.ReactNode }).page);
    };

    it('keeps it when the order was placed with another one', async () => {
      await pay('SUMMER10');
      expect(pick()).toBe('NEW30');
    });

    it('keeps one picked for a cart that is still empty', async () => {
      await pay('SUMMER10', []);
      expect(pick()).toBe('NEW30');
    });

    it.each(['NEW30', 'new30'])('clears the one the order was placed with (%s)', async (code) => {
      await pay(code);
      expect(pick()).toBeUndefined();
    });
  });

  // Left in an open tab: checkout wrote the whole total, shipping included, as `value`.
  describe.each([
    ['the id', { currency: 'VND', value: 130_000 }],
    ['the shipping and the prices', { internalId: ID, currency: 'VND', value: 130_000 }],
  ])('an entry saved before checkout wrote %s', (_, old) => {
    it('is counted by the id and the amounts of the order the server names', async () => {
      order = orderWith('cod', 'pending');
      save({ order: undefined, ...old });
      render((await ask(successAt(locale)) as { page: React.ReactNode }).page);
      expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'purchase', params: expect.objectContaining({ transaction_id: ID, value: 100_000, shipping: 30_000 }) });
      expect(useCartStore.getState().lines).toEqual([]);
      expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
    });

    it('is thanked for, not counted, when the server names none: never by its Order Code or its old value', async () => {
      down = 'error';
      vi.spyOn(console, 'error').mockImplementation(() => {});
      save({ order: undefined, ...old });
      render((await ask(successAt(locale)) as { page: React.ReactNode }).page);
      expect(heading(locale)).toBeInTheDocument();
      expect(track).not.toHaveBeenCalled();
      expect(useCartStore.getState().lines).toEqual([]);
      expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
    });
  });

  it('thanks the shopper and empties the cart when counting throws, and does not count again', async () => {
    track.mockImplementationOnce(() => { throw new Error('blocked'); });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    order = orderWith('cod', 'pending');
    const { page } = await ask(successAt(locale)) as { page: React.ReactNode };
    render(page);
    expect(heading(locale)).toBeInTheDocument();
    expect(useCartStore.getState().lines).toEqual([]);
    expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
    cleanup();
    render(page);
    expect(track).toHaveBeenCalledOnce();
  });

  // The redirect is the server's: no element comes back, so the view whose effect counts and empties never exists.
  it.each((['pending', 'expired'] as const).flatMap((status) => [[status, successAt(locale)], [status, markedAt(locale)]] as const))(
    'sends a %s QR order to its QR page before anything is drawn or counted (%s)', async (status, address) => {
    order = orderWith('qr', status);
    const answer = await ask(address);
    if ('page' in answer) render(answer.page);
    expect.soft(answer).toEqual({ to: qrAt(locale) });
    expect.soft(heading(locale)).not.toBeInTheDocument();
    expect.soft(track).not.toHaveBeenCalled();
    expect.soft(useCartStore.getState().lines).toHaveLength(1);
    expect.soft(sessionStorage.getItem('vivimoon-last-order')).not.toBeNull();
  });

  it('reads a saved entry whose lines are not a list as none: a named order is thanked for, not counted', async () => {
    order = orderWith('cod', 'pending');
    save({ lines: 'l1' });
    render((await ask(successAt(locale)) as { page: React.ReactNode }).page);
    expect(heading(locale)).toBeInTheDocument();
    expect(track).not.toHaveBeenCalled();
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  it('asks for the first of two codes', async () => {
    order = orderWith('cod', 'pending');
    await SuccessPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve({ code: [CODE, 'VVM-OTHER1'] }) });
    expect(asked).toEqual([`/api/orders/payment?code=${CODE}`]);
  });

  it.each([['qr', 'paid'], ['cod', 'pending']] as const)('gets a %s %s order from the QR page, with its mark', async (method, status) => {
    order = orderWith(method, status);
    expect(await ask(qrAt(locale))).toEqual({ to: markedAt(locale) });
  });

  it.each(paymentStatusSchema.options)('sends a cancelled order (%s) to the cart instead of thanking the shopper for it', async (status) => {
    order = orderWith('qr', status, 'cancelled');
    expect(await ask(successAt(locale))).toEqual({ to: `/${locale}/cart` });
    expect(track).not.toHaveBeenCalled();
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  /**
   * The server has no order to show (the read failed, the code is unknown, or there is none), so the order checkout saved in
   * this browser decides (#529 follow-up, the ticket's table).
   */
  describe('with no order from the server', () => {
    type Outcome = 'counted' | 'forwarded' | 'error page' | 'thanked, not counted';
    const elsewhere = { orderId: 'VVM-OTHER1' };
    const cells: [saved: string, entry: Record<string, unknown> | string | null, failed: Outcome, unknown: Outcome][] = [
      // Not QR, matches.
      ...paymentMethodTypeSchema.exclude(['qr']).options.map((method) =>
        [`a ${method} order`, { paymentMethod: method }, 'counted', 'counted'] as [string, Record<string, unknown>, Outcome, Outcome]),
      ['a QR order', { paymentMethod: 'qr' }, 'forwarded', 'forwarded'],
      ['another cash order', elsewhere, 'error page', 'thanked, not counted'],
      ['another QR order', { ...elsewhere, paymentMethod: 'qr' }, 'error page', 'thanked, not counted'],
      ['no order', null, 'error page', 'thanked, not counted'],
      ['an old entry without a method', { paymentMethod: undefined }, 'error page', 'thanked, not counted'],
      ['an entry with an unknown method', { paymentMethod: 'sepay' }, 'error page', 'thanked, not counted'],
      ['an entry that is not JSON', '{', 'error page', 'thanked, not counted'],
      ['an entry that is no order', '7', 'error page', 'thanked, not counted'],
      ['an entry whose lines are not a list', { lines: 'l1' }, 'error page', 'thanked, not counted'],
    ];
    const put = (entry: Record<string, unknown> | string | null) => {
      if (entry === null) sessionStorage.removeItem('vivimoon-last-order');
      else if (typeof entry === 'string') sessionStorage.setItem('vivimoon-last-order', entry);
      else save(entry);
      return sessionStorage.getItem('vivimoon-last-order');
    };

    /** Stands for `app/[locale]/error.tsx`. */
    class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
      state = { failed: false };
      static getDerivedStateFromError() { return { failed: true }; }
      render() { return this.state.failed ? <p>error page</p> : this.props.children; }
    }
    beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });

    /** What the server answers an address with; its own throw is the error page too. */
    const served = async (address: string): Promise<ReactNode> => {
      const answer = await ask(address).catch(() => ({ page: <p>error page</p> }));
      expect(answer).toHaveProperty('page');
      return (answer as { page: ReactNode }).page;
    };
    /** The address, asked of the server and then drawn by the browser. */
    const open = async (address: string) => render(<Boundary>{await served(address)}</Boundary>);

    // The server cannot see the saved order, so it draws no thanks of its own: no heading before the browser has decided.
    it.each(['the read fails', 'no order has the code', 'there is no code'])('serves no thanks when %s', async (why) => {
      if (why === 'the read fails') down = 'error';
      else order = null;
      const page = await served(why === 'there is no code' ? `/${locale}/checkout/success` : successAt(locale));
      expect(renderToString(page)).not.toContain(getDictionary(locale).orderSuccess.title);
    });

    function expectOutcome(outcome: Outcome, saved: string | null) {
      const thanked = outcome === 'counted' || outcome === 'thanked, not counted';
      expect.soft(heading(locale) !== null, 'heading drawn').toBe(thanked);
      expect.soft(screen.queryByText('error page') !== null, 'error page').toBe(outcome === 'error page');
      // The server named no order, so no code is shown, the browser's included.
      expect.soft(screen.queryByText(/^#/), 'code').toBeNull();
      expect.soft(replace.mock.calls, 'forwarded').toEqual(outcome === 'forwarded' ? [[qrAt(locale)]] : []);
      if (outcome === 'counted') {
        expect.soft(track).toHaveBeenCalledExactlyOnceWith({ name: 'purchase', params: expect.objectContaining({ transaction_id: ID, value: 100_000, shipping: 30_000 }) });
        expect.soft(useCartStore.getState().lines).toEqual([]);
        expect.soft(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
      } else {
        expect.soft(track).not.toHaveBeenCalled();
        expect.soft(useCartStore.getState().lines).toHaveLength(1);
        expect.soft(sessionStorage.getItem('vivimoon-last-order')).toBe(saved);
      }
    }

    it.each(cells)('%s saved, the read fails', async (_, entry, outcome) => {
      down = 'error';
      const saved = put(entry);
      await open(successAt(locale));
      expectOutcome(outcome, saved);
    });

    it.each(cells)('%s saved, no order has the code', async (_, entry, _failed, outcome) => {
      order = null;
      const saved = put(entry);
      await open(successAt(locale));
      expectOutcome(outcome, saved);
    });

    // With no code every saved order matches, so the two "another order" rows do not exist.
    it.each(cells.filter(([name]) => !name.startsWith('another')))('%s saved, no code', async (_, entry, _failed, outcome) => {
      down = 'error'; // No code asks for no order, so nothing can fail.
      const saved = put(entry);
      await open(`/${locale}/checkout/success`);
      expectOutcome(outcome, saved);
    });

    // A shopper can type the mark, so it never thanks, counts or forwards, whatever this browser saved; the entry stays for a read that answers.
    describe.each(cells.map(([name, entry]) => [name, entry] as const))('the QR page\'s mark in the address, %s saved', (_, entry) => {
      it.each([
        ['the read fails', () => { down = 'error'; }, markedAt(locale)],
        ['no order has the code', () => { order = null; }, markedAt(locale)],
        ['there is no code', () => {}, `/${locale}/checkout/success?from=qr`],
      ])('is the error page when %s', async (_why, given, address) => {
        given();
        const saved = put(entry);
        await open(address);
        expectOutcome('error page', saved);
      });
    });

    it.each(['cod', 'qr'] as const)('a marked %s order is thanked for and counted once when the retry\'s read answers', async (method) => {
      order = orderWith(method, 'paid');
      save({ paymentMethod: method });
      down = 'error';
      await open(markedAt(locale));
      expect(screen.getByText('error page')).toBeInTheDocument();
      cleanup();
      down = undefined;
      await open(markedAt(locale));
      cleanup();
      await open(markedAt(locale));
      expect(heading(locale)).toBeInTheDocument();
      expect(track).toHaveBeenCalledOnce();
      expect(useCartStore.getState().lines).toEqual([]);
    });

    it('leaves the server a log line when the read fails', async () => {
      down = 'error';
      await served(successAt(locale));
      expect(console.error).toHaveBeenCalledExactlyOnceWith('Success order lookup failed', expect.any(Error));
    });

    it('keeps thanking for a counted order when the page is drawn again', async () => {
      down = 'error';
      const { rerender } = await open(successAt(locale));
      rerender(<Boundary>{await served(successAt(locale))}</Boundary>);
      expectOutcome('counted', null);
    });

    it.each(['not-json', 'no-answer'] as const)('takes a read that ends in %s for a failed one', async (how) => {
      down = how;
      await open(successAt(locale));
      expectOutcome('counted', null);
    });

    it('matches a code typed with a # and in small letters', async () => {
      down = 'error';
      await open(`/${locale}/checkout/success?code=%23${CODE.toLowerCase()}`);
      expectOutcome('counted', null);
    });

    it('counts a cash order once, not again after a reload', async () => {
      down = 'error';
      await open(successAt(locale));
      cleanup();
      await open(successAt(locale));
      expect(screen.getByText('error page')).toBeInTheDocument();
      expect(track).toHaveBeenCalledOnce();
      expect(useCartStore.getState().lines).toEqual([]);
    });
  });

  /** `ask`, then the browser: its forward, its rest, or the error page. */
  const follow = async (address: string): Promise<string | undefined> => {
    const answer = await ask(address).catch(() => ({ page: null }));
    if ('to' in answer) return answer.to;
    replace.mockClear();
    if (address.includes('/checkout/success')) {
      try {
        render(<>{answer.page}</>);
      } catch {
        // The error page.
      }
      cleanup();
    }
    return replace.mock.calls[0]?.[0];
  };
  /**
   * The success and QR pages forward to each other, the server's way and the browser's. From either address, every state
   * must come to rest: with the route answering, and with it failing.
   */
  it.each(paymentMethodTypeSchema.options.flatMap((method) => paymentStatusSchema.options.flatMap((status) =>
    (['placed', 'cancelled'] as const).map((state) => [method, status, state] as const))))(
    'never sends a %s %s %s order round in a circle', async (method, status, state) => {
      order = orderWith(method, status, state);
      vi.spyOn(console, 'error').mockImplementation(() => {});
      // `failing` stays down for the whole walk: neither page's reads, both, or one page's alone.
      for (const reads of [[], ['success', 'qr'], ['qr'], ['success']] as const) {
        for (const start of [successAt(locale), qrAt(locale)]) {
          failing = reads;
          sessionStorage.clear();
          save({ paymentMethod: method });
          const walked = [start];
          for (let to = await follow(start); to && to !== `/${locale}/cart`; to = await follow(to)) {
            expect(walked, `failing [${reads}]: ${walked.join(' → ')} → ${to}`).not.toContain(to);
            walked.push(to);
          }
        }
      }
    },
  );

  it.each(['error', 'not-found'] as const)('rests on the error page when only the QR page can read a paid QR order (%s), counting nothing', async (how) => {
    order = orderWith('qr', 'paid');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    failing = ['success'];
    failsWith = how;
    save({ paymentMethod: 'qr' });
    const walked = [successAt(locale)];
    for (let to = await follow(walked[0]); to && walked.length < 6; to = await follow(to)) walked.push(to);
    expect(walked).toEqual([successAt(locale), qrAt(locale), markedAt(locale)]);
    await expect(ask(markedAt(locale))).rejects.toThrow('Success order read failed');
    expect(track).not.toHaveBeenCalled();
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(sessionStorage.getItem('vivimoon-last-order')).not.toBeNull();
  });

  // The one order both pages can forward: a failed read sends it to its QR page, and a read there sends it back.
  it('comes to rest for a paid QR order after two forwards at most, however the reads come and go', async () => {
    order = orderWith('qr', 'paid');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const early = 3;
    for (let pattern = 0; pattern < 2 ** early; pattern++) {
      for (const settled of [[], ['success', 'qr'], ['success']] as const) {
        flickering = Array.from({ length: early }, (_, i) => Boolean(pattern & (1 << i)));
        failing = settled;
        sessionStorage.clear();
        save({ paymentMethod: 'qr' });
        let hops = 0;
        for (let to = await follow(successAt(locale)); to && hops <= 2; to = await follow(to)) hops++;
        expect(hops, `reads ${pattern.toString(2)}, then down: [${settled}]`).toBeLessThanOrEqual(2);
      }
    }
  });

  const headOf = (query: Record<string, string>) => generateMetadata({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(query) });

  it('keeps the code out of the Referer header, and the page out of search engines', async () => {
    order = orderWith('cod', 'pending');
    expect(await headOf({ code: CODE })).toEqual({
      title: getDictionary(locale).orderSuccess.title, referrer: 'no-referrer', robots: { index: false, follow: false },
    });
  });

  // The error page may follow, for an unpaid QR order too: its tab must not say the order succeeded.
  it('does not say in the tab that the order succeeded when the read failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const title = getDictionary(locale).checkout.title;
    down = 'error';
    expect(await headOf({ code: CODE })).toEqual({ title, referrer: 'no-referrer', robots: { index: false, follow: false } });
    down = undefined;
    order = null;
    expect(await headOf({ code: CODE, from: 'qr' })).toMatchObject({ title });
  });

  it.each([['an unknown code', { code: CODE }], ['no code', {}]])('names the tab as before for %s', async (_, query) => {
    order = null;
    expect(await headOf(query)).toMatchObject({ title: getDictionary(locale).orderSuccess.title });
  });
});

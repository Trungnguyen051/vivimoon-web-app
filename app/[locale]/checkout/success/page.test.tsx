import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Component, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { cleanup, render, screen } from '@testing-library/react';
import { getURLFromRedirectError } from 'next/dist/client/components/redirect';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import { useCartStore } from '@/features/cart/cart-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import { paymentMethodTypeSchema, paymentStatusSchema } from '@/lib/api/schemas/payments';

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
/** The order the reads answer with; `null` is a code no order has. */
let order: PaymentOrder | null;
/** How the read fails, when it does: a 500 with the route's answer, one that is not JSON, or no answer at all. */
let down: 'error' | 'not-json' | 'no-answer' | undefined;
/** Which page's reads fail; both pages ask the same route. */
let asking: 'success' | 'qr';
let failing: ReadonlyArray<typeof asking>;
/** Whether each next read fails, before `failing` takes over. */
let flickering: boolean[];
const orderWith = (method: Method, status: Status, state: 'placed' | 'cancelled' = 'placed'): PaymentOrder => ({
  id: 'order-1', code: CODE, status: state, lines: [], placedAt: '2026-12-01T00:00:00.000Z', payment: { method, status },
  totals: { subtotal: 0, discount: 0, shipping: 0, total: 0, currency: 'VND', appliedVouchers: [] },
  address: { recipient: 'A', phone: '0912345678', line1: 'B', ward: 'C', province: 'D' },
});
vi.mock('@/lib/api/server-fetch', () => ({
  fetchViaSelf: async () => {
    const how = down ?? (flickering.shift() ?? failing.includes(asking) ? 'error' : undefined);
    if (how === 'no-answer') throw new TypeError('fetch failed');
    if (how === 'not-json') return new Response('<html>Bad gateway</html>', { status: 502 });
    if (how) return Response.json({ ok: false, error: { code: 'server', message: 'down' } }, { status: 500 });
    return order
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
const heading = (locale: Locale) => screen.queryByRole('heading', { name: getDictionary(locale).orderSuccess.title });

const line = { lineKey: 'l1', productId: 'p1', variantId: 'v1', name: 'Lens', sku: 'S', unitPrice: 100_000, currency: 'VND' as const, quantity: 1 };
/** What checkout saves for an order, as `overrides` say it differs. */
const save = (overrides: Record<string, unknown> = {}) => sessionStorage.setItem('vivimoon-last-order', JSON.stringify(
  { orderId: CODE, currency: 'VND', value: 100_000, lines: [line], isBuyNow: false, paymentMethod: 'cod', ...overrides },
));

/** What checkout left behind for this order: its snapshot, and the line it was placed with still in the cart. */
beforeEach(() => {
  track.mockClear();
  replace.mockClear();
  down = undefined;
  failing = [];
  flickering = [];
  sessionStorage.clear();
  useCartStore.setState({ lines: [line], hydrated: true, buyNowLine: null });
  save();
});

describe.each(locales)('Success page (%s)', (locale) => {
  it.each([
    ['a paid QR order', 'qr', 'paid'],
    ['a cash order', 'cod', 'pending'],
    ['a delivered cash order', 'cod', 'paid'],
    ['an e-wallet order', 'ewallet', 'pending'],
  ] as const)('thanks the shopper for %s, counts the purchase once and empties the cart', async (_, method, status) => {
    order = orderWith(method, status);
    const answer = await ask(successAt(locale));
    expect(answer).not.toHaveProperty('to');
    render((answer as { page: React.ReactNode }).page);
    expect(heading(locale)).toBeInTheDocument();
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'purchase', params: expect.objectContaining({ transaction_id: CODE, value: 100_000 }) });
    expect(useCartStore.getState().lines).toEqual([]);
    expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
  });

  // The redirect is the server's: no element comes back, so the view whose effect counts and empties never exists.
  it.each(['pending', 'expired'] as const)('sends a %s QR order to its QR page before anything is drawn or counted', async (status) => {
    order = orderWith('qr', status);
    const answer = await ask(successAt(locale));
    if ('page' in answer) render(answer.page);
    expect.soft(answer).toEqual({ to: qrAt(locale) });
    expect.soft(heading(locale)).not.toBeInTheDocument();
    expect.soft(track).not.toHaveBeenCalled();
    expect.soft(useCartStore.getState().lines).toHaveLength(1);
    expect.soft(sessionStorage.getItem('vivimoon-last-order')).not.toBeNull();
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
    afterEach(() => { vi.restoreAllMocks(); });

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
      expect.soft(replace.mock.calls, 'forwarded').toEqual(outcome === 'forwarded' ? [[qrAt(locale)]] : []);
      if (outcome === 'counted') {
        expect.soft(track).toHaveBeenCalledExactlyOnceWith({ name: 'purchase', params: expect.objectContaining({ transaction_id: CODE, value: 100_000 }) });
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
      const saved = put(entry);
      await open(`/${locale}/checkout/success`);
      expectOutcome(outcome, saved);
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
      // `failing` stays down for the whole walk. The two pages read one route, so it fails for both; `qr` alone is the other page's error page.
      for (const reads of [[], ['success', 'qr'], ['qr']] as const) {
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
      vi.restoreAllMocks();
    },
  );

  // The one order both pages can forward: a failed read sends it to its QR page, and a read there sends it back.
  it('comes to rest for a paid QR order however the reads come and go before they settle', async () => {
    order = orderWith('qr', 'paid');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const early = 5;
    for (let pattern = 0; pattern < 2 ** early; pattern++) {
      for (const settled of [[], ['success', 'qr']] as const) {
        flickering = Array.from({ length: early }, (_, i) => Boolean(pattern & (1 << i)));
        failing = settled;
        sessionStorage.clear();
        save({ paymentMethod: 'qr' });
        let hops = 0;
        for (let to = await follow(successAt(locale)); to && hops <= early + 2; to = await follow(to)) hops++;
        expect(hops, `reads ${pattern.toString(2)}, then ${settled.length ? 'down' : 'up'}`).toBeLessThanOrEqual(early + 2);
      }
    }
    vi.restoreAllMocks();
  });

  it('keeps the code out of the Referer header, and the page out of search engines', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ locale }) })).toEqual({
      title: getDictionary(locale).orderSuccess.title, referrer: 'no-referrer', robots: { index: false, follow: false },
    });
  });
});

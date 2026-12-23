import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { getURLFromRedirectError } from 'next/dist/client/components/redirect';
import { isRedirectError } from 'next/dist/client/components/redirect-error';
import { useCartStore } from '@/features/cart/cart-store';
import { getDictionary } from '@/lib/i18n/dictionaries';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));

type Method = 'qr' | 'cod' | 'ewallet';
type Status = 'pending' | 'paid' | 'expired';
const CODE = 'VVM-ABC123';
/** The order the reads answer with; `null` is a code no order has. */
let order: object | null;
const orderWith = (method: Method, status: Status, state: 'placed' | 'cancelled' = 'placed') => ({
  code: CODE, status: state, lines: [], placedAt: '2026-12-01T00:00:00.000Z', payment: { method, status },
  totals: { subtotal: 0, discount: 0, shipping: 0, total: 0, currency: 'VND', appliedVouchers: [] },
  address: { recipient: 'A', phone: '0912345678', line1: 'B', ward: 'C', province: 'D' },
});
vi.mock('@/lib/api/server-fetch', () => ({
  fetchViaSelf: async () => (order
    ? Response.json({ ok: true, data: order })
    : Response.json({ ok: false, error: { code: 'not_found', message: 'no order' } }, { status: 404 })),
}));

const { default: SuccessPage, generateMetadata } = await import('./page');
const { default: QrTransferPage } = await import('../(flow)/qr/[code]/page');

/** Where an address forwards to, or what it draws there. */
async function ask(address: string): Promise<{ to: string } | { page: React.ReactNode }> {
  const url = new URL(address, 'https://vivimoon.test');
  const qr = url.pathname.match(/\/checkout\/qr\/(.+)$/);
  try {
    return {
      page: qr
        ? await QrTransferPage({ params: Promise.resolve({ locale: 'vi', code: qr[1] }) })
        : await SuccessPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve(Object.fromEntries(url.searchParams)) }),
    };
  } catch (error) {
    if (isRedirectError(error)) return { to: getURLFromRedirectError(error) };
    throw error;
  }
}

const SUCCESS = `/vi/checkout/success?code=${CODE}`;
const QR = `/vi/checkout/qr/${CODE}`;
const heading = () => screen.queryByRole('heading', { name: getDictionary('vi').orderSuccess.title });

/** What checkout left behind for this order: its snapshot, and the line it was placed with still in the cart. */
beforeEach(() => {
  track.mockClear();
  sessionStorage.clear();
  const line = { lineKey: 'l1', productId: 'p1', variantId: 'v1', name: 'Lens', sku: 'S', unitPrice: 100_000, currency: 'VND' as const, quantity: 1 };
  useCartStore.setState({ lines: [line], hydrated: true, buyNowLine: null });
  sessionStorage.setItem('vivimoon-last-order', JSON.stringify({ orderId: CODE, currency: 'VND', value: 100_000, lines: [line] }));
});

describe('Success page', () => {
  it.each([
    ['a paid QR order', 'qr', 'paid'],
    ['a cash order', 'cod', 'pending'],
    ['a delivered cash order', 'cod', 'paid'],
    ['an e-wallet order', 'ewallet', 'pending'],
  ] as const)('thanks the shopper for %s, counts the purchase once and empties the cart', async (_, method, status) => {
    order = orderWith(method, status);
    const answer = await ask(SUCCESS);
    expect(answer).not.toHaveProperty('to');
    render((answer as { page: React.ReactNode }).page);
    expect(heading()).toBeInTheDocument();
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'purchase', params: expect.objectContaining({ transaction_id: CODE, value: 100_000 }) });
    expect(useCartStore.getState().lines).toEqual([]);
    expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
  });

  // The redirect is the server's: no element comes back, so the view whose effect counts and empties never exists.
  it.each(['pending', 'expired'] as const)('sends a %s QR order to its QR page before anything is drawn or counted', async (status) => {
    order = orderWith('qr', status);
    const answer = await ask(SUCCESS);
    if ('page' in answer) render(answer.page);
    expect.soft(answer).toEqual({ to: QR });
    expect.soft(heading()).not.toBeInTheDocument();
    expect.soft(track).not.toHaveBeenCalled();
    expect.soft(useCartStore.getState().lines).toHaveLength(1);
    expect.soft(sessionStorage.getItem('vivimoon-last-order')).not.toBeNull();
  });

  it.each(['pending', 'paid', 'expired'] as const)('sends a cancelled order (%s) to the cart instead of thanking the shopper for it', async (status) => {
    order = orderWith('qr', status, 'cancelled');
    expect(await ask(SUCCESS)).toEqual({ to: '/vi/cart' });
    expect(track).not.toHaveBeenCalled();
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  it('thanks the shopper without the order’s details for a code no order has', async () => {
    order = null;
    const answer = await ask(SUCCESS);
    render((answer as { page: React.ReactNode }).page);
    expect(heading()).toBeInTheDocument();
    expect(screen.queryByText(`#${CODE}`)).not.toBeInTheDocument();
  });

  /** The success and QR pages forward to each other: from either address, every state must come to rest. */
  it.each((['qr', 'cod', 'ewallet'] as const).flatMap((method) => (['pending', 'paid', 'expired'] as const).flatMap((status) =>
    (['placed', 'cancelled'] as const).map((state) => [method, status, state] as const))))(
    'never sends a %s %s %s order round in a circle', async (method, status, state) => {
      order = orderWith(method, status, state);
      for (const start of [SUCCESS, QR]) {
        const walked = [start];
        for (let answer = await ask(start); 'to' in answer && answer.to !== '/vi/cart'; answer = await ask(answer.to)) {
          expect(walked, `${start} → ${walked.join(' → ')}`).not.toContain(answer.to);
          walked.push(answer.to);
        }
      }
    },
  );

  it('keeps the code out of the Referer header, and the page out of search engines', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ locale: 'vi' }) })).toEqual({
      title: 'Đặt hàng thành công!', referrer: 'no-referrer', robots: { index: false, follow: false },
    });
  });
});

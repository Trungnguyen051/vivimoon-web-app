import { describe, it, expect, beforeEach } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import { SuccessView } from './success-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import { productListPath } from '@/lib/products/listing-url';
import { products } from '@/content/mock';
import type { PaymentOrder } from '@/lib/api/schemas/orders';

const dict = getDictionary('vi');
const t = dict.orderSuccess;
const CARD = { title: 'Bạn sắp lên hạng Vip Vilenser', body: 'Còn 3.750.000đ nữa để lên SVIP Vilenser — giảm 15% mọi đơn và được tặng 01 đôi lens 6 tháng vào tháng sinh nhật' };

function order(overrides: Partial<PaymentOrder> = {}): PaymentOrder {
  return {
    id: 'o1', code: 'VVM-ABC123', status: 'placed', placedAt: '2026-09-30T03:00:00Z',
    lines: [{ lineKey: 'l1', variantId: 'v1', quantity: 1, unitPrice: 578_000, lineTotal: 578_000, currency: 'VND' }],
    totals: { subtotal: 578_000, discount: 0, appliedVouchers: [], shipping: 0, total: 578_000, currency: 'VND' },
    address: { recipient: 'Nguyễn Thu Hà', phone: '0912345678', line1: '1 Trần Duy Hưng', ward: 'Dịch Vọng', province: 'HN' },
    shippingMethod: 'standard',
    payment: { method: 'qr', status: 'paid', intent: { id: 'pi-1', method: 'qr', status: 'paid', qrCode: 'vivimoon-qr:pi-1' } },
    loyaltyCard: CARD,
    ...overrides,
  };
}

async function renderView(o: PaymentOrder | null = order(), lenses = products.slice(0, 3)) {
  await act(async () => {
    render(<SuccessView order={o} lenses={lenses} locale="vi" dict={dict} />);
  });
}

beforeEach(() => {
  sessionStorage.clear();
  useCartStore.setState({ lines: [], hydrated: true, buyNowLine: null });
});

describe('SuccessView (#415)', () => {
  it.each([
    { left: 'this order', orderId: 'VVM-ABC123', lines: [] },
    { left: 'an older order, unpaid', orderId: 'VVM-OLDER1', lines: ['l1'] },
  ])('takes out the lines of the order it shows only: the note checkout left is of $left (#508)', async ({ orderId, lines }) => {
    const line = { lineKey: 'l1', productId: 'p1', variantId: 'v1', name: 'Aqua', sku: 'S1', unitPrice: 578_000, currency: 'VND' as const, quantity: 1 };
    useCartStore.setState({ lines: [line] });
    sessionStorage.setItem('vivimoon-last-order', JSON.stringify({ orderId, currency: 'VND', value: 578_000, lines: [line], isBuyNow: false }));
    await renderView();
    expect(useCartStore.getState().lines.map((l) => l.lineKey)).toEqual(lines);
  });

  it('draws the title, the code with its copy button and both buttons, each followed', async () => {
    await renderView();
    expect(screen.getByRole('heading', { level: 1, name: t.title })).toBeInTheDocument();
    expect(screen.getByText('#VVM-ABC123')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.copyCode })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: t.track })).toHaveAttribute('href', '/vi/orders/track?code=VVM-ABC123');
    expect(screen.getByRole('link', { name: t.continue })).toHaveAttribute('href', productListPath('vi'));
  });

  it('draws the support card with four social pictures that are not links', async () => {
    await renderView();
    const card = screen.getByRole('region', { name: t.support.title });
    expect(within(card).getByText(t.support.body)).toBeInTheDocument();
    expect(within(card).getAllByRole('img').map((i) => i.getAttribute('aria-label'))).toEqual(['Zalo', 'Facebook', 'TikTok', 'Instagram']);
    expect(within(card).queryByRole('link')).toBeNull();
  });

  it('draws the loyalty card from the read, with its button to /loyalty', async () => {
    await renderView();
    const card = screen.getByRole('region', { name: CARD.title });
    expect(within(card).getByText(CARD.body)).toBeInTheDocument();
    expect(within(card).getByRole('link')).toHaveAttribute('href', '/vi/loyalty');
    expect(within(card).getByText(t.loyalty.explorePoints)).toBeInTheDocument();
    expect(within(card).getByText(t.loyalty.exploreTiers)).toBeInTheDocument();
  });

  it('leaves the loyalty card out when the read carries none', async () => {
    await renderView(order({ loyaltyCard: undefined }));
    expect(screen.queryByText(t.loyalty.explorePoints)).toBeNull();
    expect(screen.getByRole('region', { name: t.support.title })).toBeInTheDocument();
  });

  it('draws the product row with quick-add, and leaves it out when empty', async () => {
    await renderView();
    const row = screen.getByRole('region', { name: t.more });
    expect(within(row).getAllByRole('link').length).toBeGreaterThan(0);
    expect(within(row).getAllByRole('button').length).toBeGreaterThan(0);
  });

  it('has no product row for an empty read', async () => {
    await renderView(order(), []);
    expect(screen.queryByRole('region', { name: t.more })).toBeNull();
  });

  it('shows no code line and no loyalty card for a missing or unknown code, and the rest', async () => {
    await renderView(null);
    expect(screen.getByRole('heading', { level: 1, name: t.title })).toBeInTheDocument();
    expect(screen.queryByText(/^#/)).toBeNull();
    expect(screen.queryByRole('button', { name: t.copyCode })).toBeNull();
    expect(screen.queryByText(t.loyalty.explorePoints)).toBeNull();
    expect(screen.getByRole('link', { name: t.track })).toHaveAttribute('href', '/vi/orders/track');
    expect(screen.getByRole('region', { name: t.support.title })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: t.more })).toBeInTheDocument();
  });

  it('draws nothing of the removed blocks', async () => {
    await renderView();
    expect(screen.queryByRole('list', { name: dict.orderDetail.status })).toBeNull();
    expect(screen.queryByText(/Zalo 0912/)).toBeNull();
    expect(screen.queryByText('Chuẩn bị cho lần đeo đầu tiên')).toBeNull();
    expect(screen.queryByText(/Thông tin đơn hàng/)).toBeNull();
    expect(screen.queryByText('Nguyễn Thu Hà')).toBeNull();
  });
});

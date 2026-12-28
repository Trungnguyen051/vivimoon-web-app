import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QrTransferView } from './qr-transfer-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import type { CartLine } from '@/lib/api/schemas/cart';
import { lastToast, resetToasts } from '@/tests/toasts';
import { atWidth } from '@/tests/at-width';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, push }) }));

const dict = getDictionary('vi');
const t = dict.qrPayment;
const PLACED = Date.parse('2026-11-13T10:00:00Z');

function order(overrides: Partial<PaymentOrder['payment']> = {}): PaymentOrder {
  return {
    id: 'o1', code: 'VVM-ABC123', status: 'placed', placedAt: new Date(PLACED).toISOString(),
    lines: [1, 2, 3].map((n) => ({ lineKey: `l${n}`, variantId: `v${n}`, quantity: 1, unitPrice: 100_000, lineTotal: 100_000, currency: 'VND' as const })),
    totals: { subtotal: 300_000, discount: 30_000, appliedVouchers: [], shipping: 0, total: 270_000, currency: 'VND' },
    address: { recipient: 'Nguyễn Thu Hà', phone: '0912345678', line1: '1 Trần Duy Hùng', ward: 'Trung Hoà', province: 'Hà Nội' },
    payment: { method: 'qr', status: 'pending', intent: { id: 'pi-1', method: 'qr', status: 'pending', qrCode: 'vivimoon-qr:pi-1' }, ...overrides },
  };
}
const LINES: CartLine[] = [1, 2, 3].map((n) => ({
  lineKey: `l${n}`, productId: `p${n}`, variantId: `v${n}`, name: `Kính ${n}`, sku: `sku${n}`, unitPrice: 100_000, currency: 'VND', quantity: 1,
}));

function renderAt(ms: number, o = order(), label: string | undefined = 'Hoả tốc (1-2 giờ)') {
  vi.setSystemTime(PLACED + ms);
  return render(<QrTransferView order={o} lines={LINES} shippingLabel={label} now={PLACED + ms} locale="vi" dict={dict} />);
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}
const sent = (fetch: ReturnType<typeof vi.fn>) => JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);

describe('QrTransferView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    replace.mockReset();
    push.mockReset();
    resetToasts();
    atWidth(true);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("counts down from the order's placed time, so a reload resumes it", () => {
    renderAt(8_000);
    expect(screen.getByRole('timer')).toHaveTextContent('14:52');
    expect(screen.getByText(t.qrPlaceholder)).toBeInTheDocument();
    expect(screen.getByText(t.scanHint)).toBeInTheDocument();
  });

  it('draws no bank details, save-image or switch to COD', () => {
    renderAt(0);
    for (const gone of ['Lưu ảnh QR', 'Đổi sang COD', 'Số tài khoản', 'Cần hỗ trợ', 'Giao tới']) expect(screen.queryByText(new RegExp(gone))).toBeNull();
  });

  it('"Chuyển khoản thành công" confirms the payment and goes to success', async () => {
    const fetch = vi.fn(async () => json({ ok: true, data: order() }));
    vi.stubGlobal('fetch', fetch);
    renderAt(0);
    await userEvent.setup().click(screen.getByRole('button', { name: t.paid }));
    expect(sent(fetch)).toEqual({ code: 'VVM-ABC123', action: 'confirm' });
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/vi/checkout/success?code=VVM-ABC123'));
  });

  it('a shopper who pressed Back before the payment was confirmed keeps the page they are on in the history (#566)', async () => {
    window.history.replaceState(null, '', '/vi/checkout/qr/VVM-ABC123');
    vi.stubGlobal('fetch', vi.fn(async () => {
      window.history.replaceState(null, '', '/vi/cart');
      return json({ ok: true, data: order() });
    }));
    renderAt(0);
    await userEvent.setup().click(screen.getByRole('button', { name: t.paid }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/vi/checkout/success?code=VVM-ABC123'));
    expect(replace).not.toHaveBeenCalled();
  });

  it('"Huỷ đơn hàng" asks first, and "Bỏ qua" keeps the order without sending anything', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    renderAt(0);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: t.cancel }));
    const dialog = within(await screen.findByRole('alertdialog'));
    expect(dialog.getByText(t.cancelTitle)).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: t.cancelKeep }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(fetch).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it.each(['{Escape}', 'X'])('the cancel question stays on a tap outside, and %s closes it, focus back on its button', async (how) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderAt(PLACED);
    const ask = screen.getByRole('button', { name: t.cancel });
    await user.click(ask);
    const dialog = await screen.findByRole('alertdialog', { name: t.cancelTitle });

    await user.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    if (how === 'X') await user.click(within(dialog).getByRole('button', { name: dict.common.close }));
    else await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    await waitFor(() => expect(ask).toHaveFocus());
  });

  it('confirming the dialog cancels, then lands on the cart with the toast', async () => {
    const fetch = vi.fn(async () => json({ ok: true, data: { ...order(), status: 'cancelled' } }));
    vi.stubGlobal('fetch', fetch);
    renderAt(0);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: t.cancel }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: t.cancel }));
    expect(sent(fetch)).toEqual({ code: 'VVM-ABC123', action: 'cancel' });
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/vi/cart'));
    expect(lastToast()).toMatchObject({ tone: 'success', message: 'Đã huỷ đơn hàng' });
  });

  it('a cancel drops the purchase snapshot so the success page cannot report it', async () => {
    sessionStorage.setItem('vivimoon-last-order', '{}');
    vi.stubGlobal('fetch', vi.fn(async () => json({ ok: true, data: { ...order(), status: 'cancelled' } })));
    renderAt(0);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: t.cancel }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: t.cancel }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/vi/cart'));
    expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
  });

  it('says so when the cancel is refused, and stays', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ ok: false, error: { code: 'conflict', message: 'x' } }, 409)));
    renderAt(0);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: t.cancel }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: t.cancel }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.failed);
    expect(replace).not.toHaveBeenCalled();
    expect(lastToast()).toBeUndefined();
  });

  // Paid or cancelled in another tab, or the answer to the first press was lost (B6): the POST is refused, the order says why.
  const refusedOver = (now: PaymentOrder) => vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => (
    init?.method === 'POST' ? json({ ok: false, error: { code: 'conflict', message: 'x' } }, 409) : json({ ok: true, data: now }))));
  const press = async (action: 'confirm' | 'cancel') => {
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: action === 'confirm' ? t.paid : t.cancel }));
    if (action === 'cancel') await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: t.cancel }));
  };

  it.each(['confirm', 'cancel'] as const)('goes on to the success page when the order is paid already: %s', async (action) => {
    refusedOver(order({ status: 'paid' }));
    renderAt(0);
    await press(action);
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/vi/checkout/success?code=VVM-ABC123'));
    expect(screen.queryByText(t.failed)).toBeNull();
    expect(lastToast()).toBeUndefined();
  });

  it.each(['confirm', 'cancel'] as const)('goes to the cart, and says why, when the order is cancelled already: %s', async (action) => {
    sessionStorage.setItem('vivimoon-last-order', JSON.stringify([{ orderId: 'VVM-ABC123', lines: [] }]));
    refusedOver({ ...order(), status: 'cancelled' });
    renderAt(0);
    await press(action);
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/vi/cart'));
    expect(lastToast()).toMatchObject({ tone: 'success', message: t.cancelled });
    expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull();
  });

  it('says so when a waiting order refuses the confirm, and the button works again', async () => {
    refusedOver(order());
    renderAt(0);
    await press('confirm');
    expect(await screen.findByRole('alert')).toHaveTextContent(t.failed);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: t.paid })).toBeEnabled();
  });

  it('the cancel button is off but holds focus while the cancel is sent, and after it fails', async () => {
    let answer!: (response: Response) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => { answer = resolve; })));
    renderAt(0);
    const user = userEvent.setup();
    const ask = screen.getByRole('button', { name: t.cancel });
    await user.click(ask);
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: t.cancel }));
    await waitFor(() => expect(ask).toHaveFocus());
    // jsdom lets a `disabled` button hold focus and a browser does not, so the attribute is what is checked.
    expect(ask).not.toHaveAttribute('disabled');
    expect(ask).toHaveAttribute('aria-disabled', 'true');
    answer(json({ ok: false, error: { code: 'internal', message: 'x' } }, 500));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.failed);
    expect(ask).toHaveFocus();
  });

  it('focus goes to the cancel button even when the tap did not focus it, as in Safari', async () => {
    renderAt(0);
    const ask = screen.getByRole('button', { name: t.cancel });
    fireEvent.click(ask); // a bare click moves no focus
    await userEvent.setup().click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: t.cancelKeep }));
    await waitFor(() => expect(ask).toHaveFocus());
  });

  it('shows the expired message once the hold is up, with "Tạo mã QR mới" in place of the confirm and cancel kept', () => {
    renderAt(15 * 60_000);
    expect(screen.getByRole('alert')).toHaveTextContent(t.expiredTitle);
    expect(screen.queryByRole('timer')).toBeNull();
    expect(screen.queryByRole('button', { name: t.paid })).toBeNull();
    expect(screen.getByRole('button', { name: t.newQr })).toBeEnabled();
    expect(screen.getByRole('button', { name: t.cancel })).toBeEnabled();
  });

  it('a new QR restarts the countdown', async () => {
    const renewedAt = new Date(PLACED + 20 * 60_000).toISOString();
    vi.stubGlobal('fetch', vi.fn(async () => json({ ok: true, data: order({ renewedAt }) })));
    renderAt(20 * 60_000, order({ status: 'expired' }));
    await userEvent.setup().click(screen.getByRole('button', { name: t.newQr }));
    expect(await screen.findByRole('timer')).toHaveTextContent('15:00');
    expect(replace).not.toHaveBeenCalled();
  });

  it('a new QR made in another tab already is the one shown, with no message', async () => {
    refusedOver(order({ renewedAt: new Date(PLACED + 20 * 60_000).toISOString() }));
    renderAt(20 * 60_000, order({ status: 'expired' }));
    await userEvent.setup().click(screen.getByRole('button', { name: t.newQr }));
    expect(await screen.findByRole('timer')).toHaveTextContent('15:00');
    expect(screen.queryByText(t.failed)).toBeNull();
    expect(screen.getByRole('button', { name: t.paid })).toBeEnabled();
  });

  it('the order card: recipient, phone, address, the option on desktop, the lines and the figures', () => {
    renderAt(0);
    const card = within(screen.getByRole('region', { name: t.card }));
    expect(card.getByText('Nguyễn Thu Hà')).toBeInTheDocument();
    expect(card.getByText('0912345678')).toBeInTheDocument();
    expect(card.getByText('1 Trần Duy Hùng, Trung Hoà, Hà Nội')).toBeInTheDocument();
    expect(card.getByText('Hoả tốc (1-2 giờ)')).toBeInTheDocument();
    expect(card.getAllByText(/^Kính \d$/)).toHaveLength(3);
    expect(card.getByText('Tổng thanh toán').nextSibling).toHaveTextContent('270.000');
    expect(card.queryByRole('button')).toBeNull();
  });

  it('desktop holds every line in a card that scrolls them', () => {
    renderAt(0);
    expect(screen.getByTestId('qr-lines')).toHaveClass('lg:overflow-y-auto');
    expect(screen.queryByText(/Xem thêm/)).toBeNull();
  });

  it('a phone shows two lines and "Xem thêm 1 sản phẩm", which shows the rest and becomes "Thu gọn"', async () => {
    atWidth(false);
    renderAt(0);
    expect(screen.getAllByText(/^Kính \d$/)).toHaveLength(2);
    expect(screen.queryByText('Hoả tốc (1-2 giờ)')).toBeInTheDocument(); // hidden by CSS below lg, not removed
    const user = userEvent.setup();
    const more = screen.getByRole('button', { name: 'Xem thêm 1 sản phẩm' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    const list = document.getElementById(more.getAttribute('aria-controls')!)!;
    expect(list).not.toBeVisible();
    await user.click(more);
    expect(screen.getAllByText(/^Kính \d$/)).toHaveLength(3);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(more).toHaveAttribute('aria-controls', list.id);
    expect(list).toContainElement(screen.getByText('Kính 3'));
    expect(list).not.toHaveAttribute('tabindex'); // focus stays on the button here
    await user.click(screen.getByRole('button', { name: t.showLess }));
    expect(screen.getAllByText(/^Kính \d$/)).toHaveLength(2);
  });
});

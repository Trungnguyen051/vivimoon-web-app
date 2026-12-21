import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withProducts } from '@/components/commerce/history-lines';
import { useToastStore } from '@/features/toast/toast-store';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { requests, stubOrderApi } from '@/tests/support/order-api';
import { OrderDetail } from './order-detail';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }), usePathname: () => '/vi/account/orders/order-seed-1' }));

const dict = getDictionary('vi');

async function renderDetail(id: string) {
  const order = (await mockOrders.get(id))!;
  const view = <OrderDetail order={order} lines={[]} locale="vi" dict={dict} signedIn />;
  const ui = render(view);
  return { order, ui };
}

const pill = () => document.querySelector('[data-status]')!;
const barButtons = () => within(document.querySelector('[data-sticky-bar]') as HTMLElement).getAllByRole('button').map((b) => b.textContent);

beforeEach(() => useToastStore.setState({ toast: null, open: false }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('OrderDetail cancel and "Đã nhận được hàng" (spec #425)', () => {
  it('cancels from the pop-up: the pill, the timeline and the bar change where they are, and the toast shows', async () => {
    const fetchMock = stubOrderApi();
    const { order } = await renderDetail('order-seed-1');
    expect(pill()).toHaveAttribute('data-status', 'pending');
    expect(screen.getByRole('list', { name: dict.orderDetail.status })).toBeInTheDocument();
    expect(barButtons()).toEqual([dict.orders.cancel.action]);

    await userEvent.click(screen.getByRole('button', { name: dict.orders.cancel.action }));
    const popup = within(await screen.findByRole('dialog', { name: fill(dict.orders.cancel.title, { code: order.code }) }));
    await userEvent.click(popup.getByRole('radio', { name: dict.orders.cancel.reasons.duplicate }));
    await userEvent.click(popup.getByRole('button', { name: dict.orders.cancel.confirm }));

    await waitFor(() => expect(pill()).toHaveAttribute('data-status', 'cancelled'));
    expect(requests(fetchMock)).toEqual([['/api/orders/order-seed-1/cancel', { reason: 'duplicate' }]]);
    // A cancelled order draws its pill and no steps; the bar keeps only "Mua lại".
    expect(screen.queryByRole('list', { name: dict.orderDetail.status })).not.toBeInTheDocument();
    expect(barButtons()).toEqual([dict.orders.buyAgain]);
    expect(useToastStore.getState().toast).toMatchObject({ tone: 'neutral', message: fill(dict.orders.cancel.done, { code: order.code }) });
    // The button that opened the pop-up is gone: focus goes to the bar, not the page.
    await waitFor(() => expect(screen.getByRole('button', { name: dict.orders.buyAgain })).toHaveFocus());
  });

  it('a refused cancel leaves the order as it was and the line in the pop-up', async () => {
    stubOrderApi(() => ({ ok: false, error: { code: 'conflict', message: 'x' } }));
    await renderDetail('order-seed-2');
    await userEvent.click(screen.getByRole('button', { name: dict.orders.cancel.action }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: dict.orders.cancel.confirm }));
    expect(await screen.findByText(dict.orders.cancel.errors.conflict)).toBeInTheDocument();
    expect(pill()).toHaveAttribute('data-status', 'packing');
    // The page behind the open pop-up is hidden from the accessibility tree: read the bar from the DOM.
    expect([...document.querySelectorAll('[data-sticky-bar] button')].map((b) => b.textContent)).toEqual([dict.orders.cancel.action]);
  });

  it('marks a shipping order delivered where it is: "Đã giao", "Hoàn hàng" and "Mua lại" in the bar, and no toast', async () => {
    const fetchMock = stubOrderApi();
    await renderDetail('order-seed-3');
    expect(pill()).toHaveAttribute('data-status', 'shipping');
    expect(barButtons()).toEqual([dict.orders.received.action]);
    await userEvent.click(screen.getByRole('button', { name: dict.orders.received.action }));
    await waitFor(() => expect(pill()).toHaveAttribute('data-status', 'delivered'));
    expect(requests(fetchMock)).toEqual([['/api/orders/order-seed-3/received', undefined]]);
    expect(barButtons()).toEqual([dict.orderDetail.return.action, dict.orders.buyAgain]);
    expect(useToastStore.getState().toast).toBeNull();
  });

  it('a refused "Đã nhận được hàng" is a red toast and the order stays', async () => {
    stubOrderApi(() => ({ ok: false, error: { code: 'conflict', message: 'x' } }));
    await renderDetail('order-seed-3');
    await userEvent.click(screen.getByRole('button', { name: dict.orders.received.action }));
    await waitFor(() => expect(useToastStore.getState().toast).toMatchObject({ tone: 'error', message: dict.orders.received.errors.conflict }));
    expect(pill()).toHaveAttribute('data-status', 'shipping');
  });

  it('sends one request for two presses of "Đã nhận được hàng" in the same tick', async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    const fetchMock = stubOrderApi(async () => { await held; return undefined; });
    await renderDetail('order-seed-3');
    const button = screen.getByRole('button', { name: dict.orders.received.action });
    act(() => { fireEvent.click(button); fireEvent.click(button); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    release();
    await waitFor(() => expect(pill()).toHaveAttribute('data-status', 'delivered'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the lines in step: reading the order again after the cancel shows the cancelled one', async () => {
    stubOrderApi();
    const { order, ui } = await renderDetail('order-seed-1');
    await userEvent.click(screen.getByRole('button', { name: dict.orders.cancel.action }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: dict.orders.cancel.confirm }));
    await waitFor(() => expect(pill()).toHaveAttribute('data-status', 'cancelled'));
    // A reload: the server reads the order, which the backend now holds as cancelled.
    ui.unmount();
    const reread = (await mockOrders.get(order.id))!;
    render(<OrderDetail order={reread} lines={await withProducts(reread.lines)} locale="vi" dict={dict} signedIn />);
    expect(pill()).toHaveAttribute('data-status', 'cancelled');
    expect(screen.queryByRole('button', { name: dict.orders.cancel.action })).not.toBeInTheDocument();
  });
});

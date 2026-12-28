import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { OrderCard } from '@/app/[locale]/account/orders/order-card';
import { withProducts } from '@/components/commerce/history-lines';
import { mockOrders, resetMockOrdersState } from '@/lib/api/resources/orders/mock';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';

const dict = getDictionary('vi');
const t = dict.orders;

/** The seeded orders of member `u-001`: `order-seed-1` is waiting for confirmation, `-3` is shipping with two lines, `-4` is delivered, `-5` is cancelled. `-8`, of `u-002`, is returned and has a code as long as a real one. */
type Args = { id: 'order-seed-1' | 'order-seed-3' | 'order-seed-4' | 'order-seed-5' | 'order-seed-8'; moreLines?: boolean };

/**
 * One order of the history: code, status pill, date and count, the first two lines as checkout draws them, the total and the buttons its
 * actions allow ("Huỷ đơn hàng" with `cancel`, "Xem chi tiết" always, "Đã nhận được hàng" with `received`, "Mua lại" with `buy-again`). Order data
 * from `mockOrders`, so the actions are the mock's rule; the cancel and received answer from the mock through Mock Service Worker.
 * Desktop `1295:28419`, mobile `1355:25381`. For the whole page use `OrdersPage`.
 *
 * @summary The order card at 1440 and 375: waiting for confirmation, shipping with "Đã nhận được hàng", delivered with "Mua lại", and a long order with "Xem thêm".
 */
const meta = {
  title: 'Account/OrderCard',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D5), and D9 (the delivered pill's green text on its tint); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/orders' } } },
  decorators: [(Story) => <div className="-m-6 bg-neutral-6 p-4 lg:p-10"><Story /></div>],
  // The signed-in member: the cancel and received `POST`s (the handlers' session) read the store.
  beforeEach: () => {
    useSessionStore.setState({ user: { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678' }, status: 'authenticated' });
  },
  loaders: [
    async ({ args }) => {
      // The mock keeps a cancel or a received for the session: start every story from the seeded orders.
      resetMockOrdersState();
      const order = (await mockOrders.get(args.id))!;
      // The long order: the seeded two lines and a third of the same lens.
      const full = args.moreLines ? { ...order, lines: [...order.lines, { ...order.lines[0], lineKey: 'l3', quantity: 2, lineTotal: order.lines[0].unitPrice * 2 }] } : order;
      return { order: full, lines: await withProducts(full.lines) };
    },
  ],
  render: (_args, { loaded }) => (
    <>
      <OrderCard order={loaded.order} lines={loaded.lines} locale="vi" dict={dict} />
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** @summary Use to check an order waiting for confirmation at 1440 (1295:28419): the grey pill, "Huỷ đơn hàng" as a red outline and "Xem chi tiết" filled. */
export const PendingDesktop: Story = {
  args: { id: 'order-seed-1' }, ...desktop,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.display.pending)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.cancel.action })).toBeVisible();
    await expect(canvas.getByRole('link', { name: t.card.details })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: t.buyAgain })).not.toBeInTheDocument();
  },
};

/** @summary Use to check a delivered order at 1440: the green pill, "Xem chi tiết" as an outline and the filled "Mua lại"; "Hoàn hàng" is not on the card. */
export const DeliveredDesktop: Story = {
  args: { id: 'order-seed-4' }, ...desktop,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.display.delivered)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.buyAgain })).toBeVisible();
  },
};

/** @summary Use to check a cancelled order at 1440: the red pill and "Mua lại" beside "Xem chi tiết". */
export const CancelledDesktop: Story = {
  args: { id: 'order-seed-5' }, ...desktop,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.display.cancelled)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.buyAgain })).toBeVisible();
  },
};

/** @summary Use to check an order of three lines at 1440: two shown, "Xem thêm 1 sản phẩm" opens the third in place. */
export const MoreLinesDesktop: Story = {
  args: { id: 'order-seed-3', moreLines: true }, ...desktop,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Xem thêm 1 sản phẩm/ }));
    await expect(canvas.queryByRole('button', { name: /Xem thêm/ })).not.toBeInTheDocument();
    // The button is gone, so focus is on the lines it revealed; let go before the shot, as the frame draws no ring.
    await waitFor(() => expect(document.activeElement?.tagName).toBe('UL'));
    (document.activeElement as HTMLElement).blur();
  },
};

/** @summary Use to check a delivered order on a phone: the smaller pill, the total over two equal buttons and the short "Chi tiết" (1355:25687). */
export const DeliveredMobile: Story = {
  args: { id: 'order-seed-4' }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: t.card.details })).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.buyAgain })).toBeVisible();
  },
};

/** @summary Use to check an order waiting for confirmation on a phone (1355:25381): the grey pill, "Huỷ đơn" (red outline) and "Chi tiết" (filled) side by side. */
export const PendingMobile: Story = {
  args: { id: 'order-seed-1' }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.display.pending)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.cancel.action })).toBeVisible();
  },
};

/** @summary Use to check a code as long as a real one on a phone: it stays whole, and the pill goes to a line of its own when both do not fit. No frame draws it. */
export const LongCodeMobile: Story = {
  args: { id: 'order-seed-8' }, ...mobile,
  play: async ({ canvas }) => {
    const code = document.createRange();
    code.selectNodeContents(canvas.getByRole('link', { name: /VVM-/ }));
    const pill = canvas.getByText(t.display.returned).getBoundingClientRect();
    const words = code.getBoundingClientRect();
    await expect(words.right <= pill.left || words.bottom <= pill.top).toBe(true);
  },
};

/** Opens the pop-up from "Huỷ đơn hàng", confirms the first reason and waits for the answer: the card says "Đã huỷ" where it is, with the toast. */
const cancels: Story['play'] = async ({ canvas, loaded }) => {
  await userEvent.click(canvas.getByRole('button', { name: t.cancel.action }));
  const popup = within(await screen.findByRole('dialog', { name: fill(t.cancel.title, { code: loaded.order.code }) }));
  await userEvent.click(popup.getByRole('button', { name: t.cancel.confirm }));
  await expect(await canvas.findByText(t.display.cancelled, { selector: '[data-status]' })).toBeVisible();
  await expect(canvas.queryByRole('button', { name: t.cancel.action })).not.toBeInTheDocument();
  await expect(canvas.getByRole('button', { name: t.buyAgain })).toBeVisible();
  await waitFor(() => expect(canvas.getByText(fill(t.cancel.done, { code: loaded.order.code }))).toBeVisible());
  // A hovered toast pauses its timer, so it holds for the shot.
  await userEvent.hover(canvas.getByText(fill(t.cancel.done, { code: loaded.order.code })));
};

/** @summary Use to check a cancel from the card at 1440: the pop-up's confirm turns "Chờ xác nhận" into "Đã huỷ" on the same card, with "Mua lại" and the neutral toast. */
export const CancelDesktop: Story = { args: { id: 'order-seed-1' }, ...desktop, play: cancels };

/** @summary Use to check a cancel from the card on a phone. */
export const CancelMobile: Story = { args: { id: 'order-seed-1' }, ...mobile, play: cancels };

/** @summary Use to check a shipping order at 1440 (1327:66674): the black pill, "Xem chi tiết" as an outline and "Đã nhận được hàng" filled; no cancel button. */
export const ShippingDesktop: Story = {
  args: { id: 'order-seed-3' }, ...desktop,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.display.shipping)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.received.action })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: t.cancel.action })).not.toBeInTheDocument();
  },
};

/** Presses "Đã nhận được hàng" and waits for the answer: the card is "Đã giao" where it is, with "Mua lại" and no toast. */
const receives: Story['play'] = async ({ canvas }) => {
  await userEvent.click(canvas.getByRole('button', { name: t.received.action }));
  await expect(await canvas.findByText(t.display.delivered, { selector: '[data-status]' })).toBeVisible();
  await expect(canvas.queryByRole('button', { name: t.received.action })).not.toBeInTheDocument();
  await expect(canvas.getByRole('button', { name: t.buyAgain })).toBeVisible();
  await expect(document.querySelector('[data-slot="toast"]')).toBeNull();
};

/** @summary Use to check "Đã nhận được hàng" at 1440: the shipping card becomes "Đã giao" where it is, with "Mua lại"; no toast is drawn. */
export const ReceivedDesktop: Story = { args: { id: 'order-seed-3' }, ...desktop, play: receives };

/** @summary Use to check a shipping order on a phone (1355:25604): "Chi tiết" as an outline and "Đã nhận" filled, equal. */
export const ShippingMobile: Story = {
  args: { id: 'order-seed-3' }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: t.received.action })).toBeVisible();
  },
};

/** @summary Use to check "Đã nhận" on a phone: the same change on the short-labelled card. */
export const ReceivedMobile: Story = { args: { id: 'order-seed-3' }, ...mobile, play: receives };

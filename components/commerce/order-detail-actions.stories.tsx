import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { contactHotline, contactZalo } from '@/lib/support/contact-channels';
import { withProducts } from './history-lines';
import { OrderBackLink, OrderDetailActions } from './order-detail-actions';

const dict = getDictionary('vi');
const t = dict.orderDetail;

/**
 * The buttons an order's detail draws for the actions it allows, with the "Hoàn hàng" pop-up: a sticky bar on a phone (`1424:103643`),
 * right-aligned from desktop (`1295:28981`). The delivered order below has `return` and `buy-again`; the packing and shipping stories give
 * `cancel` and `received`. Whole detail: `Account/OrderDetailPage`.
 *
 * @summary The order detail's action buttons for each action set, and the "Hoàn hàng" pop-up, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/OrderDetailActions',
  component: OrderDetailActions,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/orders/order-seed-4' } } },
  args: {
    order: { id: 'order-seed-4', code: 'VVM-DELIVERED', payment: { method: 'cod', status: 'paid' } }, onOrder: fn(), actions: ['return', 'buy-again'], lines: [], locale: 'vi',
    dict: { buyAgain: dict.orders.buyAgain, leftOut: dict.orders.buyAgainLeftOut, needsRx: dict.orders.buyAgainNeedsRx, return: t.return, cancel: dict.orders.cancel, received: dict.orders.received, close: dict.common.close },
  },
  loaders: [async () => ({ lines: await withProducts((await mockOrders.get('order-seed-4'))!.lines) })],
  render: (args, { loaded }) => <div className="h-[420px] p-4 lg:p-10"><OrderDetailActions {...args} lines={loaded.lines} /></div>,
} satisfies Meta<typeof OrderDetailActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the delivered order's buttons at 1440: "Hoàn hàng" outline and "Mua lại" filled, right-aligned in the page's flow. */
export const DeliveredDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button').map((b) => b.textContent)).toEqual([t.return.action, dict.orders.buyAgain]);
  },
};

/** @summary Use to check the same buttons on a phone: two equal pills in the sticky bar fixed to the bottom, 84px with the shadow above. */
export const DeliveredMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(canvasElement.querySelector('[data-sticky-bar]')!).position).toBe('fixed');
  },
};

/** @summary Use to check a cancelled order's one button, "Mua lại", at 1440. */
export const BuyAgainOnlyDesktop: Story = {
  args: { actions: ['buy-again'] }, globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button').map((b) => b.textContent)).toEqual([dict.orders.buyAgain]);
  },
};

/** @summary Use to check an order still being packed at 1440: "Huỷ đơn hàng" as a red outline, the only button (1295:28981 draws it beside "Mua lại", which the mock's rule for this status does not allow). */
export const PackingDesktop: Story = {
  args: { actions: ['cancel'] }, globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button').map((b) => b.textContent)).toEqual([dict.orders.cancel.action]);
  },
};

/** @summary Use to check a shipping order on a phone: "Đã nhận được hàng" filled in the sticky bar, the only button. */
export const ShippingMobile: Story = {
  args: { actions: ['received'] }, globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button').map((b) => b.textContent)).toEqual([dict.orders.received.action]);
  },
};

/** @summary Use to check "Hoàn hàng": the pop-up opens with the line, the hotline as a call link and the "Chat Zalo" button. */
export const ReturnPopup: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: t.return.action }));
    const popup = await screen.findByRole('dialog', { name: t.return.title });
    await waitFor(() => expect(popup).not.toHaveAttribute('data-starting-style'));
    await expect(screen.getByRole('link', { name: contactHotline().value })).toHaveAttribute('href', contactHotline().href);
    await expect(screen.getByRole('link', { name: t.return.zalo })).toHaveAttribute('href', contactZalo().href);
  },
};

/** @summary Use to check the back link alone: blue "Lịch sử đơn hàng" with its chevron, opened from nowhere so it goes to the list's own address. */
export const BackLink: StoryObj<typeof OrderBackLink> = {
  render: () => <div className="p-4 lg:p-10"><OrderBackLink locale="vi" label={dict.orders.title} /></div>,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: dict.orders.title })).toHaveAttribute('href', '/vi/account/orders');
  },
};

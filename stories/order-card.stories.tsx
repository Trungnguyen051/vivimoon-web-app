import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { OrderCard } from '@/app/[locale]/account/orders/order-card';
import { withProducts } from '@/components/commerce/history-lines';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';

const dict = getDictionary('vi');
const t = dict.orders;

/** The seeded orders of member `u-001`: `order-seed-1` is waiting for confirmation, `-3` is shipping with two lines, `-4` is delivered. */
type Args = { id: 'order-seed-1' | 'order-seed-3' | 'order-seed-4' | 'order-seed-5'; moreLines?: boolean };

/**
 * One order of the history: code, status pill, date and count, the first two lines as checkout draws them, the total and the buttons its
 * actions allow ("Xem chi tiết" always, "Mua lại" with `buy-again`). Order data from `mockOrders`, so the actions are the mock's rule.
 * Desktop `1295:28419`, mobile `1355:25381`. For the whole page use `OrdersPage`.
 *
 * @summary The order card at 1440 and 375: waiting for confirmation, delivered with "Mua lại", and a long order with "Xem thêm".
 */
const meta = {
  title: 'Account/OrderCard',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D5), and D9 (the delivered pill's green text on its tint); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/orders' } } },
  decorators: [(Story) => <div className="-m-6 bg-neutral-6 p-4 lg:p-10"><Story /></div>],
  loaders: [
    async ({ args }) => {
      const order = (await mockOrders.get(args.id))!;
      // The long order: the seeded two lines and a third of the same lens.
      const full = args.moreLines ? { ...order, lines: [...order.lines, { ...order.lines[0], lineKey: 'l3', quantity: 2, lineTotal: order.lines[0].unitPrice * 2 }] } : order;
      return { order: full, lines: await withProducts(full.lines) };
    },
  ],
  render: (_args, { loaded }) => <OrderCard order={loaded.order} lines={loaded.lines} locale="vi" dict={dict} />,
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** @summary Use to check an order that allows only "Xem chi tiết" (waiting for confirmation) at 1440: the grey pill and one filled button; "Huỷ đơn hàng" is the cancel ticket's. */
export const PendingDesktop: Story = {
  args: { id: 'order-seed-1' }, ...desktop,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.display.pending)).toBeVisible();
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

/** @summary Use to check an order waiting for confirmation on a phone (1355:25381): the grey pill and one "Chi tiết" button. */
export const PendingMobile: Story = {
  args: { id: 'order-seed-1' }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.display.pending)).toBeVisible();
  },
};

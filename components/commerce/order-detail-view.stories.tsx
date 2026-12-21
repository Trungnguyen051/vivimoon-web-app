import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { withProducts } from './history-lines';
import { OrderDetailView } from './order-detail-view';

const dict = getDictionary('vi');

/**
 * One order in full, as the member's detail and the tracking result draw it (`1295:28765`, `1355:25857`). These stories show the **tracking
 * result's** use: the public order has no `actions`, so no buttons and no sticky bar, and no back link for a visitor who is not signed in
 * (designer answer 9). For the member's detail with its buttons, around the account frame, see `Account/OrderDetailPage`.
 *
 * @summary The order detail as the tracking result draws it: no actions, no back link, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/OrderDetailView',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3, D5); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/orders/track' } } },
  loaders: [
    async () => {
      // The tracking result is the public order: the owner's `actions` are not on it.
      const { actions: _actions, ...order } = (await mockOrders.get('order-seed-3'))!;
      return { order, lines: await withProducts(order.lines) };
    },
  ],
  render: (_args, { loaded }) => (
    <div className="mx-auto w-full max-w-[1000px] p-4 lg:p-10">
      <OrderDetailView order={loaded.order} lines={loaded.lines} locale="vi" dict={dict} signedIn={false} titleAs="h2" />
    </div>
  ),
  play: async ({ canvas, loaded }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: fill(dict.orders.card.code, { code: loaded.order.code }) })).toBeVisible();
    await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    await expect(canvas.queryByRole('link', { name: dict.orders.title })).not.toBeInTheDocument();
    await expect(document.querySelector('[data-sticky-bar]')).toBeNull();
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the tracking result at 1440 for an order on its way: the timeline across, the cards, the waybill and no buttons. */
export const TrackingResultDesktop: Story = { globals: { viewport: { value: 'desktop' } } };

/** @summary Use to check the tracking result on a phone: the vertical timeline, "Nền tảng" above the waybill and no sticky bar. */
export const TrackingResultMobile: Story = { globals: { viewport: { value: 'mobile' } } };

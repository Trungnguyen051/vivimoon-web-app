import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { withProducts } from './history-lines';
import { OrderDetailView } from './order-detail-view';

const dict = getDictionary('vi');

type Args = { paid: boolean };

/**
 * One order in full, as the member's detail and the tracking result draw it. These stories show the **tracking result's** use for someone
 * who does not own the order (`1075:1526`, `2301:66689`): no back link, no Order Actions and no button (ADR 0039). For its owner's one
 * button, and the masked read someone gets by the carrier's code (ADR 0022), see `Lookups/TrackOrderPage`; for the member's detail with its buttons, around the account frame, `Account/OrderDetailPage`.
 *
 * @summary The order as the tracking result draws it for a visitor: no actions, no back link, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/OrderDetailView',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/orders/track' } } },
  loaders: [
    async ({ args }) => {
      const order = (await mockOrders.lookUp('VVM-SEED0003', null))!;
      return { order: { ...order, paid: args.paid }, lines: await withProducts(order.lines) };
    },
  ],
  args: { paid: true },
  render: (_args, { loaded }) => (
    // The preview pads 24px where the route has 16 on a phone: the result is 343px wide at 375, 800px on desktop, as its frames.
    <div className="mx-auto max-w-[800px] max-lg:-mx-2">
      <OrderDetailView place="tracking" order={loaded.order} lines={loaded.lines} locale="vi" dict={dict} />
    </div>
  ),
  play: async ({ canvas, loaded }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: fill(dict.orders.card.code, { code: loaded.order.code }) })).toBeVisible();
    await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    await expect(canvas.queryAllByRole('link')).toHaveLength(0);
    await expect(document.querySelector('[data-sticky-bar]')).toBeNull();
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the tracking result at 1440 for an order on its way: the timeline across, the cards, the waybill and no buttons. */
export const TrackingResultDesktop: Story = { globals: { viewport: { value: 'desktop' } } };

/** @summary Use to check the tracking result on a phone, for an order not paid yet: the vertical timeline with "Đã thanh toán" empty, "Nền tảng" above the waybill and no sticky bar. */
export const TrackingResultMobile: Story = { args: { paid: false }, globals: { viewport: { value: 'mobile' } } };

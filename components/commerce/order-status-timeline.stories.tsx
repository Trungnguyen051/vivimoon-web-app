import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { OrderStatus } from '@/lib/orders/statuses';
import { OrderStatusPill } from './order-status-pill';
import { OrderStatusTimeline } from './order-status-timeline';

const dict = getDictionary('vi');

/**
 * An order's four steps: ticked before the current step, a ring with a dot on it, empty after. Across at 1440 and down at 375, the same on
 * the member's detail (`1295:28902`, `1355:25891`) and the tracking result (`1329:71554`, `2301:66696`). A cancelled order has no steps.
 *
 * @summary The order timeline of the member's detail and of the tracking result, across on desktop and down on a phone.
 */
const meta = {
  title: 'Commerce/OrderStatusTimeline',
  component: OrderStatusTimeline,
  parameters: { layout: 'padded' },
  args: { status: 'packed' satisfies OrderStatus, dict },
  decorators: [(Story) => <div className="mx-auto w-full max-w-[1000px] rounded-[20px] border border-neutral-5 bg-white p-4 lg:px-8 lg:py-8"><Story /></div>],
} satisfies Meta<typeof OrderStatusTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the frame's own state at 1440: "Chờ xác nhận" ticked, "Đang đóng gói" the ring with a dot, two empty steps ending in "Đã giao". */
export const PackingDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast of the upcoming steps' grey text (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('listitem', { current: 'step' })).toHaveTextContent(dict.orders.display.packing);
    await expect(canvas.getByText(dict.orders.display.delivered)).toBeVisible();
  },
};

/** @summary Use to check the frame's own state on a phone: the vertical steps with the connector under each marker, the last one "Đã giao". */
export const PackingMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast of the upcoming steps' grey text (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.orders.display.delivered)).toBeVisible();
  },
};

/** @summary Use to check an order that has arrived at 1440: every step ticked up to the current last one. */
export const DeliveredDesktop: Story = {
  args: { status: 'delivered' }, globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('listitem', { current: 'step' })).toHaveTextContent(dict.orders.display.delivered);
  },
};

/** @summary Use to check an order that has arrived on a phone. */
export const DeliveredMobile: Story = { args: { status: 'delivered' }, globals: { viewport: { value: 'mobile' } } };

/** @summary Use to check that a cancelled order draws no steps at all: its pill says it, so the timeline renders nothing. */
export const Cancelled: Story = {
  args: { status: 'cancelled' },
  // Contrast rule off until the owner rules on the Figma colour contrast of the red "Đã huỷ" pill (docs/reports/a11y-design-violations.md D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  // The timeline draws nothing, so the pill the page shows in its place is the story's only content.
  render: (args) => (
    <div className="flex items-center gap-3">
      <OrderStatusPill status="cancelled" label={dict.orders.display.cancelled} />
      <OrderStatusTimeline {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('list')).not.toBeInTheDocument();
  },
};

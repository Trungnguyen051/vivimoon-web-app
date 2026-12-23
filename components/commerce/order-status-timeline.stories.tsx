import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { OrderStatus } from '@/lib/orders/statuses';
import { OrderStatusPill } from './order-status-pill';
import { OrderStatusTimeline, type OrderPlace } from './order-status-timeline';

const dict = getDictionary('vi');

/**
 * An order's steps: ticked before the current step, a ring with a dot on it, empty after. Across at 1440 and down at 375. The member's
 * detail (`1295:28902`, `1355:25891`) has four, the last "Đã nhận" on desktop and "Đã giao" on a phone. The tracking result has four on
 * desktop (`1329:71554`) and five on a phone (`2301:66696`), where "Đã thanh toán" is ticked only for a paid order. A cancelled order has no steps.
 *
 * @summary The order timeline of the member's detail and of the tracking result, across on desktop and down on a phone.
 */
const meta = {
  title: 'Commerce/OrderStatusTimeline',
  component: OrderStatusTimeline,
  parameters: { layout: 'padded' },
  args: { place: 'detail' satisfies OrderPlace, status: 'packed' satisfies OrderStatus, dict },
  decorators: [(Story) => <div className="mx-auto w-full max-w-[1000px] rounded-[20px] border border-neutral-5 bg-white p-4 lg:px-8 lg:py-8"><Story /></div>],
} satisfies Meta<typeof OrderStatusTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the frame's own state at 1440: "Chờ xác nhận" ticked, "Đang đóng gói" the ring with a dot, two empty steps ending in "Đã nhận". */
export const PackingDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast of the upcoming steps' grey text (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('listitem', { current: 'step' })).toHaveTextContent(dict.orders.display.packing);
    await expect(canvas.getByText(dict.orderDetail.receivedStep)).toBeVisible();
  },
};

/** @summary Use to check the frame's own state on a phone: the vertical steps with the connector under each marker, the last one "Đã giao". */
export const PackingMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast of the upcoming steps' grey text (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.orders.display.delivered)).toBeVisible();
    await expect(canvas.getByText(dict.orderDetail.receivedStep)).not.toBeVisible();
  },
};

/** @summary Use to check an order that has arrived at 1440: every step ticked up to the current last one. */
export const DeliveredDesktop: Story = {
  args: { status: 'delivered' }, globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('listitem', { current: 'step' })).toHaveTextContent(dict.orderDetail.receivedStep);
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

const BLACK = 'rgb(26, 26, 26)';
/** The kit's `neutral-5`. */
const LINE = 'rgb(229, 229, 229)';
const WHITE = 'rgb(255, 255, 255)';

/** What each visible step shows: its words, its state, and its marker's fill and border. */
const shown = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll('li')].filter((li) => li.offsetParent !== null).map((li) => {
    const marker = getComputedStyle(li.querySelector('.rounded-full')!);
    return [li.innerText.trim(), li.dataset.state, marker.backgroundColor, marker.borderTopColor];
  });

/** @summary Use to check the tracking result's frame at 1440 (`1329:71554`): four steps, "Đang giao" current, the last one "Đã giao". */
export const TrackingDesktop: Story = {
  args: { place: 'tracking', status: 'shipped', paid: true },
  // Contrast rule off until the owner rules on the Figma colour contrast of the upcoming steps' grey text (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(4);
    await expect(shown(canvasElement).map(([words, state]) => [words, state])).toEqual([
      ['Chờ xác nhận', 'done'], ['Đang đóng gói', 'done'], ['Đang giao', 'current'], ['Đã giao', 'upcoming'],
    ]);
  },
};

/** @summary Use to check the tracking result's frame on a phone (`2301:66696`): five steps, the order paid and "Đang đóng gói" current. */
export const TrackingMobile: Story = {
  args: { place: 'tracking', status: 'packed', paid: true },
  // Contrast rule off until the owner rules on the Figma colour contrast of the upcoming steps' grey text (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5);
    await expect(shown(canvasElement)).toEqual([
      ['Đã đặt hàng', 'done', BLACK, expect.any(String)],
      ['Đã thanh toán', 'done', BLACK, expect.any(String)],
      ['Đang đóng gói', 'current', WHITE, BLACK],
      ['Đang giao', 'upcoming', WHITE, LINE],
      ['Đã nhận', 'upcoming', WHITE, LINE],
    ]);
  },
};

/** @summary Use to check an order paid on delivery, on its way, on a phone: "Đã thanh toán" stays empty while the steps around it are ticked. */
export const TrackingUnpaidMobile: Story = {
  args: { place: 'tracking', status: 'shipped' },
  // Contrast rule off until the owner rules on the Figma colour contrast of the upcoming steps' grey text (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, canvasElement }) => {
    await expect(shown(canvasElement).map(([, state]) => state)).toEqual(['done', 'upcoming', 'done', 'current', 'upcoming']);
    const paid = canvas.getByText(dict.orderDetail.paidStep).closest('li')!;
    await expect(getComputedStyle(paid.querySelector('.rounded-full')!).backgroundColor).toBe(WHITE);
    // A screen reader hears that the step is still open.
    await expect(paid).toHaveTextContent(dict.orderDetail.paidStepOpen);
  },
};

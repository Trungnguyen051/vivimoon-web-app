import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { TrackOrderView } from '@/app/[locale]/orders/track/track-view';
import { withProducts } from '@/components/commerce/history-lines';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';

const dict = getDictionary('vi');
const t = dict.tracking;

/** `code` is what the shopper typed; `found` is a seeded order of `u-001`, who looks it up by its own code. */
type Args = { code: string; found?: `VVM-SEED000${2 | 3}` };

/**
 * The order tracking page from its read, under the route's own padding. Desktop `1075:1297` (before), `1075:1384` (not
 * found); phone `1138:11635`, `1138:11706`. Found: `1075:1476`, phone `1138:11786`, as the order's owner sees it; anyone else gets no
 * button (`Commerce/OrderDetailView`).
 *
 * @summary The tracking page before a lookup, not found and found, at 1440 and 375.
 */
const meta = {
  title: 'Lookups/TrackOrderPage',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/orders/track' } } },
  /** `-m-6` undoes the preview's padding: the hero's band runs edge to edge. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [
    async ({ args }) => {
      if (!args.found) return { order: args.code ? null : undefined, lines: [] };
      // The frames draw a paid order; the seeds are not.
      const order = { ...(await mockOrders.lookUp(args.found, 'u-001'))!, paid: true };
      return { order, lines: await withProducts(order.lines) };
    },
  ],
  render: (args, { loaded }) => (
    <TrackOrderView order={loaded.order} lines={loaded.lines} typed={loaded.order?.code ?? args.code} locale="vi" dict={dict} />
  ),
  args: { code: '' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use for the page before a lookup at 1440 (`1075:1297`). */
export const IdleDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.idle)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.submitDesktop })).toBeVisible();
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};

/** @summary Use for the page before a lookup on a phone (`1138:11635`). */
export const IdleMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.idle)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.submit })).toBeVisible();
  },
};

/** What both widths show for a code that matches no order: the red circle, the Support link, the code still in the field. */
async function expectNotFound(canvas: Parameters<NonNullable<Story['play']>>[0]['canvas']) {
  const heading = canvas.getByRole('heading', { level: 2, name: t.notFoundTitle });
  await expect(heading).toBeVisible();
  const circle = heading.parentElement!.querySelector('[data-slot="empty-icon"]')!;
  await expect(getComputedStyle(circle).backgroundColor).toBe('rgb(255, 215, 215)');
  await expect(getComputedStyle(circle).color).toBe('rgb(212, 46, 46)');
  await expect(canvas.getByRole('link', { name: t.contactSupport })).toHaveAttribute('href', '/vi/support');
  await expect(canvas.getByRole('textbox', { name: t.code })).toHaveValue('#VV000000');
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
}

/** @summary Use for a code that matches no order at 1440 (`1075:1384`): the code stays in the field, support is linked. */
export const NotFoundDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { code: '#VV000000' },
  play: async ({ canvas }) => expectNotFound(canvas),
};

/** @summary Use for a code that matches no order on a phone (`1138:11706`). */
export const NotFoundMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { code: '#VV000000' },
  play: async ({ canvas }) => expectNotFound(canvas),
};

/** What both widths show the order's owner: the code, the steps as `steps`, one button to the order's own page and no Order Actions. */
async function expectFound({ canvas, canvasElement, loaded }: Parameters<NonNullable<Story['play']>>[0], steps: string[], button: string) {
  await expect(canvas.getByRole('heading', { level: 2, name: fill(dict.orders.card.code, { code: loaded.order.code }) })).toBeVisible();
  await expect(canvas.getByRole('textbox', { name: t.code })).toHaveValue(loaded.order.code);
  const timeline = canvas.getByRole('list', { name: dict.orderDetail.status });
  await expect([...timeline.children].filter((li) => (li as HTMLElement).offsetParent !== null).map((li) => (li as HTMLElement).innerText.trim())).toEqual(steps);
  const link = canvas.getByRole('link', { name: button });
  await expect(link).toHaveAttribute('href', `/vi/account/orders/${loaded.order.id}`);
  await expect(getComputedStyle(link).backgroundColor).toBe('rgb(153, 126, 79)');
  // The lookup form's own button is the only one.
  await expect(canvas.getAllByRole('button')).toHaveLength(1);
  await expect(canvas.queryByRole('link', { name: dict.orders.title })).not.toBeInTheDocument();
  const result = timeline.closest('section')!.parentElement!.getBoundingClientRect();
  await expect(Math.round(link.getBoundingClientRect().right)).toBe(Math.round(result.right));
  await expect(canvasElement.ownerDocument.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  return { link: link.getBoundingClientRect(), result };
}

/** @summary Use for the owner's found order at 1440 (`1075:1476`): 800px wide, four steps, "Chi tiết đơn hàng" at the right under the cards. */
export const FoundDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { found: 'VVM-SEED0003' },
  play: async (context) => {
    const { result } = await expectFound(context, ['Chờ xác nhận', 'Đang đóng gói', 'Đang giao', 'Đã giao'], 'Chi tiết đơn hàng');
    await expect(Math.round(result.width)).toBe(800);
  },
};

/** @summary Use for the owner's found order on a phone (`1138:11786`): five steps, "Xem chi tiết đơn hàng" full width under the cards. */
export const FoundMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { found: 'VVM-SEED0002' },
  play: async (context) => {
    const { link, result } = await expectFound(context, ['Đã đặt hàng', 'Đã thanh toán', 'Đang đóng gói', 'Đang giao', 'Đã nhận'], 'Xem chi tiết đơn hàng');
    await expect(Math.round(link.width)).toBe(Math.round(result.width));
  },
};

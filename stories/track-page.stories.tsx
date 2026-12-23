import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { TrackOrderView } from '@/app/[locale]/orders/track/track-view';
import { withProducts } from '@/components/commerce/history-lines';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';

const dict = getDictionary('vi');
const t = dict.tracking;

/** `code` is what was typed, an Order Code or a carrier's; `viewer` is the signed-in member who typed it, `null` for a visitor. The seeded orders here are `u-001`'s. */
type Args = { code: string; viewer: string | null };
/** The carrier's code of `VVM-SEED0003`. */
const CARRIER_TRACKING_CODE = 'SPX2330404994944';

/**
 * The order tracking page from its read, under the route's own padding. Desktop `1075:1297` (before), `1075:1384` (not
 * found); phone `1138:11635`, `1138:11706`. Found: `1075:1476`, phone `1138:11786`, as the order's owner sees it; anyone else gets no
 * button (`Commerce/OrderDetailView`), and by the carrier's code a masked read, which no frame draws (ADR 0022).
 * Nor does any draw a cancelled one.
 *
 * @summary The tracking page before a lookup, not found, found, cancelled and masked, at 1440 and 375.
 */
const meta = {
  title: 'Lookups/TrackOrderPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/orders/track' } } },
  /** `-m-6` undoes the preview's padding: the hero's band runs edge to edge. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [
    async ({ args }) => {
      const found = args.code ? await mockOrders.lookUp(args.code, args.viewer) : undefined;
      return { order: found, lines: found ? await withProducts(found.lines) : [] };
    },
  ],
  render: (args, { loaded }) => (
    <TrackOrderView order={loaded.order} lines={loaded.lines} typed={args.code} locale="vi" dict={dict} />
  ),
  args: { code: '', viewer: null },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;
type PlayContext = Parameters<NonNullable<Story['play']>>[0];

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
async function expectNotFound(canvas: PlayContext['canvas']) {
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

const STEPS_DESKTOP = ['Chờ xác nhận', 'Đang đóng gói', 'Đang giao', 'Đã giao'];
const STEPS_MOBILE = ['Đã đặt hàng', 'Đã thanh toán', 'Đang đóng gói', 'Đang giao', 'Đã nhận'];

/** What both widths show the order's owner: the code, the steps as `steps`, one button to the order's own page and no Order Actions. */
async function expectFound({ args, canvas, canvasElement, loaded }: PlayContext, steps: string[], button: string) {
  await expect(canvas.getByRole('heading', { level: 2, name: fill(dict.orders.card.code, { code: loaded.order.code }) })).toBeVisible();
  await expect(canvas.getByRole('textbox', { name: t.code })).toHaveValue(args.code);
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
  args: { code: 'VVM-SEED0003', viewer: 'u-001' },
  play: async (context) => {
    const { result } = await expectFound(context, STEPS_DESKTOP, 'Chi tiết đơn hàng');
    await expect(Math.round(result.width)).toBe(800);
  },
};

/** @summary Use for the owner's found order on a phone (`1138:11786`): five steps, "Xem chi tiết đơn hàng" full width under the cards. */
export const FoundMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { code: 'VVM-SEED0002', viewer: 'u-001' },
  play: async (context) => {
    const { link, result } = await expectFound(context, STEPS_MOBILE, 'Xem chi tiết đơn hàng');
    await expect(Math.round(link.width)).toBe(Math.round(result.width));
  },
};

/** What both widths show the owner of a cancelled order: the red pill in place of the steps, and the one button. */
async function expectCancelled({ canvas, loaded: { order } }: PlayContext, button: string) {
  await expect(canvas.getByRole('heading', { level: 2, name: fill(dict.orders.card.code, { code: order.code }) })).toBeVisible();
  await expect(canvas.getByText(dict.orders.display.cancelled, { selector: '[data-status="cancelled"]' })).toBeVisible();
  await expect(canvas.queryByText(dict.orderDetail.status)).not.toBeInTheDocument();
  await expect(canvas.getByRole('link', { name: button })).toHaveAttribute('href', `/vi/account/orders/${order.id}`);
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
}

/** @summary Use for the owner's cancelled order at 1440: "Đã huỷ", no steps and no status card. No frame draws it. */
export const CancelledDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { code: 'VVM-SEED0005', viewer: 'u-001' },
  play: async (context) => expectCancelled(context, 'Chi tiết đơn hàng'),
};

/** @summary Use for the owner's cancelled order on a phone: "Đã huỷ", no steps and no status card. No frame draws it. */
export const CancelledMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { code: 'VVM-SEED0005', viewer: 'u-001' },
  play: async (context) => expectCancelled(context, 'Xem chi tiết đơn hàng'),
};

/** A row of the delivery card, by its label. */
const delivery = (canvas: PlayContext['canvas'], label: string) => canvas.getByText(label, { selector: 'dt' }).nextElementSibling;

/** What the owner sees by the carrier's code: the same as by their Order Code, the delivery details in full. */
async function expectOwnerByCarrierTrackingCode(context: PlayContext, steps: string[], button: string) {
  await expectFound(context, steps, button);
  const { canvas, loaded: { order } } = context;
  await expect(delivery(canvas, dict.orderDetail.recipient)).toHaveTextContent(order.address.recipient);
  await expect(delivery(canvas, dict.orderDetail.address)).toHaveTextContent('12 Lê Lợi, Bến Nghé, Hồ Chí Minh');
}

/** @summary Use for the owner who typed the carrier's code at 1440: the whole order and its button, as by their Order Code (`1075:1476`). */
export const OwnerByCarrierTrackingCodeDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { code: CARRIER_TRACKING_CODE, viewer: 'u-001' },
  play: async (context) => expectOwnerByCarrierTrackingCode(context, STEPS_DESKTOP, 'Chi tiết đơn hàng'),
};

/** @summary Use for the owner who typed the carrier's code on a phone: the whole order and its button (`1138:11786`). */
export const OwnerByCarrierTrackingCodeMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { code: CARRIER_TRACKING_CODE, viewer: 'u-001' },
  play: async (context) => expectOwnerByCarrierTrackingCode(context, STEPS_MOBILE, 'Xem chi tiết đơn hàng'),
};

/** What both widths show anyone else who typed the carrier's code: who it is for masked, the province alone, no button; the rest in full. */
async function expectMasked({ canvas, loaded: { order } }: PlayContext) {
  const words = dict.orderDetail;
  await expect(canvas.getByRole('heading', { level: 2, name: 'Đơn hàng #VVM-********' })).toBeVisible();
  await expect(delivery(canvas, words.recipient)).toHaveTextContent(/^N\*\*\* T\*\*\* M\*\*\*$/);
  await expect(delivery(canvas, words.phone)).toHaveTextContent(/^\*\*\*\* \*\*\* 678$/);
  await expect(delivery(canvas, words.address)).toHaveTextContent(/^Hồ Chí Minh$/);
  await expect(delivery(canvas, words.carrierTrackingCode)).toHaveTextContent(CARRIER_TRACKING_CODE);
  await expect(canvas.getByRole('list', { name: words.status })).toBeVisible();
  await expect(canvas.getAllByText(/^x\d+$/)).toHaveLength(order.lines.length);
  await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
}

/** @summary Use for someone who typed the code on a parcel that is not theirs, at 1440. No frame draws it (designer question 26). */
export const MaskedDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { code: CARRIER_TRACKING_CODE, viewer: null },
  play: expectMasked,
};

/** @summary Use for someone who typed the code on a parcel that is not theirs, on a phone. No frame draws it (designer question 26). */
export const MaskedMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { code: CARRIER_TRACKING_CODE, viewer: null },
  play: expectMasked,
};

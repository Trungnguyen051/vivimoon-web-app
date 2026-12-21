import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { OrderDetail } from '@/app/[locale]/account/orders/[id]/order-detail';
import { withProducts } from '@/components/commerce/history-lines';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { mockOrders, resetMockOrdersState } from '@/lib/api/resources/orders/mock';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { useToastStore } from '@/features/toast/toast-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { contactHotline, contactZalo } from '@/lib/support/contact-channels';

const dict = getDictionary('vi');
const t = dict.orderDetail;

/**
 * The house mock members (`content/mock/users.ts`) and the seeded order of each display status, one a story:
 * `u-001` has "Chờ xác nhận" (`order-seed-1`), "Đang đóng gói" (`-2`), "Đang giao" (`-3`), "Đã giao" (`-4`) and "Đã huỷ" (`-5`), `u-002` a returned one (`-8`).
 */
const NAMES = { 'u-001': 'Nguyễn Thị Mai', 'u-002': 'Trần Khánh Linh' } as const;
type Args = { who: keyof typeof NAMES; id: string };

/**
 * The member's order detail at 1440 and 375, around the account frame, from the house mocks in a loader. Desktop `1295:28765`, mobile
 * `1355:25857` (sticky bar `1424:103643`). The order is read through `mockOrders.get`, so the pill, the timeline step and the buttons are what
 * the mock says. "Huỷ đơn hàng" and "Đã nhận được hàng" answer from the mock through Mock Service Worker (`.storybook/handlers.ts`), and the
 * page shows the order the route answered where it is. For the tracking result's view with no actions use `OrderDetailView`.
 *
 * @summary The order detail at 1440 and 375: one order per display status, a returned order, the "Hoàn hàng" pop-up, a cancel and a received.
 */
const meta = {
  title: 'Account/OrderDetailPage',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D5), and D9 (the delivered pill's green text on its tint); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/orders/order-seed-2' } } },
  /** `-m-6` undoes the preview's padding, so the frame has the screen's full width, its own padding only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  // The signed-in member: the cancel and received `POST`s (the handlers' session) read the store.
  beforeEach: ({ args }) => {
    useToastStore.setState({ toast: null, open: false });
    useSessionStore.setState({ user: { id: args.who, name: NAMES[args.who], phone: '0912345678' }, status: 'authenticated' });
  },
  loaders: [
    async ({ args }) => {
      // The mock keeps a cancel or a received for the session: start every story from the seeded orders.
      resetMockOrdersState();
      const order = (await mockOrders.get(args.id))!;
      return { order, lines: await withProducts(order.lines), member: (await mockLoyalty.get(args.who)).member };
    },
  ],
  render: (args, { loaded }) => (
    <>
    <AccountShell
      locale="vi"
      name={NAMES[args.who]}
      member={loaded.member}
      dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
    >
      <OrderDetail order={loaded.order} lines={loaded.lines} locale="vi" dict={dict} signedIn />
    </AccountShell>
    <ToastHost closeLabel={dict.common.close} />
    </>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

const PENDING = { who: 'u-001', id: 'order-seed-1' } as const;
const PACKING = { who: 'u-001', id: 'order-seed-2' } as const;
const SHIPPING = { who: 'u-001', id: 'order-seed-3' } as const;
const DELIVERED = { who: 'u-001', id: 'order-seed-4' } as const;
const CANCELLED = { who: 'u-001', id: 'order-seed-5' } as const;
const RETURNED = { who: 'u-002', id: 'order-seed-8' } as const;

/** The order's code heading, the pill and the step the timeline is on; every story asserts these first. */
const shows = (pill: string, step?: string): Story['play'] => async ({ canvas, loaded }) => {
  await expect(canvas.getByRole('heading', { level: 1, name: fill(dict.orders.card.code, { code: loaded.order.code }) })).toBeVisible();
  await expect(canvas.getByText(pill, { selector: '[data-status]' })).toBeVisible();
  if (step) await expect(canvas.getByRole('listitem', { current: 'step' })).toHaveTextContent(step);
  else await expect(canvas.queryByRole('list', { name: t.status })).not.toBeInTheDocument();
};

/** @summary Use to check an order waiting for confirmation at 1440: the first step current and "Huỷ đơn hàng" as a red outline, the only button. */
export const PendingDesktop: Story = {
  args: PENDING, ...desktop,
  play: async (context) => {
    await shows(dict.orders.display.pending, dict.orders.display.pending)!(context);
    await expect(context.canvas.getByRole('button', { name: dict.orders.cancel.action })).toBeVisible();
  },
};

/** @summary Use to check the same order on a phone: the timeline down the card and "Huỷ đơn hàng" in the sticky bar. */
export const PendingMobile: Story = {
  args: PENDING, ...mobile,
  play: async (context) => {
    await shows(dict.orders.display.pending, dict.orders.display.pending)!(context);
    await expect(context.canvas.getByRole('button', { name: dict.orders.cancel.action })).toBeVisible();
  },
};

/** @summary Use to check the frame's own order at 1440 (1295:28765): "Đang đóng gói", the second step current, the "Nền tảng" cell not drawn. */
export const PackingDesktop: Story = {
  args: PACKING, ...desktop,
  play: async (context) => {
    await shows(dict.orders.display.packing, dict.orders.display.packing)!(context);
    await expect(context.canvas.getByText(t.salesChannel, { selector: 'dt' })).not.toBeVisible();
  },
};

/** @summary Use to check the frame's own order on a phone (1355:25857): the vertical timeline and "Nền tảng: Website" above the waybill. */
export const PackingMobile: Story = {
  args: PACKING, ...mobile,
  play: async (context) => {
    await shows(dict.orders.display.packing, dict.orders.display.packing)!(context);
    await expect(context.canvas.getByText(t.salesChannel, { selector: 'dt' })).toBeVisible();
  },
};

/** @summary Use to check an order on its way at 1440: the third step current, the waybill filled and "Đã nhận được hàng" filled, the only button. */
export const ShippingDesktop: Story = {
  args: SHIPPING, ...desktop,
  play: async (context) => {
    await shows(dict.orders.display.shipping, dict.orders.display.shipping)!(context);
    await expect(context.canvas.getByRole('button', { name: dict.orders.received.action })).toBeVisible();
  },
};

/** @summary Use to check an order on its way on a phone: "Đã nhận được hàng" in the sticky bar. */
export const ShippingMobile: Story = {
  args: SHIPPING, ...mobile,
  play: async (context) => {
    await shows(dict.orders.display.shipping, dict.orders.display.shipping)!(context);
    await expect(context.canvas.getByRole('button', { name: dict.orders.received.action })).toBeVisible();
  },
};

/** Presses "Đã nhận được hàng" and waits for the answer: the pill and the timeline move to delivered where they are, with no toast. */
const receives: Story['play'] = async (context) => {
  const { canvas, userEvent } = context;
  await userEvent.click(canvas.getByRole('button', { name: dict.orders.received.action }));
  await expect(await canvas.findByText(dict.orders.display.delivered, { selector: '[data-status]' })).toBeVisible();
  await expect(canvas.getByRole('listitem', { current: 'step' })).toHaveTextContent(dict.orderDetail.receivedStep);
  await expect(canvas.queryByRole('button', { name: dict.orders.received.action })).not.toBeInTheDocument();
  await expect(canvas.getByRole('button', { name: t.return.action })).toBeVisible();
  await expect(useToastStore.getState().toast).toBeNull();
};

/** @summary Use to check "Đã nhận được hàng" at 1440: the shipping order becomes "Đã giao" where it is (the pill, the last step, "Hoàn hàng" and "Mua lại"), with no toast. */
export const ReceivedDesktop: Story = { args: SHIPPING, ...desktop, play: receives };

/** @summary Use to check "Đã nhận được hàng" on a phone: the same change in the sticky bar. */
export const ReceivedMobile: Story = { args: SHIPPING, ...mobile, play: receives };

/** Opens the cancel pop-up, picks "Tìm được nơi bán giá tốt hơn", confirms and waits for the answer: "Đã huỷ" where it was, and the neutral toast. */
const cancels: Story['play'] = async (context) => {
  const { canvas, loaded, userEvent } = context;
  await userEvent.click(canvas.getByRole('button', { name: dict.orders.cancel.action }));
  const popup = within(await screen.findByRole('dialog', { name: fill(dict.orders.cancel.title, { code: loaded.order.code }) }));
  await userEvent.click(popup.getByRole('radio', { name: dict.orders.cancel.reasons['better-price'] }));
  await userEvent.click(popup.getByRole('button', { name: dict.orders.cancel.confirm }));
  await expect(await canvas.findByText(dict.orders.display.cancelled, { selector: '[data-status]' })).toBeVisible();
  await expect(canvas.queryByRole('list', { name: t.status })).not.toBeInTheDocument();
  await expect(canvas.queryByRole('button', { name: dict.orders.cancel.action })).not.toBeInTheDocument();
  await expect(canvas.getByRole('button', { name: dict.orders.buyAgain })).toBeVisible();
  await waitFor(() => expect(canvas.getByText(fill(dict.orders.cancel.done, { code: loaded.order.code }))).toBeVisible());
  // The toast leaves after its 3 seconds: keep it open for the shot.
  useToastStore.getState().dismiss();
  useToastStore.setState({ open: true });
};

/** @summary Use to check a cancel at 1440: "Đang đóng gói" becomes "Đã huỷ" where it is (the pill, no steps, only "Mua lại") and the neutral toast "Đã huỷ đơn hàng #…" shows. */
export const CancelDesktop: Story = { args: PACKING, ...desktop, play: cancels };

/** @summary Use to check a cancel on a phone: the same change, the toast over the page and "Mua lại" alone in the sticky bar. */
export const CancelMobile: Story = { args: PACKING, ...mobile, play: cancels };

/** @summary Use to check a delivered order at 1440: every step ticked up to the last, "Hoàn hàng" and "Mua lại" right-aligned under the cards. */
export const DeliveredDesktop: Story = {
  args: DELIVERED, ...desktop,
  play: async (context) => {
    await shows(dict.orders.display.delivered, dict.orderDetail.receivedStep)!(context);
    await expect(context.canvas.getByRole('button', { name: t.return.action })).toBeVisible();
    await expect(context.canvas.getByRole('button', { name: dict.orders.buyAgain })).toBeVisible();
  },
};

/** @summary Use to check a delivered order on a phone: the last step reads "Đã giao" and "Hoàn hàng" with "Mua lại" sit in the sticky bar. */
export const DeliveredMobile: Story = {
  args: DELIVERED, ...mobile,
  play: async (context) => {
    await shows(dict.orders.display.delivered, dict.orders.display.delivered)!(context);
    const bar = context.canvasElement.querySelector('[data-sticky-bar]')!;
    await expect(getComputedStyle(bar).position).toBe('fixed');
  },
};

/** @summary Use to check a cancelled order at 1440: the red "Đã huỷ" pill, no timeline and no status card, only "Mua lại". */
export const CancelledDesktop: Story = { args: CANCELLED, ...desktop, play: shows(dict.orders.display.cancelled) };

/** @summary Use to check a cancelled order on a phone: the pill with no steps and "Mua lại" in the sticky bar. */
export const CancelledMobile: Story = { args: CANCELLED, ...mobile, play: shows(dict.orders.display.cancelled) };

/** @summary Use to check a returned order at 1440: its own neutral "Đã hoàn hàng" pill, no steps and no buttons (the mock allows nothing). */
export const ReturnedDesktop: Story = { args: RETURNED, ...desktop, play: shows(dict.orders.display.returned) };

/** @summary Use to check a returned order on a phone: the pill and no sticky bar. */
export const ReturnedMobile: Story = {
  args: RETURNED, ...mobile,
  play: async (context) => {
    await shows(dict.orders.display.returned)!(context);
    await expect(context.canvasElement.querySelector('[data-sticky-bar]')).toBeNull();
  },
};

/** Opens the pop-up from "Hoàn hàng" and checks what it holds; it portals out of the canvas, so it is found on the whole page. */
const opensReturnPopup: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: t.return.action }));
  const popup = await screen.findByRole('dialog', { name: t.return.title });
  await waitFor(() => expect(popup).not.toHaveAttribute('data-starting-style'));
  // The pop-up fades in: its text is visible once the transition has run.
  await waitFor(() => expect(screen.getByText(t.return.text)).toBeVisible());
  await expect(screen.getByRole('link', { name: contactHotline().value })).toHaveAttribute('href', contactHotline().href);
  await expect(screen.getByRole('link', { name: t.return.zalo })).toHaveAttribute('href', contactZalo().href);
};

/** @summary Use to check the "Hoàn hàng" pop-up at 1440 (the kit Dialog, not drawn in Figma): the line, the hotline as a call link and "Chat Zalo". */
export const ReturnPopupDesktop: Story = { args: DELIVERED, ...desktop, play: opensReturnPopup };

/** @summary Use to check the "Hoàn hàng" pop-up on a phone, the kit's 343px pop-up. */
export const ReturnPopupMobile: Story = { args: DELIVERED, ...mobile, play: opensReturnPopup };

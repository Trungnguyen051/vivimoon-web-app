import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import { http } from 'msw';
import type { MswApi } from 'msw-storybook-addon/types';
import { fail } from '@/.storybook/handlers';
import CartPage from '@/app/[locale]/cart/page';
import { accessories } from '@/content/mock';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { lineKey } from '@/lib/cart/line-key';
import { useCartStore } from '@/features/cart/cart-store';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { useSessionStore } from '@/features/session/session-store';
import type { CartLine } from '@/features/cart/cart.types';
import { answersNothing, handsOver } from './handover';

const dict = getDictionary('vi');

const accessory = accessories.find((a) => !a.giftOnly)!;
const variant = accessory.variants[0];
/** An accessory line: it reads no lens powers, so nothing on the page sends a request while nothing is ticked. */
const accessoryLine: CartLine = {
  lineKey: lineKey(variant.id), productId: accessory.id, variantId: variant.id, name: accessory.name, sku: variant.sku,
  variantLabel: variant.label, unitPrice: variant.price, currency: 'VND', quantity: 1,
};

/**
 * The whole cart page as the server renders it, fed by the mock catalogue read, under the route's own padding.
 * A priced cart reads `POST /api/cart/price` and `GET /api/products?ids=` from the browser; Mock Service Worker
 * answers both from the house mocks (`.storybook/handlers.ts`), and a story that needs a different answer
 * overrides it with `msw.use(...)` (see `PricingFailedDesktop`).
 * Empty cart: desktop `1098:69992`, mobile `1131:7777`. Guest `1097:60295` / `1131:8066`, member `1098:73131` / `1136:10236`.
 *
 * @summary The whole cart page for the by-eye check: empty, nothing or only some lines ticked, a guest's or a member's lines, a line no longer sold, pricing failed.
 */
const meta = {
  title: 'Cart/CartPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D5, D8); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/cart' } } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [async () => ({ page: await CartPage({ params: Promise.resolve({ locale: 'vi' }) }) })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

const lens = (await mockCatalog.getProductBySlug('sandkiss'))!;
const lensVariant = lens.variants[0];
const rx = { sameBothEyes: false, left: { sph: -2.5 }, right: { sph: -3 } } as const;
/** A pair of the Sandkiss lens: it reads its powers from `/api/products?ids=` and is priced by `/api/cart/price`. */
const lensLine: CartLine = {
  lineKey: lineKey(lensVariant.id, rx), productId: lens.id, variantId: lensVariant.id, name: lens.name, sku: lensVariant.sku,
  color: lensVariant.colorLabel, unitPrice: lensVariant.price * 2, currency: 'VND', quantity: 1, image: lens.images[0],
  purchaseUnit: 'pair', rx, lensLine: 'moisture', replacement: lens.replacement,
};
/** A line the catalogue no longer has a variant for: the pricing mock reports it unavailable (ADR 0012). */
const retiredLine: CartLine = { ...lensLine, lineKey: lineKey('v-retired', rx), variantId: 'v-retired' };
const member = { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678' };

/** A `beforeEach` that fills the cart with `lines` (those in `unticked` left unticked) for a guest, or for `user`. */
const cartOf = (lines: CartLine[], { user = null, unticked = [] }: { user?: typeof member | null; unticked?: string[] } = {}) => () => {
  useSessionStore.setState(user ? { user, status: 'authenticated' } : { user: null, status: 'anonymous' });
  useCartStore.setState({ lines, unticked, voucherCode: undefined, hydrated: true });
};

/** The page as it opens: the saved cart and the session are not read yet. */
const notReadYet: NonNullable<Story['beforeEach']> = (context) => {
  answersNothing(context);
  useSessionStore.setState({ user: null, status: 'unknown' });
  useCartStore.setState({ lines: [lensLine], unticked: [], voucherCode: undefined, hydrated: false });
};

/** @summary The cart's skeleton while the saved cart is read, at 1440; it fades to the lines and nothing moves. */
export const LoadingDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: notReadYet,
  play: handsOver,
};

/** @summary The cart's skeleton while the saved cart is read, on a phone. */
export const LoadingMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: notReadYet,
  play: handsOver,
};

/** @summary The empty cart with its product row, at 1440, against `1098:69992`. */
export const EmptyDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: cartOf([]),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.cart.empty)).toBeVisible();
    await expect(canvas.getByRole('region', { name: dict.cart.discover })).toBeVisible();
    await expect(canvas.queryByRole('link', { name: dict.cart.orderButton })).toBeNull();
  },
};

/** @summary The empty cart with its product row on a phone, against `1131:7777`. */
export const EmptyMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: cartOf([]),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: dict.cart.emptyBrowse })).toBeVisible();
    await expect(canvas.getByRole('region', { name: dict.cart.discover })).toBeVisible();
  },
};

/** @summary A guest's cart with its one line unticked: every figure "—", the bar's "Đặt hàng" disabled, at 1440. */
export const NothingTickedDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: cartOf([accessoryLine], { unticked: [accessoryLine.lineKey] }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: dict.cart.orderButton })).toBeDisabled();
  },
};

/** @summary The same cart on a phone: scrolled to the end, the page's last content ends above the sticky bar. */
export const NothingTickedMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: cartOf([accessoryLine], { unticked: [accessoryLine.lineKey] }),
  play: async ({ canvas }) => {
    const bar = document.querySelector<HTMLElement>('[data-action-bar]')!;
    await expect(canvas.getByRole('button', { name: dict.cart.orderButton })).toBeDisabled();
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    const content = [...document.body.querySelectorAll<HTMLElement>('*')].filter((el) => !bar.contains(el) && el.getBoundingClientRect().height > 0);
    const lastBottom = Math.max(...content.map((el) => el.getBoundingClientRect().bottom));
    await expect(lastBottom, 'the page ends above the bar').toBeLessThanOrEqual(bar.getBoundingClientRect().top);
    window.scrollTo({ top: 0, behavior: 'instant' });
  },
};

/** The page has priced the lens line: the total is the server's, and the power selects are enabled once its powers are read. */
const pricedPlay: NonNullable<Story['play']> = async ({ canvas }) => {
  await waitFor(() => expect(canvas.getAllByText(formatPrice(lensLine.unitPrice, 'VND', 'vi')).length).toBeGreaterThan(0));
  await waitFor(() => expect(canvas.getByRole('combobox', { name: dict.rx.leftEye })).toBeEnabled());
  await expect(canvas.getByRole('combobox', { name: dict.rx.leftEye })).toBeVisible();
};

/** Two unticked lines: "Chọn tất cả" goes from none to some to all, and back to some for the picture. */
const someTicked: Story = {
  beforeEach: cartOf([lensLine, accessoryLine], { unticked: [lensLine.lineKey, accessoryLine.lineKey] }),
  play: async (context) => {
    const { canvas, userEvent } = context;
    const all = canvas.getByRole('checkbox', { name: fill(dict.cart.selectAll, { count: 2 }) });
    const box = (line: CartLine) => canvas.getByRole('checkbox', { name: (name) => name.includes(line.name) });
    await expect(all).not.toBeChecked();
    await expect(all).not.toBePartiallyChecked();
    await userEvent.click(box(lensLine));
    await expect(all).toBePartiallyChecked();
    await userEvent.click(all);
    await expect(all).toBeChecked();
    await expect(box(accessoryLine)).toBeChecked();
    await userEvent.click(box(accessoryLine));
    await expect(all).toBePartiallyChecked();
    (document.activeElement as HTMLElement).blur();
    await pricedPlay(context);
  },
};

/**
 * Use to check a cart the shopper is buying only part of: the totals count the ticked line alone, and "Chọn tất cả" shows the
 * dash, which Figma does not draw (spec #446).
 *
 * @summary A cart with one of its two lines ticked, at 1440.
 */
export const SomeTickedDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  ...someTicked,
};

/**
 * Use to check the same partly ticked cart at 375, where the box sits at the top of its line.
 *
 * @summary A cart with one of its two lines ticked, on a phone.
 */
export const SomeTickedMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  ...someTicked,
};

/** The priced row is as tall as `VoucherCard`'s grey tickets (`loading`), so the cart does not move when the vouchers come (#604). */
const keepsVoucherRow = async ({ canvas }: Pick<Parameters<NonNullable<Story['play']>>[0], 'canvas'>, height: number) => {
  await expect((await canvas.findByRole('radiogroup', { name: dict.cart.voucher.list })).getBoundingClientRect().height).toBe(height);
};

/** @summary A guest's cart with one lens pair priced by the server, with the sign-in banner, at 1440, against `1097:60295`. */
export const GuestWithLinesDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: cartOf([lensLine]),
  play: async (context) => {
    await pricedPlay(context);
    await expect(context.canvas.getByText(dict.signInBanner.title)).toBeVisible();
  },
};

/** @summary The same guest's cart on a phone, against `1131:8066`. */
export const GuestWithLinesMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: cartOf([lensLine]),
  play: pricedPlay,
};

/** @summary A member's cart with the same lens pair, no sign-in banner, at 1440, against `1098:73131`. */
export const MemberWithLinesDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: cartOf([lensLine], { user: member }),
  play: async (context) => {
    await pricedPlay(context);
    await expect(context.canvas.queryByText(dict.signInBanner.title)).toBeNull();
    await keepsVoucherRow(context, 134);
  },
};

/** @summary The same member's cart on a phone, against `1136:10236`. */
export const MemberWithLinesMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: cartOf([lensLine], { user: member }),
  play: async (context) => {
    await pricedPlay(context);
    await keepsVoucherRow(context, 102);
  },
};

/** Opens "Xoá tất cả"'s question; the cart keeps its line until it is answered. */
const asksToRemoveAll: Story['play'] = async (context) => {
  await pricedPlay(context);
  await context.userEvent.click(context.canvas.getByRole('button', { name: dict.cart.removeAll }));
  const popup = await screen.findByRole('alertdialog', { name: dict.cart.removeAllTitle });
  await waitFor(() => expect(popup).not.toHaveAttribute('data-starting-style'));
  await expect(within(popup).getByRole('button', { name: dict.cart.removeAll })).toBeVisible();
  await expect(useCartStore.getState().lines).toHaveLength(1);
};

/** @summary "Xoá tất cả" asks first, at 1440: no desktop frame, so the phone's pop-up at the desktop's sizes. */
export const RemoveAllDesktop: Story = { globals: { viewport: { value: 'desktop' } }, beforeEach: cartOf([lensLine], { user: member }), play: asksToRemoveAll };

/** @summary "Xoá tất cả" asks first on a phone, against `2649:72001`: the bin in a grey circle, the warning and one red button. */
export const RemoveAllMobile: Story = { globals: { viewport: { value: 'mobile' } }, beforeEach: cartOf([lensLine], { user: member }), play: asksToRemoveAll };

/** @summary A cart whose second line the catalogue no longer sells: "Sản phẩm không còn bán" and the order button off, at 1440 (not drawn; today's behaviour, ADR 0012). */
export const LineNoLongerSoldDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: cartOf([lensLine, retiredLine]),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(dict.cart.unavailable)).toBeVisible();
    await expect(canvas.getByText(dict.cart.unavailableBlocksCheckout)).toBeVisible();
    await expect(canvas.getByRole('button', { name: dict.cart.orderButton })).toBeDisabled();
  },
};

/** @summary The same cart on a phone (not drawn). */
export const LineNoLongerSoldMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: cartOf([lensLine, retiredLine]),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(dict.cart.unavailable)).toBeVisible();
  },
};

/** The pricing read fails: the same answer the app shows when the server is down. */
const pricingFails = ({ msw }: { msw: MswApi }) =>
  msw.use(http.post('/api/cart/price', () => fail('upstream_unavailable', 'Pricing is down')));

/** @summary A guest's cart whose price read failed: "Không cập nhật được tổng tiền" with "Thử lại", at 1440 (not drawn; today's behaviour). */
export const PricingFailedDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: (context) => {
    cartOf([lensLine])();
    pricingFails(context);
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(dict.cart.priceError)).toBeVisible();
    await expect(canvas.getByRole('button', { name: dict.cart.retry })).toBeVisible();
  },
};

/** @summary The same failed price on a phone (not drawn). */
export const PricingFailedMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: (context) => {
    cartOf([lensLine])();
    pricingFails(context);
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(dict.cart.priceError)).toBeVisible();
  },
};

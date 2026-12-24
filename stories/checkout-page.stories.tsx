import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { http, HttpResponse } from 'msw';
import { shippingOptionLabels } from '@/content/mock';
import CheckoutPage from '@/app/[locale]/checkout/(flow)/page';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { lineKey } from '@/lib/cart/line-key';
import { formatPrice } from '@/lib/utils/format';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import type { CartLine } from '@/features/cart/cart.types';
import { answersNothing, handsOver } from './handover';

const dict = getDictionary('vi');
const t = dict.checkout;

const lens = (await mockCatalog.getProductBySlug('sandkiss'))!;
const variant = lens.variants[0];
const rx = { sameBothEyes: false, left: { sph: -2.5 }, right: { sph: -3 } } as const;
/** A pair of the Sandkiss lens: priced by `POST /api/cart/price`, which Mock Service Worker answers from the pricing mock. */
const lensLine: CartLine = {
  lineKey: lineKey(variant.id, rx), productId: lens.id, variantId: variant.id, name: lens.name, sku: variant.sku, color: variant.colorLabel,
  unitPrice: variant.price * 2, currency: 'VND', quantity: 1, image: lens.images[0], purchaseUnit: 'pair', rx, lensLine: 'moisture', replacement: lens.replacement,
};
const member = { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678', email: 'mai@example.vn' };

const checkingOut = (user: typeof member | null) => () => {
  useSessionStore.setState(user ? { user, status: 'authenticated' } : { user: null, status: 'anonymous' });
  useCartStore.setState({ lines: [lensLine], unticked: [], voucherCode: undefined, buyNowLine: null, hydrated: true });
};

/** A member the checkout read has no Address for (none saved, no past Order): the form stays empty. */
const nothingToFill: NonNullable<Story['beforeEach']> = ({ msw }) => {
  checkingOut(member)();
  msw.use(http.get('/api/checkout', () => HttpResponse.json({ ok: true, data: {} })));
};

/**
 * The whole checkout page as the server renders it (the shipping options come from the mock read), under the route's
 * own padding. The order summary reads `POST /api/cart/price`, the province and ward selects `GET /api/locations` and a
 * member's Address Book `/api/account/addresses`, all from the browser: Mock Service Worker answers them from the house
 * mocks (`.storybook/handlers.ts`). Guest `1097:66580` / `1133:8462`; member `1098:76855` / `1136:11020`.
 *
 * @summary The whole checkout page for the by-eye check: a guest's and a member's form with one priced lens pair, at 1440 and 375.
 */
const meta = {
  title: 'Checkout/CheckoutPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/checkout' } } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [async () => ({ page: await CheckoutPage({ params: Promise.resolve({ locale: 'vi' }) }) })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/** The page as it opens: the saved cart and the session are not read yet. */
const notReadYet: NonNullable<Story['beforeEach']> = (context) => {
  answersNothing(context);
  checkingOut(null)();
  useSessionStore.setState({ status: 'unknown' });
  useCartStore.setState({ hydrated: false });
};

/** @summary The checkout's skeleton while the saved cart is read, at 1440; it fades to the form and nothing moves. */
export const LoadingDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: notReadYet,
  play: handsOver,
};

/** @summary The checkout's skeleton while the saved cart is read, on a phone. */
export const LoadingMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: notReadYet,
  play: handsOver,
};

/** The order summary has the server's price: the lens pair's line total is on the page. */
const priced: NonNullable<Story['play']> = async ({ canvas }) => {
  await waitFor(() => expect(canvas.getAllByText(formatPrice(lensLine.unitPrice, 'VND', 'vi')).length).toBeGreaterThan(0));
};

/** @summary A guest's checkout at 1440: the empty form, the shipping and payment choices and the priced summary. Frame 1097:66580. */
export const GuestWithLinesDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: checkingOut(null),
  play: async (context) => {
    await priced(context);
    await expect(context.canvas.queryByRole('button', { name: dict.addressBook.open })).toBeNull();
  },
};

/** @summary A guest's checkout on a phone, with the sign-in banner above the form. Frame 1133:8462. */
export const GuestWithLinesMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: checkingOut(null),
  play: async (context) => {
    await priced(context);
    await expect(context.canvas.getByText(dict.signInBanner.title)).toBeVisible();
  },
};

/** A guest picks the first shipping option and MoMo: both cards are a gold border on white, at both widths (frame 1098:72279; the mobile frame 1133:9229 is not applied). */
const picksShippingAndMomo: NonNullable<Story['play']> = async (context) => {
  const { canvas, userEvent } = context;
  await priced(context);
  const shipping = canvas.getByRole('radio', { name: shippingOptionLabels.vi[0].label });
  const momo = canvas.getByRole('radio', { name: t.payment.methods.ewallet.name });
  await userEvent.click(shipping);
  await userEvent.click(momo);
  for (const radio of [shipping, momo]) {
    const label = radio.closest('label');
    if (!label) throw new Error('The radio is not inside its card');
    const card = getComputedStyle(label);
    await expect(radio).toBeChecked();
    // The card's colours transition (`transition-colors`): wait for the end of it.
    await waitFor(() => expect(card.borderTopColor).toBe('rgb(153, 126, 79)'));
    await expect(card.backgroundColor).toBe('rgb(255, 255, 255)');
  }
};

/** @summary A guest's checkout at 1440 with a Shipping Option and MoMo picked: each picked card is a gold border on white. Frame 1098:72279. */
export const GuestPicksOptionsDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: checkingOut(null),
  play: picksShippingAndMomo,
};

/** @summary The same on a phone: the picked cards are the desktop look, a gold border on white, with no cream fill. Frame 1098:72279 (the mobile frame 1133:9229 is not applied). */
export const GuestPicksOptionsMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: checkingOut(null),
  play: picksShippingAndMomo,
};

/** The member's default Address is in the form, its ward read from `/api/locations`. */
const filled: NonNullable<Story['play']> = async (context) => {
  const { canvas } = context;
  await priced(context);
  await waitFor(() => expect(canvas.getByLabelText(t.recipient)).toHaveValue('Nguyễn Thị Mai'));
  await expect(canvas.getByLabelText(t.line1)).toHaveValue('12 Lê Lợi');
  // The ward list is read from `/api/locations` after the province is set: wait for it, or the shot misses it.
  await waitFor(() => expect(canvas.getByLabelText(t.province)).toHaveTextContent('Hồ Chí Minh'));
  await waitFor(() => expect(canvas.getByLabelText(t.ward)).toHaveTextContent('Bến Nghé'));
};

/** @summary A member's checkout at 1440 as it arrives: filled with the Address the checkout read carries. Frame 1098:77692. */
export const MemberFilledDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: checkingOut(member),
  play: filled,
};

/** @summary The same on a phone. Frame 1136:11321, without its toast. */
export const MemberFilledMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: checkingOut(member),
  play: filled,
};

/** @summary A member with no Address to fill in, at 1440: the empty form with "Chọn từ địa chỉ đã lưu" at the right of section 1. Frame 1098:76855. */
export const MemberWithLinesDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: nothingToFill,
  play: async (context) => {
    await priced(context);
    await expect(context.canvas.getByRole('button', { name: dict.addressBook.open })).toBeVisible();
  },
};

/** @summary The same on a phone, with "Chọn địa chỉ đã lưu" and no sign-in banner. Frame 1136:11020. */
export const MemberWithLinesMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: nothingToFill,
  play: async (context) => {
    await priced(context);
    await expect(context.canvas.getByRole('button', { name: dict.addressBook.openShort })).toBeVisible();
  },
};

/** @summary A member opens the Address Book and taps "Sử dụng" on the default Address: the pop-up closes and the form holds that Address, its ward read from `/api/locations`, at 1440. */
export const MemberUsesSavedAddressDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: nothingToFill,
  play: async (context) => {
    const { canvas, userEvent } = context;
    await priced(context);
    await userEvent.click(canvas.getByRole('button', { name: dict.addressBook.open }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click((await screen.findAllByRole('button', { name: dict.addressBook.use }))[0]);
    await waitFor(() => expect(dialog).not.toBeVisible());
    await expect(canvas.getByLabelText(t.recipient)).toHaveValue('Nguyễn Thị Mai');
    await expect(canvas.getByLabelText(t.line1)).toHaveValue('12 Lê Lợi');
    // The ward list is read from `/api/locations` after the province is set: wait for it, or the shot misses it.
    await waitFor(() => expect(canvas.getByLabelText(t.province)).toHaveTextContent('Hồ Chí Minh'));
    await waitFor(() => expect(canvas.getByLabelText(t.ward)).toHaveTextContent('Bến Nghé'));
  },
};

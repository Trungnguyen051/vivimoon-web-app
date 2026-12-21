import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import CartPage from '@/app/[locale]/cart/page';
import { accessories } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { lineKey } from '@/lib/cart/line-key';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import type { CartLine } from '@/features/cart/cart.types';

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
 * Only the states that send no request are here: the pages with a priced cart (a guest or a member with lines, a
 * line no longer sold, pricing failed) read `POST /api/cart/price` and `GET /api/products?ids=` from the browser,
 * which a story cannot answer without a network mock (the project has no MSW).
 * Empty cart: desktop `1098:69992`, mobile `1131:7777`. Whole pages: `1097:60295`, `1098:73131`, `1131:8066`, `1136:10236`.
 *
 * @summary The whole cart page from the mock read, for the by-eye check of the empty cart and a cart with nothing ticked.
 */
const meta = {
  title: 'Cart/CartPage',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/cart' } } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [async () => ({ page: await CartPage({ params: Promise.resolve({ locale: 'vi' }) }) })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

const guestWith = (lines: CartLine[], unticked: string[] = []) => () => {
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useCartStore.setState({ lines, unticked, voucherCode: undefined, hydrated: true });
};

/** @summary The empty cart with its product row, at 1440, against `1098:69992`. */
export const EmptyDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: guestWith([]),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.cart.empty)).toBeVisible();
    await expect(canvas.getByRole('region', { name: dict.cart.discover })).toBeVisible();
    await expect(canvas.queryByRole('link', { name: dict.cart.orderButton })).toBeNull();
  },
};

/** @summary The empty cart with its product row on a phone, against `1131:7777`. */
export const EmptyMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: guestWith([]),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: dict.cart.emptyBrowse })).toBeVisible();
    await expect(canvas.getByRole('region', { name: dict.cart.discover })).toBeVisible();
  },
};

/** @summary A guest's cart with its one line unticked: every figure "—", the bar's "Đặt hàng" disabled, at 1440. */
export const NothingTickedDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: guestWith([accessoryLine], [accessoryLine.lineKey]),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: dict.cart.orderButton })).toBeDisabled();
  },
};

/** @summary The same cart on a phone: scrolled to the end, the page's last content ends above the sticky bar. */
export const NothingTickedMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: guestWith([accessoryLine], [accessoryLine.lineKey]),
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

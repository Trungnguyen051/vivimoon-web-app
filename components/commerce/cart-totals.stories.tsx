import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { CartTotals } from './cart-totals';

const dict = getDictionary('vi');

/** The cart's money rows, shared by the summary card and the sheet. Mock data: 3 units, 608.000₫, 30.000₫ saved. */
const meta = {
  title: 'Commerce/CartTotals',
  component: CartTotals,
  args: { subtotal: 608_000, subtotalCount: 3, saved: 30_000, shipping: 0, total: 578_000, currency: 'VND', locale: 'vi', dict },
  decorators: [(Story) => <div className="w-[343px] max-w-[calc(100vw-2rem)] lg:w-[456px]"><Story /></div>],
} satisfies Meta<typeof CartTotals>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use it in the summary card: subtotal, one "Giảm giá" for everything saved, shipping and the total in the larger size. Frame 1097:65631. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(fill(dict.cart.subtotalCount, { count: 3 }))).toBeVisible();
    await expect(canvas.getByText('-30.000₫')).toBeVisible();
    await expect(canvas.getByText(dict.cart.free)).toBeVisible();
    await expect(canvas.getByText('578.000₫')).toBeVisible();
  },
};

/** @summary The same rows on a phone, in the smaller type. Frame 1131:8517. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

/** @summary Use it in "Chi tiết thanh toán": the discount split into the product discount and the Voucher's, each left out at 0. Frame 1135:9698. */
export const Split: Story = {
  args: { split: { productDiscount: 20_000, voucherDiscount: 10_000, voucherCode: 'VIVI10' } },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(fillCount(dict.cart.subtotalItems, 3, 'vi'))).toBeVisible();
    await expect(canvas.getByText(dict.cart.productDiscount)).toBeVisible();
    await expect(canvas.getByText(fill(dict.cart.voucherCode, { code: 'VIVI10' }))).toBeVisible();
  },
};

/** @summary Before the response answers, or with nothing ticked, every figure is a dash. */
export const Pending: Story = {
  args: { subtotal: null, saved: null, shipping: null, total: null },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('—')).toHaveLength(4);
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { CartSummaryCard } from './cart-summary-card';

const dict = getDictionary('vi');

/** The cart's "Tóm tắt đơn hàng" card. Mock data: 3 units, 608.000₫, 30.000₫ saved, free shipping. */
const meta = {
  title: 'Commerce/CartSummaryCard',
  component: CartSummaryCard,
  args: {
    subtotal: 608_000, subtotalCount: 3, saved: 30_000, shipping: 0, total: 578_000,
    failed: false, onRetry: fn(), unavailableNote: false, needsRxNote: false, currency: 'VND', locale: 'vi', dict,
  },
  decorators: [(Story) => <div className="w-[343px] max-w-[calc(100vw-2rem)] p-4 lg:w-[456px]"><Story /></div>],
} satisfies Meta<typeof CartSummaryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use it in the cart's right column under the voucher card. Frame 1097:65631 (desktop). */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: dict.cart.orderSummary })).toBeVisible();
    await expect(canvas.getByText('578.000₫')).toBeVisible();
  },
};

/** @summary The same card on a phone: the smaller corners and type. Frame 1131:8517. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

/** @summary Pricing failed: the card says so and "Thử lại" prices again. */
export const Failed: Story = {
  args: { failed: true, subtotal: null, saved: null, shipping: null, total: null },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(dict.cart.priceError)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: dict.cart.retry }));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};

/** @summary A ticked line is no longer sold: the card notes that such lines are not counted and says to remove them to go on. */
export const UnavailableLine: Story = {
  args: { unavailableNote: true },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.cart.unavailableNote)).toBeVisible();
    await expect(canvas.getByText(dict.cart.unavailableBlocksCheckout)).toBeVisible();
  },
};

/** @summary A ticked lens carries no power, beside a line no longer sold: each kind has its own pair of notes. */
export const LineWithoutPower: Story = {
  args: { unavailableNote: true, needsRxNote: true },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.cart.needsRxNote)).toBeVisible();
    await expect(canvas.getByText(dict.cart.needsRxBlocksCheckout)).toBeVisible();
    await expect(canvas.getByText(dict.cart.unavailableNote)).toBeVisible();
  },
};

/** @summary Checkout's phone card "Chi tiết thanh toán" under the form: `flat`, with the title changed, no lines. Frame 1133:8693. */
export const PaymentDetailsFlat: Story = {
  args: { title: dict.cart.paymentDetails, flat: true },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: dict.cart.paymentDetails })).toBeVisible();
  },
};

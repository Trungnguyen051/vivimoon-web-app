import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { SuccessView } from '@/app/[locale]/checkout/success/success-view';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { PaymentOrder } from '@/lib/api/schemas/orders';

const dict = getDictionary('vi');
const t = dict.orderSuccess;

const baseOrder: PaymentOrder = {
  id: 'o1', code: 'VVM-ABC123', status: 'placed', placedAt: '2026-09-30T03:00:00Z',
  lines: [{ lineKey: 'l1', variantId: 'v1', quantity: 1, unitPrice: 578_000, lineTotal: 578_000, currency: 'VND' }],
  totals: { subtotal: 578_000, discount: 0, appliedVouchers: [], shipping: 0, total: 578_000, currency: 'VND' },
  address: { recipient: 'Nguyễn Thu Hà', phone: '0912345678', line1: '1 Trần Duy Hưng', ward: 'Dịch Vọng', province: 'HN' },
  payment: { method: 'cod', status: 'pending' },
};
const member: PaymentOrder = {
  ...baseOrder,
  loyaltyCard: { title: 'Bạn sắp lên hạng Vip Vilenser', body: 'Còn 3.750.000đ nữa để lên SVIP Vilenser — giảm 15% mọi đơn và được tặng 01 đôi lens 6 tháng vào tháng sinh nhật' },
};
const guest: PaymentOrder = {
  ...baseOrder,
  loyaltyCard: {
    title: 'Bạn sắp lên hạng Vip Vilenser',
    body: 'Còn 3.750.000đ nữa để lên SVIP Vilenser — giảm 15% mọi đơn và được tặng 01 đôi lens 6 tháng vào tháng sinh nhật',
  },
};

/**
 * The order success page's view from props, under the route's own padding: the order and the best-selling lenses
 * are what the server page reads. Desktop: member `1098:77651`, guest `1097:69421`; mobile (both): `1135:9874`.
 *
 * @summary The success view for a member, a guest and an unknown code, at 1440 and 375.
 */
const meta = {
  title: 'Checkout/SuccessPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/checkout/success' } } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  render: (args) => <SuccessView order={args.order} lenses={products.slice(0, 4)} locale="vi" dict={dict} />,
  args: { order: member },
} satisfies Meta<{ order: PaymentOrder | null }>;
export default meta;

type Story = StoryObj<typeof meta>;

/** @summary A member's order success at 1440: tier progress in the loyalty card. */
export const MemberDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { order: member },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('#VVM-ABC123')).toBeVisible();
    await expect(canvas.getByRole('heading', { name: 'Bạn sắp lên hạng Vip Vilenser' })).toBeVisible();
    await expect(canvas.getByRole('region', { name: t.more })).toBeVisible();
  },
};

/** @summary A guest's order success at 1440: the tier-up card as drawn. */
export const GuestDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { order: guest },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Bạn sắp lên hạng Vip Vilenser' })).toBeVisible();
  },
};

/** @summary Order success on a phone (375), against `1135:9874`. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { order: guest },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: t.continue })).toBeVisible();
  },
};

/** @summary An unknown code at 1440: no code line and no loyalty card, the rest shows. */
export const UnknownCode: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { order: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/^#/)).toBeNull();
    await expect(canvas.getByRole('region', { name: t.support.title })).toBeVisible();
  },
};

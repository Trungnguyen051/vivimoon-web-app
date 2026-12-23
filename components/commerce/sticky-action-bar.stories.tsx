import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { swipeCloses } from '@/components/ui/drawer-play';
import { CartTotals } from './cart-totals';
import { StickyActionBar } from './sticky-action-bar';

const dict = getDictionary('vi');

/** The cart's bar. Mock data: a 578.000₫ total with 30.000₫ saved. */
const meta = {
  title: 'Commerce/StickyActionBar',
  component: StickyActionBar,
  parameters: { layout: 'fullscreen' },
  args: { total: 578_000, saved: 30_000, label: dict.cart.orderButton, href: '/vi/checkout', disabled: false, currency: 'VND', locale: 'vi', dict },
  decorators: [(Story) => <div className="h-[600px] bg-neutral-6"><Story /></div>],
} satisfies Meta<typeof StickyActionBar>;

export default meta;
type Story = StoryObj<typeof meta>;

const details = (
  <CartTotals
    split={{ productDiscount: 20_000, voucherDiscount: 10_000, voucherCode: 'VIVI10' }}
    subtotal={608_000} subtotalCount={3} saved={null} shipping={0} total={578_000} currency="VND" locale="vi" dict={dict}
  />
);

/** @summary Use it fixed to the bottom of a page whose one action it is: total, saving and a block the bar's full height. Frame 1097:66572. */
export const EnabledDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: dict.cart.orderButton })).toHaveAttribute('href', '/vi/checkout');
    await expect(canvas.queryByRole('button', { name: new RegExp(dict.cart.showDetails) })).toBeNull();
  },
};

/** @summary The bar on a phone with the details chevron at the total. Frame 1131:8672. */
export const EnabledMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { details },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: new RegExp(dict.cart.showDetails) })).toHaveAttribute('aria-expanded', 'false');
  },
};

/** @summary Nothing ticked, a ticked line no longer sold, or a price not current: the kit's disabled button and "—". */
export const DisabledDesktop: Story = {
  args: { total: null, saved: 0, disabled: true },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: dict.cart.orderButton })).toBeDisabled();
  },
};

/** @summary The disabled bar on a phone. */
export const DisabledMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { total: null, saved: 0, disabled: true, details },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: dict.cart.orderButton })).toBeDisabled();
  },
};

/** @summary "Chi tiết thanh toán" open: the sheet with the split rows over the page, the bar kept under it with its chevron down. Frame 1135:9156. */
export const SheetOpen: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { details },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: new RegExp(dict.cart.showDetails) }));
    const sheet = await screen.findByRole('dialog', { name: dict.cart.paymentDetails });
    // The sheet fades in; it is visible once it has settled.
    await waitFor(() => expect(within(sheet).getByText(dict.cart.productDiscount)).toBeVisible());
    await expect(within(sheet).getByRole('button', { name: new RegExp(dict.cart.showDetails) })).toHaveAttribute('aria-expanded', 'true');
  },
};

/** @summary Check on a phone that a swipe down closes "Chi tiết thanh toán" and gives focus back to the bar's chevron. */
export const SwipeClosesMobile: Story = {
  tags: ['!manifest'],
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { details },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    const chevron = canvas.getByRole('button', { name: new RegExp(dict.cart.showDetails) });
    await userEvent.click(chevron);
    const sheet = await screen.findByRole('dialog', { name: dict.cart.paymentDetails });
    await swipeCloses(sheet, chevron);
  },
};

/** @summary Checkout's bar: "Thanh toán" is a submit button of the page's form, not a link. Frame 1098:71720. */
export const SubmitsForm: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { label: dict.checkout.pay, form: 'checkout-form', href: undefined },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: dict.checkout.pay })).toHaveAttribute('form', 'checkout-form');
  },
};

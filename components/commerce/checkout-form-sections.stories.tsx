import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locations, shippingOptionLabels } from '@/content/mock';
import { CheckoutFormSections, type CheckoutFields } from './checkout-form-sections';

const dict = getDictionary('vi');
const t = dict.checkout;

const EMPTY: CheckoutFields = { recipient: '', phone: '', loyaltyPhone: '', email: '', province: '', ward: '', line1: '', note: '' };
const FILLED: CheckoutFields = {
  recipient: 'Nguyễn Thị Mai', phone: '0912345678', loyaltyPhone: '0912345678', email: 'mai@example.vn',
  province: 'Hà Nội', ward: 'Đại Mỗ', line1: '12 Lê Lợi', note: 'Giao giờ hành chính',
};
const required = { recipient: t.errors.required, phone: t.errors.required, loyaltyPhone: t.errors.required, province: t.errors.required, ward: t.errors.required, line1: t.errors.required };

/**
 * Checkout's three numbered sections (contact, shipping, payment) drawn from props: the page owns the values, the
 * errors and the picks. Figma frames `1097:66580`, `1098:72244`, `1133:8462`, `1133:8747`, `1133:9034`.
 */
const meta = {
  title: 'Commerce/CheckoutFormSections',
  component: CheckoutFormSections,
  parameters: { layout: 'fullscreen' },
  args: {
    dict, values: EMPTY, onChange: fn(), onShippingOption: fn(), onPaymentMethod: fn(),
    shippingOptions: shippingOptionLabels.vi, shippingOptionId: undefined, paymentMethod: undefined,
    locations: { provinces: Object.keys(locations), wards: [] },
  },
  decorators: [(Story) => <div className="w-full max-w-[800px] px-4 md:px-10 lg:px-0"><Story /></div>],
} satisfies Meta<typeof CheckoutFormSections>;

export default meta;
type Story = StoryObj<typeof meta>;
const desktop = { viewport: { value: 'desktop' } };
const mobile = { viewport: { value: 'mobile' } };

const filledArgs = {
  values: FILLED, shippingOptionId: shippingOptionLabels.vi[0].id, paymentMethod: 'cod' as const,
  locations: { provinces: Object.keys(locations), wards: locations['Hà Nội'] },
};
const errorArgs = { errors: required, shippingError: t.errors.shippingRequired, paymentError: t.errors.paymentRequired };

const emptyPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByLabelText(t.recipient)).toHaveValue('');
  await expect(canvas.getByLabelText(t.ward)).toBeDisabled();
  for (const r of canvas.getAllByRole('radio')) await expect(r).not.toBeChecked();
};
const filledPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByLabelText(t.loyaltyPhone)).toHaveValue(FILLED.loyaltyPhone);
  await expect(canvas.getByRole('radio', { name: shippingOptionLabels.vi[0].label })).toBeChecked();
};
const errorsPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByText(t.errors.required)).toHaveLength(6);
  await expect(canvas.getByText(t.errors.shippingRequired)).toBeInTheDocument();
  await expect(canvas.getByText(t.errors.paymentRequired)).toBeInTheDocument();
};

/** @summary Use it for the form as a shopper arrives: every field empty, nothing picked, the ward disabled. */
export const Empty: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: desktop, play: emptyPlay };
/** @summary The empty form on a phone, with its starred labels and the 8px bars between sections. */
export const EmptyMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: mobile, play: emptyPlay };
/** @summary Every field filled and both choices picked. */
export const Filled: Story = { args: filledArgs, globals: desktop, play: filledPlay };
/** @summary The filled form on a phone. */
export const FilledMobile: Story = { args: filledArgs, globals: mobile, play: filledPlay };
/** @summary After "Thanh toán" with everything missing: a message under each required field and each choice. */
export const WithErrors: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: errorArgs, globals: desktop, play: errorsPlay };
/** @summary Every error on a phone. */
export const WithErrorsMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: errorArgs, globals: mobile, play: errorsPlay };

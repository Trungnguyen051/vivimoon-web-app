import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { PaymentMethodPicker } from './payment-method-picker';

const dict = getDictionary('vi');

/** The "Thanh toán" choice: COD, QR and MoMo one under the other. Figma frames `1097:66580`, `1098:72244` (desktop), `1133:8462`, `1133:8747` (mobile). */
const meta = {
  title: 'Commerce/PaymentMethodPicker',
  component: PaymentMethodPicker,
  args: { value: undefined, onChange: fn(), dict },
  decorators: [(Story) => <div className="w-full max-w-[800px] p-4"><Story /></div>],
} satisfies Meta<typeof PaymentMethodPicker>;

export default meta;
type Story = StoryObj<typeof meta>;
const desktop = { viewport: { value: 'desktop' } };
const mobile = { viewport: { value: 'mobile' } };

const nonePicked: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByRole('radio')).toHaveLength(3);
  for (const r of canvas.getAllByRole('radio')) await expect(r).not.toBeChecked();
};
const momoPicked: Story['play'] = async ({ canvas }) => { await expect(canvas.getByRole('radio', { name: dict.checkout.payment.methods.ewallet.name })).toBeChecked(); };
const withError = { error: dict.checkout.errors.paymentRequired };
const errorShown: Story['play'] = async ({ canvas }) => { await expect(canvas.getByRole('alert')).toHaveTextContent(dict.checkout.errors.paymentRequired); await expect(canvas.getByRole('radiogroup')).toHaveAccessibleDescription(dict.checkout.errors.paymentRequired); };

/** @summary Use it before the shopper picks: three methods, nothing picked. */
export const Empty: Story = { globals: desktop, play: nonePicked };
/** @summary The same on a phone. */
export const EmptyMobile: Story = { globals: mobile, play: nonePicked };
/** @summary One method picked: a gold border on white and the radio on (frame 1098:72279). */
export const Picked: Story = { args: { value: 'ewallet' }, globals: desktop, play: momoPicked };
/** @summary One method picked, on a phone: the same gold border on white as desktop, no cream fill (frame 1098:72279; the mobile frame 1133:9229 is not applied). */
export const PickedMobile: Story = { args: Picked.args, globals: mobile, play: momoPicked };
/** @summary Nothing picked after "Thanh toán" was pressed: the message in red under the options. */
export const WithError: Story = { args: withError, globals: desktop, play: errorShown };
/** @summary The error on a phone. */
export const WithErrorMobile: Story = { args: withError, globals: mobile, play: errorShown };

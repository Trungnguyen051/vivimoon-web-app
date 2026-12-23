import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { shippingOptionLabels } from '@/content/mock';
import { ShippingOptions } from './shipping-options';

const dict = getDictionary('vi');

/** The "Vận chuyển" choice, drawn from props. Figma frames `1097:66580`, `1098:72244` (desktop), `1133:8462`, `1133:8747` (mobile). */
const meta = {
  title: 'Commerce/ShippingOptions',
  component: ShippingOptions,
  args: { options: shippingOptionLabels.vi, value: undefined, onChange: fn(), dict },
  decorators: [(Story) => <div className="w-full max-w-[800px] p-4"><Story /></div>],
} satisfies Meta<typeof ShippingOptions>;

export default meta;
type Story = StoryObj<typeof meta>;
const desktop = { viewport: { value: 'desktop' } };
const mobile = { viewport: { value: 'mobile' } };

const nonePicked: Story['play'] = async ({ canvas }) => {
  for (const r of canvas.getAllByRole('radio')) await expect(r).not.toBeChecked();
};
const expressPicked: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('radio', { name: shippingOptionLabels.vi[0].label })).toBeChecked();
};
const withError = { error: dict.checkout.errors.shippingRequired };
const errorShown: Story['play'] = async ({ canvas }) => { await expect(canvas.getByRole('alert')).toHaveTextContent(dict.checkout.errors.shippingRequired); await expect(canvas.getByRole('radiogroup')).toHaveAccessibleDescription(dict.checkout.errors.shippingRequired); };

/** @summary Use it before the shopper picks: the options side by side, nothing picked. */
export const Empty: Story = { globals: desktop, play: nonePicked };
/** @summary The same, stacked on a phone. */
export const EmptyMobile: Story = { globals: mobile, play: nonePicked };
/** @summary One option picked: a gold border on white and the radio on (frame 1098:72279); the lightning for `express`, the truck for the others. */
export const Picked: Story = { args: { value: 'express' }, globals: desktop, play: expressPicked };
/** @summary One option picked, on a phone: the same gold border on white as desktop, no cream fill (frame 1098:72279; the mobile frame 1133:9229 is not applied). */
export const PickedMobile: Story = { args: Picked.args, globals: mobile, play: expressPicked };
/** @summary Nothing picked after "Thanh toán" was pressed: the message in red under the options. */
export const WithError: Story = { args: withError, globals: desktop, play: errorShown };
/** @summary The error on a phone. */
export const WithErrorMobile: Story = { args: withError, globals: mobile, play: errorShown };

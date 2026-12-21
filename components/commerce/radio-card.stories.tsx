import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { Flash } from '@untitledui/icons';
import { RadioCard } from './radio-card';

/** One option of a checkout choice. Figma frames `1097:68315` (desktop) and `1133:8658` (mobile). */
const meta = {
  title: 'Commerce/RadioCard',
  component: RadioCard,
  args: { name: 'demo', value: 'express', checked: false, onChange: fn(), icon: Flash, title: 'Hoả tốc (1-2 giờ)' },
  decorators: [(Story) => <div className="w-full max-w-[400px]"><Story /></div>],
} satisfies Meta<typeof RadioCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use it for an option not picked yet; pressing it calls `onChange`. */
export const Off: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Hoả tốc (1-2 giờ)' }));
    await expect(args.onChange).toHaveBeenCalled();
  },
};

/** @summary The picked option: gold border (Primary/04), cream fill (Primary/01) and the radio on (1098:72279). */
export const On: Story = {
  args: { checked: true },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => { await expect(canvas.getByRole('radio')).toBeChecked(); },
};

/** @summary The picked card on a phone, as drawn: gold border on a cream fill (1133:9229). */
export const OnMobile: Story = { args: { checked: true }, globals: { viewport: { value: 'mobile' } } };

/** @summary The same card on a phone: 32px tile, 14px label. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

/** @summary An option whose tile is a picture, as the MoMo mark is. */
export const WithMark: Story = { args: { icon: undefined, mark: '/payment/momo.png', title: 'Ví điện tử Momo', value: 'ewallet' }, globals: { viewport: { value: 'desktop' } } };

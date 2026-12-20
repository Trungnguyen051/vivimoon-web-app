import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { GiftBox } from './gift-box';

/** The mock read's Gift Box, which every 6-month lens carries. */
const gift = products.find((p) => p.giftBox)!.giftBox!;

/**
 * The Gift Box (spec #384): desktop `1097:30850` under the gallery in `1095:26210` (624 wide, the
 * items in two columns), mobile `1129:2475` between the price and the unit switch (343 wide, one column).
 */
const meta = {
  title: 'Commerce/GiftBox',
  component: GiftBox,
  args: { title: gift.title.vi, image: gift.image, items: gift.items.map((item) => ({ id: item.id, text: item.text.vi })) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: gift.title.vi })).toBeVisible();
    for (const item of gift.items) await expect(canvas.getByText(item.text.vi)).toBeVisible();
  },
} satisfies Meta<typeof GiftBox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the desktop Gift Box against `1097:30850`: white title on black, the picture, four items in two columns. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  decorators: [(Story) => <div className="w-[624px]"><Story /></div>],
};

/** @summary Use to check the phone Gift Box against `1129:2475`: the same box at 12px, the items in one column. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  decorators: [(Story) => <div className="-mx-2"><Story /></div>],
};

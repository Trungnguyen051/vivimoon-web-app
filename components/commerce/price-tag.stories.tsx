import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { PriceTag } from './price-tag';

/** A price through the shared formatter, with "₫" (ADR 0040), in each weight the frames draw. */
const meta = {
  title: 'Commerce/PriceTag',
  component: PriceTag,
  args: { price: 95_000, currency: 'VND', locale: 'vi' },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof PriceTag>;
export default meta;

type Story = StoryObj<typeof meta>;

/** @summary The default semibold price, as the products pages and the order history show it. */
export const Semibold: Story = {
  args: { className: 'text-body-20' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('95.000₫')).toBeVisible();
  },
};

/** @summary The regular weight of the buy box and quick-add price (1095:20870, 1127:1444); use it only there. */
export const Regular: Story = {
  args: { weight: 'regular', className: 'text-body-28 text-primary-4' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('95.000₫')).toBeVisible();
  },
};

/** @summary A sale: the price in the primary colour, the was-price struck through and the discount. */
export const OnSale: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { compareAtPrice: 125_000, className: 'text-body-20' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('125.000₫')).toBeVisible();
    await expect(canvas.getByText('-24%')).toBeVisible();
  },
};

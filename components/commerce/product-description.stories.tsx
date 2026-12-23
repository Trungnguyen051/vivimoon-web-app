import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ProductDescription, descriptionFromRead } from './product-description';

/** A 6-month lens from the mock read: the drawn description and all four figures. */
const lens = products.find((p) => p.slug === 'sweetie-black')!;
const vi = getDictionary('vi');
const props = descriptionFromRead(lens, vi, 'vi')!;
const { texts } = vi.pdp.description;

/** "Mô tả sản phẩm" (spec #384): desktop `1096:28941`, mobile `1129:4018` and `1129:4055`. */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3, D6); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/ProductDescription',
  component: ProductDescription,
  args: props,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: props.title })).toBeVisible();
    for (const row of props.rows) await expect(canvas.getByText(row.value)).toBeVisible();
  },
} satisfies Meta<typeof ProductDescription>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check desktop against `1096:28941`: the card with figures, picture box and table, the three texts in the right panel. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    for (const title of Object.values(texts)) await expect(canvas.getByRole('heading', { level: 3, name: title })).toBeVisible();
    await expect(canvas.getByRole('img', { name: lens.name })).toBeVisible();
  },
};

/** @summary Use to check a lens whose read carries no picture: the white box is left out and the table moves up. */
export const DesktopNoPicture: Story = {
  args: { image: undefined },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('img')).toBeNull();
  },
};

/** @summary Use to check a phone against `1129:4018` + `1129:4055`: figures, table, then the texts as accordions, the first open. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(Object.values(texts).map((title) => canvas.getByRole('button', { name: title }).getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false']);
  },
};

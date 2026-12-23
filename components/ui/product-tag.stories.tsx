import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ProductTag } from './product-tag';

/** Mirrors the kit's "tag/ Product" frame: Bán chạy, then Mới. */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'UI/Product tag', component: ProductTag } satisfies Meta<typeof ProductTag>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The two tones the kit draws: dark for "Bán chạy" (best seller), gold for "Mới" (new).
 *
 * @summary Dark and gold product tags.
 */
export const Tags: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4 bg-neutral-6 p-6">
      <ProductTag>Bán chạy</ProductTag>
      <ProductTag tone="gold">Mới</ProductTag>
    </div>
  ),
};

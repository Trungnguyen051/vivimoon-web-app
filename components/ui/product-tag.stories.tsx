import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ProductTag } from './product-tag';

/** Mirrors the kit's "tag/ Product" frame: Bán chạy, then Mới. */
const meta = { title: 'UI/Product tag', component: ProductTag } satisfies Meta<typeof ProductTag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tags: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4 bg-neutral-6 p-6">
      <ProductTag>Bán chạy</ProductTag>
      <ProductTag tone="gold">Mới</ProductTag>
    </div>
  ),
};

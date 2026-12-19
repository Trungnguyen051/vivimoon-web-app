import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Heart } from './heart';

/** Mirrors the kit's Heart frame: off then on, small (28) over big (40). */
const meta = { title: 'UI/Heart', component: Heart } satisfies Meta<typeof Heart>;

export default meta;
type Story = StoryObj<typeof meta>;

function Pair({ size }: { size: 'small' | 'big' }) {
  return (
    <div className="flex items-center gap-6 bg-neutral-6 p-6">
      <Heart size={size} aria-label="Yêu thích" />
      <Heart size={size} on aria-label="Yêu thích" />
    </div>
  );
}

/**
 * The 28px heart for product cards and other dense tiles, off then on.
 *
 * @summary Small favourite toggle, off and on.
 */
export const Small: Story = { render: () => <Pair size="small" /> };

/**
 * The 40px heart for the product page, where it sits beside the main actions, off then on.
 *
 * @summary Big favourite toggle, off and on.
 */
export const Big: Story = { render: () => <Pair size="big" /> };

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { Heart } from './heart';

/** Mirrors the kit's Heart frame: off then on, small (28) over big (40). */
const meta = { title: 'UI/Heart', component: Heart, args: { pressed: false } } satisfies Meta<typeof Heart>;

export default meta;
type Story = StoryObj<typeof meta>;

const announced: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByRole('button').map((heart) => heart.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
};

function Pair({ size }: { size: 'small' | 'big' }) {
  return (
    <div className="flex items-center gap-6 bg-neutral-6 p-6">
      <Heart size={size} pressed={false} aria-label="Yêu thích" />
      <Heart size={size} pressed aria-label="Yêu thích" />
    </div>
  );
}

/**
 * The 28px heart for product cards and other dense tiles, off then on.
 *
 * @summary Small favourite toggle, off and on.
 */
export const Small: Story = { render: () => <Pair size="small" />, play: announced };

/**
 * The 40px heart for the product page, where it sits beside the main actions, off then on.
 *
 * @summary Big favourite toggle, off and on.
 */
export const Big: Story = { render: () => <Pair size="big" />, play: announced };

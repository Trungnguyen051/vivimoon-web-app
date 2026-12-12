import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Heart } from './heart';

/** Mirrors the kit's Heart frame: off then on, small (28) over big (40). */
const meta = { title: 'UI/Heart', component: Heart } satisfies Meta<typeof Heart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-6 bg-neutral-6 p-6">
      {(['small', 'big'] as const).map((size) => (
        <div key={size} className="flex items-center gap-6">
          <Heart size={size} aria-label="Yêu thích" />
          <Heart size={size} on aria-label="Yêu thích" />
        </div>
      ))}
    </div>
  ),
};

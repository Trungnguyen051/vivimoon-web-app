import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { AspectRatio } from './aspect-ratio';

const meta = { title: 'UI/AspectRatio', component: AspectRatio } satisfies Meta<typeof AspectRatio>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to pick a ratio for media that must keep its shape: square, 4:3 and 16:9 side by side.
 *
 * @summary Boxes at 1, 4:3 and 16:9.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { ratio: 1 },
  render: () => (
    <div className="flex gap-6 bg-neutral-6 p-6">
      {[1, 4 / 3, 16 / 9].map((ratio) => (
        <AspectRatio
          key={ratio}
          ratio={ratio}
          className="flex w-40 items-center justify-center bg-white text-body-14 text-neutral-1"
        >
          {ratio.toFixed(2)}
        </AspectRatio>
      ))}
    </div>
  ),
};

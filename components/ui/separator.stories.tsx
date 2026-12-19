import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Separator } from './separator';

const meta = { title: 'UI/Separator', component: Separator } satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A horizontal rule between stacked blocks and a vertical one between inline items.
 *
 * @summary Horizontal and vertical separators.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex w-80 flex-col gap-4 bg-neutral-6 p-6 text-body-14 text-neutral-1">
      Above
      <Separator />
      <div className="flex h-6 items-center gap-4">
        Left
        <Separator orientation="vertical" />
        Right
      </div>
    </div>
  ),
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Skeleton } from './skeleton';

const meta = { title: 'UI/Skeleton', component: Skeleton } satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A text-line bar and a round avatar placeholder, shaped through `className`.
 *
 * @summary Line and circle skeleton placeholders.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex flex-col gap-4 bg-neutral-6 p-6 text-body-14 text-neutral-1">
      Skeleton placeholders
      <div className="flex flex-col gap-4 bg-white p-4"><Skeleton className="h-4 w-60" />
      <Skeleton className="size-12 rounded-full" /></div>
    </div>
  ),
};

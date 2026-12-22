import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { Progress, ProgressIndicator, ProgressTrack } from './progress';

const meta = { title: 'Kit/Progress', component: Progress } satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  args: { value: 40 },
  render: (args) => (
    <Progress {...args} aria-label="Tiến độ miễn phí vận chuyển">
      <ProgressTrack><ProgressIndicator /></ProgressTrack>
    </Progress>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
  },
});

/**
 * Use to check the bar 40% full in its default, Freeship look at desktop width.
 *
 * @summary The progress bar at 1440.
 */
export const Desktop = at('desktop');
/**
 * Use to check the same bar at phone width.
 *
 * @summary The progress bar at 375.
 */
export const Mobile = at('mobile');

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { PowerChip } from './power-chip';

/** Mirrors the kit's "Độ cận" frame (#274): default, selected, disabled, on Neutral/06. */
const meta = { title: 'Commerce/PowerChip', component: PowerChip } satisfies Meta<typeof PowerChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex flex-col items-start gap-6 bg-neutral-6 p-6">
      <PowerChip>0</PowerChip>
      <PowerChip selected>0</PowerChip>
      <PowerChip disabled>0</PowerChip>
    </div>
  ),
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Radio } from './radio';

/** Mirrors the kit's "Ratio" frame (#274): off, then on, on Neutral/06. */
const meta = { title: 'UI/Radio', component: Radio } satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex items-center gap-6 bg-neutral-6 p-6">
      <Radio name="kit" aria-label="Off" />
      <Radio name="kit" aria-label="On" defaultChecked />
    </div>
  ),
};

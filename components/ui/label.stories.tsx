import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Label } from './label';

const meta = { title: 'UI/Label', component: Label } satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

// The label steps from 12px to 14px at `lg`.
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <Label>Label text</Label>
    </div>
  ),
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <Label>Label text</Label>
    </div>
  ),
};

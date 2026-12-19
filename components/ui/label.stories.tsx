import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Label } from './label';

const meta = { title: 'UI/Label', component: Label } satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The label at desktop width, where it is 14px.
 *
 * @summary Label at desktop width.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <Label>Label text</Label>
    </div>
  ),
};
/**
 * The label at mobile width, where it is 12px.
 *
 * @summary Label at mobile width.
 */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <Label>Label text</Label>
    </div>
  ),
};

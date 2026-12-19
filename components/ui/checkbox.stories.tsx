import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Checkbox } from './checkbox';

const meta = { title: 'UI/Checkbox', component: Checkbox } satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to see both states of the checkbox; mirrors the kit's Checkbox frame (#274), unchecked then checked, on Neutral/06.
 *
 * @summary Unchecked and checked checkbox.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex items-center gap-6 bg-neutral-6 p-6">
      <Checkbox aria-label="Unchecked" />
      <Checkbox aria-label="Checked" defaultChecked />
    </div>
  ),
};

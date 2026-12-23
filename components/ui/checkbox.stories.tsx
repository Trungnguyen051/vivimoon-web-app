import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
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

/**
 * Use for a "select all" whose list is only partly ticked. The kit draws no such state (designer gap, spec #446): it is the
 * ticked box with a white dash.
 *
 * @summary Some but not all selected: a white dash, announced as mixed.
 */
export const SomeSelected: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { 'aria-label': 'Select all', indeterminate: true },
  render: (args) => (
    <div className="flex bg-neutral-6 p-6">
      <Checkbox {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).toBePartiallyChecked();
  },
};

/**
 * Use to put words beside the box: wrap both in a `<label>`. Pressing the words ticks the box, and so does Space.
 *
 * @summary A checkbox named by its label, ticked by a press on the words or by Space.
 */
export const WithLabel: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <label className="flex cursor-pointer items-center gap-3 bg-neutral-6 p-6 text-body-16 text-neutral-1">
      <Checkbox />
      Remember this
    </label>
  ),
  play: async ({ canvas, userEvent }) => {
    const box = canvas.getByRole('checkbox', { name: 'Remember this' });
    await userEvent.click(canvas.getByText('Remember this'));
    await expect(box).toBeChecked();
    box.focus();
    await userEvent.keyboard(' ');
    await expect(box).not.toBeChecked();
    await userEvent.keyboard(' ');
    await expect(box).toBeChecked();
    box.blur();
  },
};

/**
 * Use when the choice cannot be changed here, as the default Address's own box. It looks the same as an active one, and neither
 * a press on its words nor Tab reaches it.
 *
 * @summary A ticked checkbox that is off.
 */
export const Disabled: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <label className="flex items-center gap-3 bg-neutral-6 p-6 text-body-16 text-neutral-1">
      <Checkbox defaultChecked disabled />
      Cannot change
    </label>
  ),
  play: async ({ canvas, userEvent }) => {
    const box = canvas.getByRole('checkbox', { name: 'Cannot change' });
    await expect(box).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(canvas.getByText('Cannot change'));
    await expect(box).toBeChecked();
    await userEvent.tab();
    await expect(box).not.toHaveFocus();
  },
};

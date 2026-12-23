import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { RadioGroup, RadioGroupItem } from './radio-group';

/** A choice of one. Mirrors the kit's "Ratio" frame (#274) on Neutral/06. */
const meta = { title: 'UI/RadioGroup', component: RadioGroup, subcomponents: { RadioGroupItem } } satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * An unselected and a selected radio in one group, the two states the kit draws.
 *
 * @summary Radio off and on.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <RadioGroup aria-label="Kit" defaultValue="on" className="flex items-center gap-6 bg-neutral-6 p-6">
      <RadioGroupItem value="off" aria-label="Off" />
      <RadioGroupItem value="on" aria-label="On" />
    </RadioGroup>
  ),
};

/**
 * Use for a list of choices with words: each radio in a `<label>`, the group named by its heading. Tab reaches the picked one,
 * arrow keys move and pick, and an option that is off is skipped.
 *
 * @summary Labelled options, one of them off, used from the keyboard.
 */
export const WithLabels: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="flex flex-col gap-3 bg-neutral-6 p-6 text-body-14 text-neutral-1">
      <p id="delivery">Delivery</p>
      <RadioGroup aria-labelledby="delivery" defaultValue="standard" className="gap-4">
        <label className="flex items-center gap-3"><RadioGroupItem value="standard" />Standard</label>
        <label className="flex items-center gap-3 opacity-50"><RadioGroupItem value="express" disabled />Express</label>
        <label className="flex items-center gap-3"><RadioGroupItem value="pickup" />Pick up</label>
      </RadioGroup>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('radiogroup', { name: 'Delivery' })).toBeVisible();
    await userEvent.tab();
    await expect(canvas.getByRole('radio', { name: 'Standard' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    const pickup = canvas.getByRole('radio', { name: 'Pick up' });
    await expect(pickup).toHaveFocus();
    await expect(pickup).toBeChecked();
    await userEvent.click(canvas.getByText('Standard'));
    await expect(canvas.getByRole('radio', { name: 'Standard' })).toBeChecked();
    (document.activeElement as HTMLElement).blur();
  },
};

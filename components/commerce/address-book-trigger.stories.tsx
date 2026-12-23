import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { AddressBookTrigger } from './address-book-trigger';

const dict = getDictionary('vi');

/** The member's link at the right of checkout's section 1 heading: Figma `1098:76855` (1440) and `1136:11020` (375).
 *
 * @summary Stories of the member's Address Book link at 1440 and 375.
 */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/AddressBookTrigger',
  component: AddressBookTrigger,
  args: { dict, onClick: fn() },
  decorators: [(Story) => <div className="m-4 flex justify-end"><Story /></div>],
} satisfies Meta<typeof AddressBookTrigger>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.addressBook.open }));
    await expect(args.onClick).toHaveBeenCalled();
  },
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => { await expect(canvas.getByRole('button', { name: dict.addressBook.openShort })).toBeInTheDocument(); },
};

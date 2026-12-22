import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { InputOTP, InputOTPSlot } from './input-otp';

/** The kit's OTP frame (#273): filled, typing and empty boxes, on Neutral/06. */
const meta = {
  title: 'UI/InputOTP',
  component: InputOTP,
  args: {
    'aria-label': 'Mã xác minh',
    maxLength: 6,
    children: Array.from({ length: 6 }, (_, i) => <InputOTPSlot key={i} index={i} />),
  },
  decorators: [(Story) => <div className="bg-neutral-6 p-6"><Story /></div>],
} satisfies Meta<typeof InputOTP>;

export default meta;
type Story = StoryObj<typeof InputOTP>;

const typing: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('textbox'), '48');
    await waitFor(() => expect(canvas.getByRole('textbox')).toHaveValue('48'));
  },
};

/**
 * The three looks a box has while a code is typed: filled, typing (darkened, with the caret) and
 * empty. Use it to check the outline colours when the field changes.
 *
 * @summary Code boxes filled, typing and empty, on desktop.
 */
export const Desktop: Story = { ...typing, globals: { viewport: { value: 'desktop' } } };

/**
 * The same three looks at phone size, where the boxes are smaller and spread across the row
 * instead of sitting together. Use it to check that six boxes still fit when their size or the
 * space around them changes.
 *
 * @summary Code boxes filled, typing and empty, on a phone.
 */
export const Mobile: Story = { ...typing, globals: { viewport: { value: 'mobile' } } };

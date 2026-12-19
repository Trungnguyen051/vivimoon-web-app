import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { OtpBox } from './otp-box';

/** Mirrors the kit's OTP frame (#273): typing (focused), empty, then filled, on Neutral/06. */
const meta = { title: 'UI/OtpBox', component: OtpBox } satisfies Meta<typeof OtpBox>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The three boxes the kit draws for a code entry: focused (typing), empty and filled. Use it
 * to check the outline colours when the field changes.
 *
 * @summary OTP box typing, empty and filled.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex flex-col items-start gap-6 bg-neutral-6 p-6">
      <OtpBox aria-label="Typing" className="border-neutral-1" />
      <OtpBox aria-label="Empty" />
      <OtpBox aria-label="Filled" defaultValue="3" />
    </div>
  ),
};

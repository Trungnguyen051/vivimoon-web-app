import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { StepHeading } from './step-heading';

/** The numbered title of a checkout section. Figma frames `1097:66580` (desktop), `1133:8462` (mobile). */
const meta = {
  title: 'Commerce/StepHeading',
  component: StepHeading,
  args: { step: 1, children: 'Thông tin nhận hàng' },
} satisfies Meta<typeof StepHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use it to head a checkout section on desktop: a 40px black circle and the 28px title. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => { await expect(canvas.getByRole('heading', { name: 'Thông tin nhận hàng' })).toBeInTheDocument(); },
};

/** @summary The same heading on a phone: a 24px circle and the 18px title. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

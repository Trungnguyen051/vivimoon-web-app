import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { CopyButton } from './copy-button';

/**
 * Copies `value`; the icon turns to a tick for two seconds. `icon` replaces the copy icon (the success page
 * draws its own, same as Figma `1098:77651`).
 */
const meta = {
  title: 'Commerce/CopyButton',
  component: CopyButton,
  args: { value: 'VV-123456', label: 'Copy order code', copiedLabel: 'Copied' },
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { viewport: { value: 'desktop' } };
const mobile = { viewport: { value: 'mobile' } };

/**
 * Use beside a code a shopper may paste elsewhere, where the frame draws no icon of its own.
 *
 * @summary The kit's copy icon at 16px, with the 1.5px line every icon has.
 */
export const Default: Story = {
  globals: desktop,
  play: async ({ canvas }) => {
    const icon = canvas.getByRole('button', { name: 'Copy order code' }).querySelector('svg')!;
    await expect(icon).toHaveStyle({ width: '16px', height: '16px', strokeWidth: '1.5px', stroke: 'rgb(89, 89, 89)' });
    // Without it the line shrinks with the icon, to 1px here.
    await expect(icon.querySelector('path')).toHaveStyle({ vectorEffect: 'non-scaling-stroke' });
  },
};

export const CustomIcon: Story = {
  globals: desktop,
  args: { icon: <span data-testid="custom-icon" className="text-xs">&#10063;</span> },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('custom-icon')).toBeInTheDocument();
  },
};

export const Copied: Story = {
  globals: desktop,
  args: { icon: <span data-testid="custom-icon" className="text-xs">&#10063;</span> },
  play: async ({ canvas }) => {
    await userEvent.setup().click(canvas.getByRole('button', { name: 'Copy order code' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Copied');
    await expect(canvas.queryByTestId('custom-icon')).not.toBeInTheDocument();
  },
};

export const CopiedMobile: Story = { ...Copied, globals: mobile };

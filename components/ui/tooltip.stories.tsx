import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { Button } from './button';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const WORDS = 'Đã đạt tối đa 10 địa chỉ';

/**
 * The kit's tooltip, built on Base UI. Not drawn as a component in the Finalize UI: the address book's rule note (`1297:31589`) writes
 * "nút Thêm địa chỉ disable + tooltip", so the look (dark `neutral-1` box, white 12/16 text on a phone and 14/20 from desktop, radius 8,
 * above its trigger) is the build's own, as spec #425 default 22 sets: it opens on hover and focus, above the button.
 */
const meta = {
  title: 'Kit/Tooltip',
  parameters: { layout: 'centered' },
  decorators: [(Story) => <div className="flex h-40 w-80 max-w-full items-end justify-center pb-6"><Story /></div>],
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Use when a control is off and the member needs the reason: the disabled button sits in a focusable wrapper, which is the trigger, so
 * the keyboard reaches the tooltip too. Rendered open so the picture is deterministic.
 *
 * @summary Open tooltip above an off button inside its focusable wrapper.
 */
export const OnDisabledButton: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <Tooltip open>
      <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-full" />}>
        <Button disabled>Thêm địa chỉ</Button>
      </TooltipTrigger>
      <TooltipContent>{WORDS}</TooltipContent>
    </Tooltip>
  ),
  play: async () => {
    await expect(screen.getByText(WORDS)).toBeVisible();
  },
};

/** @summary Open tooltip on a phone: the text at 12/16 and the box kept inside the screen. */
export const OnDisabledButtonMobile: Story = { ...OnDisabledButton, globals: { viewport: { value: 'mobile' } } };

/**
 * Use to check the keyboard: Tab onto the wrapper opens the tooltip, Escape closes it.
 *
 * @summary Closed tooltip that opens when its trigger takes focus and closes on Escape.
 */
export const OpensOnFocus: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <Tooltip>
      <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" />}>
        <Button disabled>Thêm địa chỉ</Button>
      </TooltipTrigger>
      <TooltipContent>{WORDS}</TooltipContent>
    </Tooltip>
  ),
  play: async ({ canvas, userEvent: user }) => {
    await expect(screen.queryByText(WORDS)).not.toBeInTheDocument();
    await user.tab();
    await expect(canvas.getByRole('button', { name: 'Thêm địa chỉ' }).parentElement).toHaveFocus();
    await waitFor(() => expect(screen.getByText(WORDS)).toBeVisible());
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByText(WORDS)).not.toBeInTheDocument());
  },
};

/**
 * Use to check the pointer: resting on the wrapper opens the tooltip, leaving it closes it.
 *
 * @summary Closed tooltip that opens when the pointer rests on its trigger.
 */
export const OpensOnHover: Story = {
  ...OpensOnFocus,
  play: async ({ canvas, userEvent: user }) => {
    const wrapper = canvas.getByRole('button', { name: 'Thêm địa chỉ' }).parentElement!;
    await user.hover(wrapper);
    await waitFor(() => expect(screen.getByText(WORDS)).toBeVisible());
    await user.unhover(wrapper);
    await waitFor(() => expect(screen.queryByText(WORDS)).not.toBeInTheDocument());
  },
};

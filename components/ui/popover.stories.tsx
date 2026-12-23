import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

const meta = { title: 'Kit/Popover', component: Popover } satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The panel carries no look of its own: these classes are the story's. */
function Example() {
  return (
    <div className="flex h-40 items-start justify-center pt-4">
      <Popover>
        <PopoverTrigger className="rounded-full border border-neutral-4 px-4 py-2 text-body-14 focus-visible:ring-2 focus-visible:ring-primary-4 focus-visible:outline-none">
          Phí giao hàng
        </PopoverTrigger>
        <PopoverContent aria-label="Phí giao hàng" className="rounded-lg bg-neutral-1 p-3 text-body-14 text-white">
          Miễn phí cho đơn từ 300.000₫.
        </PopoverContent>
      </Popover>
    </div>
  );
}

const open = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  render: () => <Example />,
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Phí giao hàng' });
    await userEvent.click(trigger);
    await waitFor(async () => expect(screen.getByRole('dialog')).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(trigger).toHaveFocus();
    await userEvent.click(trigger);
    await waitFor(async () => expect(screen.getByRole('dialog')).toBeVisible());
  },
});

/**
 * Use for a small panel that a press on its trigger opens and that floats beside it; the caller's classes draw it.
 *
 * @summary Popover open under its trigger on desktop, after Escape has closed it once.
 */
export const Desktop = open('desktop');
/**
 * Use when the same panel opens on a phone: a tap opens it, where a tooltip never would.
 *
 * @summary Popover open under its trigger on a phone.
 */
export const Mobile = open('mobile');

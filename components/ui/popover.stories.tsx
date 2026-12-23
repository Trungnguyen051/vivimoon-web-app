import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './popover';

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

/** A modal popover over a page, darkened from under its trigger's row; the page's own button is what must stay out of reach. */
const overPage = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  render: () => (
    <div className="-m-6 h-80 bg-primary-1 p-6">
      <Popover modal>
        <PopoverTrigger className="rounded-full border border-neutral-4 bg-white px-4 py-2 text-body-14 focus-visible:ring-2 focus-visible:ring-primary-4 focus-visible:outline-none">
          Đổi quà
        </PopoverTrigger>
        <PopoverContent aria-label="Đổi quà" align="start" backdrop={{ style: { top: 72 } }} className="flex items-center gap-4 rounded-lg bg-white p-3 text-body-14">
          Chọn một món quà.
          <PopoverClose className="underline">Đóng</PopoverClose>
        </PopoverContent>
      </Popover>
      <button type="button" className="mt-40 block text-body-14">Nút của trang</button>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Đổi quà' });
    const backdrop = () => document.querySelector<HTMLElement>('[data-slot="popover-backdrop"]');
    const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const open = async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
    };
    await open();
    await expect(getComputedStyle(backdrop()!).backgroundColor).toMatch(/0\.6\)$/);
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    await closed();

    await open();
    await userEvent.click(backdrop()!);
    await closed();

    await open();
    for (let i = 0; i < 4; i++) {
      await userEvent.tab();
      await waitFor(() => expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true));
    }
    await waitFor(() => expect(backdrop()!.getAnimations()).toHaveLength(0));
  },
});

/**
 * Use `modal` with a `backdrop` and a `PopoverClose` when the page behind must wait: it darkens, does not scroll and takes no
 * focus, and a press on the dark area closes the panel.
 *
 * @summary Modal popover over a darkened page on desktop.
 */
export const BackdropDesktop = overPage('desktop');
/**
 * Use when the same darkened panel opens on a phone.
 *
 * @summary Modal popover over a darkened page on a phone.
 */
export const BackdropMobile = overPage('mobile');

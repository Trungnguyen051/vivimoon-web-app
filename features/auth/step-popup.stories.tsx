import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test';
import { DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { StepPopup } from './step-popup';

const dict = getDictionary('vi');

/**
 * The pop-up around an auth step, used by the sign-in pop-up (`1219:25983`, phone `1424:103588`) and by the Loyalty Lookup's code
 * step (`1441:104984`, phone `2301:66366`). A plain field stands in for the step.
 *
 * @summary The auth steps' pop-up: its size, first focus and close rules, at 1440 and 375.
 */
const meta = {
  title: 'Auth/StepPopup',
  component: StepPopup,
  args: {
    open: true,
    onClose: fn(),
    closeLabel: dict.common.close,
    children: <><DialogTitle>{dict.auth.signInTitle}</DialogTitle><Input aria-label={dict.auth.name} className="mt-4" /></>,
  },
  decorators: [(Story) => <div className="h-[400px]"><Story /></div>],
} satisfies Meta<typeof StepPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Focus in the first field, a press beside it changes nothing, Esc closes on desktop only, the X always. */
const rules = (desktop: boolean): Story => ({
  play: async ({ args }) => {
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveFocus());
    await expect(screen.getByRole('dialog').offsetWidth).toBe(desktop ? 560 : 343);
    await userEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await expect(args.onClose).toHaveBeenCalledTimes(desktop ? 1 : 0);
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    await expect(args.onClose).toHaveBeenCalledTimes(desktop ? 2 : 1);
  },
});
/** @summary Use for a step at 1440: 560px wide, closed by X or Esc. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, ...rules(true) };
/** @summary Use for a step on a phone: 343px wide, closed by X only. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, ...rules(false) };

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from './alert-dialog';
import { Button } from './button';

const meta = {
  title: 'Kit/AlertDialog',
  component: AlertDialog,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen' },
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

function Question() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="p-6">
      <Button variant="outline" tone="red" onClick={() => setOpen(true)}>Huỷ đơn hàng</Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent closeLabel="Đóng">
          <AlertDialogTitle>Huỷ đơn hàng này?</AlertDialogTitle>
          <AlertDialogDescription>Đơn đã huỷ không khôi phục được.</AlertDialogDescription>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={close}>Bỏ qua</Button>
            <Button tone="red" className="flex-1" onClick={close}>Huỷ đơn hàng</Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const asked = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  render: () => <Question />,
  play: async ({ canvas, userEvent }) => {
    const opener = canvas.getByRole('button', { name: 'Huỷ đơn hàng' });
    const ask = async () => {
      await userEvent.click(opener);
      const dialog = await screen.findByRole('alertdialog');
      await waitFor(async () => expect(dialog).toContainElement(document.activeElement as HTMLElement));
      return dialog;
    };
    await ask();
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => expect(screen.queryByRole('alertdialog')).toBeNull());
    await waitFor(async () => expect(opener).toHaveFocus());

    const dialog = await ask();
    await userEvent.click(document.querySelector<HTMLElement>('[data-slot="dialog-overlay"]')!);
    // Still in the page while it fades out, so ask whether it is closing.
    await expect(dialog).toHaveAttribute('data-open');
    // The frames draw no focus ring: let go before the shot.
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/**
 * Use to check a yes or no question at desktop width: a press outside leaves it open, and Escape gives focus back to the button that asked.
 *
 * @summary The alert dialog at 1440.
 */
export const Desktop = asked('desktop');
/**
 * Use to check the same question on a phone, at the kit's 343px.
 *
 * @summary The alert dialog at 375.
 */
export const Mobile = asked('mobile');

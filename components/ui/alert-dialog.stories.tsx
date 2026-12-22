import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from './alert-dialog';
import { Button } from './button';

const meta = {
  title: 'Kit/AlertDialog',
  component: AlertDialog,
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, layout: 'fullscreen' },
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

const asked = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogContent closeLabel="Đóng">
        <AlertDialogTitle>Huỷ đơn hàng này?</AlertDialogTitle>
        <AlertDialogDescription>Đơn đã huỷ không khôi phục được.</AlertDialogDescription>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1">Bỏ qua</Button>
          <Button tone="red" className="flex-1">Huỷ đơn hàng</Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('alertdialog');
    await waitFor(async () => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    await userEvent.click(document.querySelector<HTMLElement>('[data-slot="dialog-overlay"]')!);
    await waitFor(async () => expect(dialog).toBeVisible());
    // The frames draw no focus ring: let go before the shot.
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/** Use to check a yes or no question at desktop width: a press outside leaves it open. @summary The alert dialog at 1440. */
export const Desktop = asked('desktop');
/** Use to check the same question on a phone, at the kit's 343px. @summary The alert dialog at 375. */
export const Mobile = asked('mobile');

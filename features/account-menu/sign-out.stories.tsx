import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { Button } from '@/components/ui/button';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSignOut } from './sign-out';

const dict = getDictionary('vi');

/**
 * @summary A sign-out control as every caller writes it: `ask` on the control, `dialog` rendered beside it.
 *
 * The menu row, the account sidebar, the account info page and checkout's "Không phải bạn?" are
 * all written this way, so they share the one confirm and the one ending.
 */
function SignOutControl() {
  const signOut = useSignOut('vi', dict.accountMenu.signOut, dict.common.close);
  return (
    <>
      <Button variant="outline" tone="red" size="sm" onClick={signOut.ask}>{dict.accountMenu.rows['sign-out']}</Button>
      {signOut.dialog}
    </>
  );
}

/**
 * @summary The sign-out confirm, opened through `useSignOut` as every caller opens it; compare with its frames.
 *
 * The sign-out confirm, opened the way the app opens it: desktop `1301:33217` (480px), mobile
 * `1357:27663` (343px). The frames draw it over the account info page and over the Account Menu;
 * here the page behind is an empty one, as only the confirm is under check. Nothing here
 * confirms, so no request is sent.
 */
const meta = {
  title: 'Account/SignOutConfirm',
  component: SignOutControl,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/profile' } } },
  decorators: [(Story) => <div className="h-[760px]"><Story /></div>],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.accountMenu.rows['sign-out'] }));
    // The confirm portals out of the story's canvas, so it is found on the whole page.
    const confirm = await screen.findByRole('alertdialog', { name: dict.accountMenu.signOut.title });
    await waitFor(() => expect(confirm).not.toHaveAttribute('data-starting-style'));
    // The pop-up focuses "Bỏ qua", the safe choice; as the frames draw it, nothing holds focus, so let go.
    const cancel = screen.getByRole('button', { name: dict.accountMenu.signOut.cancel });
    await waitFor(() => expect(cancel).toHaveFocus());
    cancel.blur();
    await expect(screen.getByRole('button', { name: dict.accountMenu.signOut.confirm })).toBeEnabled();
  },
} satisfies Meta<typeof SignOutControl>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary What a member sees on a wide screen after tapping any "Đăng xuất": the 480px confirm, to check against frame 1301:33217. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };

/** @summary What a member sees on a phone after tapping any "Đăng xuất": the kit's 343px pop-up, to check against frame 1357:27663. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

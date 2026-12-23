import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { AccountTitle } from '@/components/layout/account-frame';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';

const dict = getDictionary('vi');

/** The house mock members (`content/mock/users.ts`): `u-001` is on Vilenser, `u-002` on the top tier. */
const MEMBERS = {
  middle: { id: 'u-001', name: 'Nguyễn Thị Mai' },
  top: { id: 'u-002', name: 'Trần Khánh Linh' },
} as const;
type Who = keyof typeof MEMBERS;

/**
 * The frame every account page sits in, around a sample page, with the loyalty read of a member on a middle tier and on the top
 * tier. Desktop `1293:27231` (sidebar `1293:27258`); mobile `1352:25169` (title bar `1352:25188`, no sidebar). The page is
 * the route's own: the shell already pads it.
 *
 * @summary The account frame at 1440 and 375: the profile card and rows on desktop, the title bar alone on a phone.
 */
const meta = {
  title: 'Account/AccountShell',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/profile' } } },
  /** `-m-6` undoes the preview's padding, so the frame has the screen's full width, its own padding only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [
    async ({ args }) => ({ member: (await mockLoyalty.get(MEMBERS[args.who].id)).member, name: MEMBERS[args.who].name }),
  ],
  render: (_args, { loaded }) => {
    const { member, name } = loaded;
    return (
      <AccountShell
        locale="vi"
        name={name}
        member={member}
        dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
      >
        <div className="flex flex-col gap-4 lg:gap-6">
          <AccountTitle>{dict.account.accountInfo}</AccountTitle>
          <div className="rounded-2xl border border-neutral-5 p-5 text-body-16 text-neutral-1 lg:rounded-3xl lg:p-8">{dict.account.personalInfo}</div>
        </div>
      </AccountShell>
    );
  },
} satisfies Meta<{ who: Who }>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the sidebar of a member still climbing: the pill, the spend still needed, a part-filled bar and the page shown marked in the rows (1293:27231). */
export const DesktopMiddleTier: Story = {
  args: { who: 'middle' },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: dict.accountMenu.rows['account-info'] })).toHaveAttribute('aria-current', 'page');
    await expect(canvas.getByText(/Chi tiêu thêm/)).toBeVisible();
  },
};

/** @summary The desktop frame for a member on the top tier: the pill and a full bar, with no "chi tiêu thêm" line. */
export const DesktopTopTier: Story = {
  args: { who: 'top' },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.tiers['svip-vilenser'])).toBeVisible();
    await expect(canvas.queryByText(/Chi tiêu thêm/)).not.toBeInTheDocument();
  },
};

/** @summary The phone frame for a member on a middle tier: no sidebar, the page's title bar and its body under it (1352:25169). */
export const MobileMiddleTier: Story = {
  args: { who: 'middle' },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: dict.account.accountInfo })).toBeVisible();
    await expect(canvas.queryByRole('navigation')).not.toBeInTheDocument();
  },
};

/** @summary Use to check that the phone frame does not change with the tier: a top-tier member sees the same title bar and no sidebar. */
export const MobileTopTier: Story = {
  args: { who: 'top' },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation')).not.toBeInTheDocument();
  },
};

/** @summary Use to check "Đổi mật khẩu" in the sidebar: a button, not a link, opening the 560px pop-up over the page. Frame 1294:27665. */
export const DesktopChangePassword: Story = {
  args: { who: 'middle' },
  globals: { viewport: { value: 'desktop' } },
  // Contrast rule off until the owner rules on the Figma colour contrast of the blue "Quên mật khẩu?" link (docs/reports/a11y-design-violations.md D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  // The pop-up reads the account (`GET /api/account`, answered by MSW) for the signed-in member.
  beforeEach: () => useSessionStore.setState({ user: { id: MEMBERS.middle.id, name: MEMBERS.middle.name, phone: '0912345678' }, status: 'authenticated' }),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('link', { name: dict.accountMenu.rows['change-password'] })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: dict.accountMenu.rows['change-password'] }));
    const popup = await screen.findByRole('dialog', { name: dict.accountMenu.changePassword.title });
    await waitFor(() => expect(popup).not.toHaveAttribute('data-starting-style'));
    await screen.findByLabelText(dict.accountMenu.changePassword.next);
    await waitFor(() => expect(document.activeElement?.tagName).toBe('INPUT'));
    (document.activeElement as HTMLElement | null)?.blur();
  },
};

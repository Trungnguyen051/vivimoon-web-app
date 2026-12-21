import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { AccountTitle } from '@/components/layout/account-frame';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';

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
        dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier }}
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

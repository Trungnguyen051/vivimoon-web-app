import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import type { LoyaltyMember } from '@/lib/api/schemas/loyalty';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { AccountMenuPanel } from './account-menu';

/**
 * The Account Menu over a page, as its frames draw it: desktop Thường `1290:26723`, Vilenser
 * `1290:27277`, top tier `1290:27831`; mobile `1352:24486`, `1424:100218`, `1424:100758`. Thường
 * and Vilenser are drawn with the birthday banner and the top tier without; each also has the
 * other case. The menu reads its data over the network and the project has no network mock, so
 * these stories feed the panel the reads' answers as props: they are frame fixtures, not a way
 * to mount the menu (the header does, through `AccountMenu`), hence `!manifest`.
 */
const dict = getDictionary('vi');

const meta = {
  component: AccountMenuPanel,
  tags: ['!manifest'],
  args: { open: true, onOpenChange: fn(), onRetry: fn(), locale: 'vi', dict, name: 'Nguyễn Minh Anh', hasBirthday: false, reads: 'loading' },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  // The page behind is an empty one, as tall as the frames; only the menu is under check.
  decorators: [(Story) => <div className="h-[1024px]"><Story /></div>],
} satisfies Meta<typeof AccountMenuPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

const TIERS = ['thuong', 'vilenser', 'vip-vilenser', 'svip-vilenser'] as const;
const BENEFIT = 'Giảm 15% mọi đơn hàng · Miễn phí 1 đôi lens dịp sinh nhật';

/** Mock data: what the loyalty read gives for each drawn member, the names the frames write, and a one-voucher wallet. */
const MOCK = {
  thuong: { name: 'Trần Thu Hà', member: { tier: 'thuong', tiers: [...TIERS], next: { tier: 'vilenser', remaining: 1_500_000 }, topTierBenefit: BENEFIT } },
  vilenser: { name: 'Nguyễn Minh Anh', member: { tier: 'vilenser', tiers: [...TIERS], next: { tier: 'vip-vilenser', remaining: 2_850_000 }, topTierBenefit: BENEFIT } },
  top: { name: 'Nguyễn Minh Anh', member: { tier: 'svip-vilenser', tiers: [...TIERS], topTierBenefit: BENEFIT } },
} as const satisfies Record<string, { name: string; member: LoyaltyMember }>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

// The menu portals out of the story's canvas, so it is found on the whole page.
const state = (who: keyof typeof MOCK, hasBirthday: boolean): Story => ({
  args: { name: MOCK[who].name, hasBirthday, reads: { member: MOCK[who].member, vouchers: 1 } },
  play: async () => {
    const menu = await screen.findByRole('dialog');
    await expect(menu).toHaveAccessibleName(`${dict.accountMenu.greeting} ${MOCK[who].name}`);
    const banner = screen.queryByRole('heading', { name: dict.accountMenu.birthdayTitle });
    if (hasBirthday) await expect(banner).not.toBeInTheDocument();
    else await expect(banner).toBeVisible();
    await expect(screen.getByRole('link', { name: `${dict.accountMenu.rows.vouchers} 1` })).toBeVisible();
    // The sheet focuses its X on opening; a tap leaves no ring there, and the frames draw none.
    await waitFor(() => expect(screen.getByRole('button', { name: dict.common.close })).toHaveFocus());
    screen.getByRole('button', { name: dict.common.close }).blur();
    // Wait out the sheet's slide-in, so the shot is the menu at rest.
    await waitFor(() => expect(menu.getAnimations().length).toBe(0));
  },
});

/** @summary A Thường member with no birthday on file on desktop: grey card, empty track, the banner. Frame 1290:26723. */
export const ThuongDesktop: Story = { ...at('desktop'), ...state('thuong', false) };
/** @summary A Thường member whose birthday is on file on desktop: no banner, the rows move up. */
export const ThuongBirthdaySetDesktop: Story = { ...at('desktop'), ...state('thuong', true) };
/** @summary A Vilenser with no birthday on file on desktop: beige card, the track filled to their medal, the banner. Frame 1290:27277. */
export const VilenserDesktop: Story = { ...at('desktop'), ...state('vilenser', false) };
/** @summary A Vilenser whose birthday is on file on desktop: no banner. */
export const VilenserBirthdaySetDesktop: Story = { ...at('desktop'), ...state('vilenser', true) };
/** @summary A top-tier member whose birthday is on file on desktop: "Bạn đang là …" with the benefit line, full track. Frame 1290:27831. */
export const TopTierDesktop: Story = { ...at('desktop'), ...state('top', true) };
/** @summary A top-tier member with no birthday on file on desktop: the benefit card, then the banner. */
export const TopTierNoBirthdayDesktop: Story = { ...at('desktop'), ...state('top', false) };
/** @summary A Thường member with no birthday on file on mobile: the panel leaves 32px of page showing. Frame 1352:24486. */
export const ThuongMobile: Story = { ...at('mobile'), ...state('thuong', false) };
/** @summary A Thường member whose birthday is on file on mobile: no banner. */
export const ThuongBirthdaySetMobile: Story = { ...at('mobile'), ...state('thuong', true) };
/** @summary A Vilenser with no birthday on file on mobile: the smaller type and boxes of the mobile frame. Frame 1424:100218. */
export const VilenserMobile: Story = { ...at('mobile'), ...state('vilenser', false) };
/** @summary A Vilenser whose birthday is on file on mobile: no banner. */
export const VilenserBirthdaySetMobile: Story = { ...at('mobile'), ...state('vilenser', true) };
/** @summary A top-tier member whose birthday is on file on mobile: the benefit line wraps under the tier. Frame 1424:100758. */
export const TopTierMobile: Story = { ...at('mobile'), ...state('top', true) };
/** @summary A top-tier member with no birthday on file on mobile: the benefit card, then the banner. */
export const TopTierNoBirthdayMobile: Story = { ...at('mobile'), ...state('top', false) };

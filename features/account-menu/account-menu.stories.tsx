import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import type { LoyaltyMember } from '@/lib/api/schemas/loyalty';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { AccountMenuPanel } from './account-menu';

const dict = getDictionary('vi');

/**
 * The Account Menu over a page, as its frames draw it: desktop Thường `1290:26723`, Vilenser
 * `1290:27277`, top tier `1290:27831`; mobile `1352:24486`, `1424:100218`, `1424:100758`. Thường
 * and Vilenser are drawn with the birthday banner and the top tier without; each also has the
 * other case. The menu reads its data over the network and the project has no network mock, so
 * these stories feed the panel the reads' answers as props: they are frame fixtures, not a way
 * to mount the menu (the header does, through `AccountMenu`), hence `!manifest`.
 */
const meta = {
  title: 'Account/AccountMenu',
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
    await expect(screen.getByRole('link', { name: dict.accountMenu.rows.favorites })).toBeVisible();
    // The sheet focuses its X on opening; a tap leaves no ring there, and the frames draw none.
    await waitFor(() => expect(screen.getByRole('button', { name: dict.common.close })).toHaveFocus());
    screen.getByRole('button', { name: dict.common.close }).blur();
    // Wait out the sheet's slide-in, so the shot is the menu at rest.
    await waitFor(() => expect(menu.getAnimations().length).toBe(0));
  },
});

/** @summary The Thường frame on desktop: a new member's grey card and empty track, with the birthday banner asking for a birthday. Frame 1290:26723. */
export const ThuongDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('desktop'), ...state('thuong', false) };
/** @summary How the Thường desktop menu looks once a birthday is saved: the banner goes and the rows move up under the card. */
export const ThuongBirthdaySetDesktop: Story = { ...at('desktop'), ...state('thuong', true) };
/** @summary The Vilenser frame on desktop: a mid-tier card in beige with the track filled to the member's medal, banner shown. Frame 1290:27277. */
export const VilenserDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('desktop'), ...state('vilenser', false) };
/** @summary Check the mid-tier desktop menu without the banner, the state most returning members see. */
export const VilenserBirthdaySetDesktop: Story = { ...at('desktop'), ...state('vilenser', true) };
/** @summary The top-tier frame on desktop: no next tier, so the card names the tier and its benefit line over a full track. Frame 1290:27831. */
export const TopTierDesktop: Story = { ...at('desktop'), ...state('top', true) };
/** @summary The tallest desktop menu: the two-line benefit card and the banner together, to check nothing is cut off. */
export const TopTierNoBirthdayDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('desktop'), ...state('top', false) };
/** @summary The Thường frame on mobile: the panel leaves 32px of the page showing on the left, at the mobile type scale. Frame 1352:24486. */
export const ThuongMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('mobile'), ...state('thuong', false) };
/** @summary How the Thường mobile menu looks once a birthday is saved, with the rows moved up under the card. */
export const ThuongBirthdaySetMobile: Story = { ...at('mobile'), ...state('thuong', true) };
/** @summary The Vilenser frame on mobile: 12px card padding, 32px icon boxes and 14px row labels. Frame 1424:100218. */
export const VilenserMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('mobile'), ...state('vilenser', false) };
/** @summary Check the mid-tier mobile menu without the banner, the state most returning members see. */
export const VilenserBirthdaySetMobile: Story = { ...at('mobile'), ...state('vilenser', true) };
/** @summary The top-tier frame on mobile, where the benefit line wraps to two lines under the tier. Frame 1424:100758. */
export const TopTierMobile: Story = { ...at('mobile'), ...state('top', true) };
/** @summary The tallest mobile menu: benefit card and banner together, to check the panel scrolls rather than cuts. */
export const TopTierNoBirthdayMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('mobile'), ...state('top', false) };

/** The reads not back yet, or failed: what takes the tier card's place. No frame draws either. */
const notRead = (reads: 'loading' | 'failed'): Story => ({
  args: { reads },
  play: async ({ args }) => {
    const menu = await screen.findByRole('dialog');
    await expect(screen.getByRole('link', { name: dict.accountMenu.rows.vouchers })).toBeVisible();
    // As in the drawn states: let go of the X's opening focus, so no ring is in the shot.
    await waitFor(() => expect(screen.getByRole('button', { name: dict.common.close })).toHaveFocus());
    screen.getByRole('button', { name: dict.common.close }).blur();
    if (reads === 'failed') {
      await expect(screen.getByRole('alert')).toHaveTextContent(dict.accountMenu.failed);
      // A plain click, which moves no focus, so the shot is the same on every run.
      screen.getByRole('button', { name: dict.accountMenu.retry }).click();
      await expect(args.onRetry).toHaveBeenCalled();
    }
    await waitFor(() => expect(menu.getAnimations().length).toBe(0));
  },
});

/** @summary The first moment after opening on desktop, before the reads return: a plain card-sized box holds the card's place. */
export const LoadingDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('desktop'), ...notRead('loading') };
/** @summary A failed loyalty or voucher read on desktop: the failure line and "Thử lại" replace the card, the rows still work. */
export const ReadFailedDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('desktop'), ...notRead('failed') };
/** @summary The first moment after opening on mobile, before the reads return. */
export const LoadingMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('mobile'), ...notRead('loading') };
/** @summary A failed read on mobile: the failure line and "Thử lại" in the card's place, the rows still work. */
export const ReadFailedMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...at('mobile'), ...notRead('failed') };

/** "Đổi mật khẩu" tapped in the menu: the pop-up opens over the menu, which stays open behind it (the sign-out confirm does the same, frame 1357:27663). */
const changePassword = (): Story => ({
  ...state('vilenser', true),
  // Contrast rule off until the owner rules on the Figma colour contrast of the blue "Quên mật khẩu?" link (docs/reports/a11y-design-violations.md D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  // The pop-up reads the account (`GET /api/account`, answered by MSW) for the signed-in member.
  beforeEach: () => useSessionStore.setState({ user: { id: 'u-001', name: 'Nguyễn Minh Anh', phone: '0912345678' }, status: 'authenticated' }),
  play: async ({ userEvent }) => {
    const menu = await screen.findByRole('dialog');
    await waitFor(() => expect(menu.getAnimations().length).toBe(0));
    await userEvent.click(screen.getByRole('button', { name: dict.accountMenu.rows['change-password'] }));
    const popup = await screen.findByRole('dialog', { name: dict.accountMenu.changePassword.title });
    await waitFor(() => expect(popup).not.toHaveAttribute('data-starting-style'));
    // The open transition still runs after the attribute goes; a slow runner shot the text mid-move.
    await waitFor(() => expect(popup.getAnimations({ subtree: true }).length).toBe(0), { timeout: 5000 });
    await screen.findByLabelText(dict.accountMenu.changePassword.next);
    await waitFor(() => expect(document.activeElement?.tagName).toBe('INPUT'));
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/** @summary Use to check "Đổi mật khẩu" in the menu on desktop: a button, not a link, opening the 560px pop-up over the menu. Frame 1294:27665. */
export const ChangePasswordDesktop: Story = { ...at('desktop'), ...changePassword() };
/** @summary "Đổi mật khẩu" in the menu on a phone: the 343px pop-up centred over the panel. Frame 1352:25462. */
export const ChangePasswordMobile: Story = { ...at('mobile'), ...changePassword() };

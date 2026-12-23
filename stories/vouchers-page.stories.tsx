import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { VouchersView } from '@/app/[locale]/account/vouchers/vouchers-view';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { useCartStore } from '@/features/cart/cart-store';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { walletTerms } from '@/content/mock/vouchers';
import { mockVouchers, resetMockVouchersState } from '@/lib/api/resources/vouchers/mock';
import type { Voucher, Wallet } from '@/lib/api/schemas/cart';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { WALLET_TABS, walletTabRecord, type WalletTab } from '@/lib/vouchers/wallet';

const dict = getDictionary('vi');
const t = dict.vouchers;

/** The house mock member `u-001` (`content/mock/users.ts`): a wallet with vouchers in every tab. */
const WHO = 'u-001';
const NAME = 'Nguyễn Thị Mai';
type Args = { tab: WalletTab; empty?: boolean };

/**
 * The mock stamps its dates from today so the app never goes stale; a picture must not change with the day, so the stories
 * pin them: the voucher close to expiry to 23 Dec 2026 (its `daysLeft` is the mock's own), the expired one to 30 Nov and the
 * used one to 15 Nov. Every other field is what the mock sends.
 */
function pinned(wallet: Wallet): Wallet {
  return {
    ...wallet,
    vouchers: wallet.vouchers.map((v) => ({
      ...v,
      expiresAt: v.daysLeft ? '2026-12-23T00:00:00.000Z' : v.status === 'expired' ? '2026-11-30T00:00:00.000Z' : v.expiresAt,
      ...(v.usedOn ? { usedOn: { ...v.usedOn, usedAt: '2026-11-15T05:00:00.000Z' } } : {}),
    })),
  };
}

/**
 * The voucher wallet page at 1440 and 375, around the account frame, from the house mocks in a loader. Desktop: empty `1296:29425`,
 * list `1296:29622`, "Đã dùng" `1296:30325`, terms `1296:30483`; mobile: empty `1355:26393`, list `1355:26494`, "Đã dùng" `1355:27022`,
 * terms `1355:27125`. The vouchers are the seeded member's, read through `mockVouchers.wallet` for the tab asked for, so the counts, the
 * red "Còn 2 ngày" and the used voucher's order are what the mock says. The code box saves through `POST /api/vouchers`, answered by Mock
 * Service Worker from the vouchers mock (`.storybook/handlers.ts`): typing `1296:29847` / `1355:26667` (unknown code, error under the box),
 * the duplicate code (no frame; the same line with the other words), and a saved code with its toast `1296:30085` / `1355:26833`. The page
 * re-reads on the server after a save, which a story cannot do: the saved voucher leading the list is the route test's and the page test's.
 *
 * @summary The voucher wallet at 1440 and 375: empty, "Có thể dùng" with a voucher close to expiry, "Đã dùng", "Hết hạn" and the terms pop-up.
 */
const meta = {
  title: 'Account/VouchersPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D8; the mobile refusal stories also draw #D42E2E on the cream code box, 4.36:1, a candidate D10 the build session is asked to add); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/vouchers' } } },
  /** `-m-6` undoes the preview's padding, so the frame has the screen's full width, its own padding only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  // "Dùng" is off until the stored cart has loaded; the app's CartHydrator does that on every page.
  beforeEach: () => {
    useCartStore.setState({ hydrated: true });
    // The signed-in member: the save's `POST` (the handler's session) reads the store.
    useSessionStore.setState({ user: { id: WHO, name: NAME, phone: '0912345678' }, status: 'authenticated' });
  },
  loaders: [
    async ({ args }) => {
      // The mock keeps a saved code for the session: start every story from the seeded wallet.
      resetMockVouchersState();
      // An empty wallet is no voucher in any tab: the wallet read of an account that holds none.
      const wallet: Wallet = args.empty
        ? { vouchers: [], counts: walletTabRecord(() => 0) }
        : pinned(await mockVouchers.wallet(WHO, args.tab));
      return { wallet, member: (await mockLoyalty.get(WHO)).member };
    },
  ],
  render: (args, { loaded }) => (
    <>
    <AccountShell
      locale="vi"
      name={NAME}
      member={loaded.member}
      dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
    >
      <VouchersView wallet={loaded.wallet} tab={args.tab} locale="vi" dict={dict} />
    </AccountShell>
    <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

const tabName = (tab: WalletTab, count: number) => fill(t.tabLabel, { label: t.tabs[tab], count });

const empty: Story = {
  args: { tab: 'available', empty: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: t.empty.title })).toBeVisible();
    await expect(canvas.queryByRole('navigation', { name: t.tabsLabel })).not.toBeInTheDocument();
    await expect(canvas.getByRole('textbox', { name: t.code.label })).toBeVisible();
    await expect(canvas.getByRole('link', { name: t.empty.shop })).toHaveAttribute('href', '/vi/collection/all-lenses');
  },
};

const available: Story = {
  args: { tab: 'available' },
  play: async ({ canvas, loaded }) => {
    await expect(canvas.getByRole('link', { name: tabName('available', loaded.wallet.counts.available), current: 'page' })).toBeVisible();
    for (const id of WALLET_TABS) await expect(canvas.getByRole('link', { name: tabName(id, loaded.wallet.counts[id]) })).toBeVisible();
    await expect(canvas.getAllByRole('button', { name: dict.voucherTicket.use })).toHaveLength(loaded.wallet.vouchers.length);
    await expect(canvas.getByText(/^Còn 2 ngày · HSD /)).toHaveClass('text-red-2');
  },
};

const used: Story = {
  args: { tab: 'used' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: /^Đã dùng cho đơn #/ })).toHaveAttribute('href', '/vi/account/orders/order-seed-4');
    await expect(canvas.getByText(dict.voucherTicket.usedPill)).toBeVisible();
    await expect(canvas.queryByRole('button', { name: dict.voucherTicket.use })).not.toBeInTheDocument();
  },
};

const expired: Story = {
  args: { tab: 'expired' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.voucherTicket.expiredPill)).toBeVisible();
    await expect(within(canvas.getByRole('navigation', { name: t.tabsLabel })).getByRole('link', { current: 'page' })).toHaveTextContent(t.tabs.expired);
  },
};

const terms: Story = {
  args: { tab: 'available' },
  play: async ({ canvas, loaded }) => {
    // SUMMER10 is a voucher with `terms`: the pop-up lists them (the first voucher has none and shows its description).
    const summer = loaded.wallet.vouchers.findIndex((v: Voucher) => v.code === 'SUMMER10');
    await expect(summer).toBeGreaterThanOrEqual(0);
    await userEvent.click(canvas.getAllByRole('button', { name: dict.voucherTicket.conditions })[summer]);
    await waitFor(() => expect(screen.getByRole('dialog', { name: dict.voucherTicket.termsTitle })).toBeVisible());
    const dialog = within(screen.getByRole('dialog'));
    await expect(dialog.getAllByRole('listitem')).toHaveLength(walletTerms.SUMMER10.length);
    await expect(dialog.getByRole('button', { name: dict.voucherTicket.useNow })).toBeVisible();
    // The pop-up draws the ticket again with its own "Dùng" (and an inert "Điều kiện").
    await expect(dialog.getByRole('button', { name: dict.voucherTicket.use })).toBeVisible();
  },
};

/** @summary Use to check a wallet with no voucher at 1440: the code box, no tabs, "Ví Voucher đang trống" and "Mua sắm ngay" (1296:29425). */
export const EmptyDesktop: Story = { ...desktop, ...empty };
/** @summary Use to check the empty wallet on a phone: the cream code box and the empty state with its longer line (1355:26393). */
export const EmptyMobile: Story = { ...mobile, ...empty };
/** @summary Use to check "Có thể dùng" at 1440: three tabs with counts, tickets two a row and one close to expiry in red (1296:29622). */
export const AvailableDesktop: Story = { ...desktop, ...available };
/** @summary Use to check "Có thể dùng" on a phone: one ticket a row, the code box and the tabs scrolling sideways (1355:26494). */
export const AvailableMobile: Story = { ...mobile, ...available };
/** @summary Use to check "Đã dùng" at 1440: a faded ticket naming its order, a grey pill and no "Dùng" (1296:30325). */
export const UsedDesktop: Story = { ...desktop, ...used };
/** @summary Use to check "Đã dùng" on a phone (1355:27022). */
export const UsedMobile: Story = { ...mobile, ...used };
/** @summary Use to check "Hết hạn" at 1440: faded tickets with their HSD and a grey "Hết hạn" pill. Not drawn in a frame (spec default 13). */
export const ExpiredDesktop: Story = { ...desktop, ...expired };
/** @summary Use to check "Hết hạn" on a phone. Not drawn in a frame. */
export const ExpiredMobile: Story = { ...mobile, ...expired };
/** @summary Use to check "Điều kiện" at 1440: the "Điều kiện voucher" pop-up over the list with the ticket, the terms and "Sử dụng ngay" (1296:30483). */
export const TermsDesktop: Story = { ...desktop, ...terms };
/** @summary Use to check the terms pop-up on a phone, 343px wide (1355:27125). */
export const TermsMobile: Story = { ...mobile, ...terms };

type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];
const box = (canvas: Canvas) => canvas.getByRole('textbox', { name: t.code.label });

/** Types a code into the box and presses the button (its words differ per width). */
const saveCode = (code: string): NonNullable<Story['play']> => async ({ canvas, userEvent: user, globals }) => {
  const mobile = globals.viewport?.value === 'mobile';
  await user.type(box(canvas), code);
  await user.click(canvas.getByRole('button', { name: mobile ? t.code.mobile.button : t.code.desktop.button }));
};

const typing: Story = {
  args: { tab: 'available' },
  play: async (context) => {
    const { canvas, userEvent: user, globals } = context;
    const button = canvas.getByRole('button', { name: globals.viewport?.value === 'mobile' ? t.code.mobile.button : t.code.desktop.button });
    await expect(button).toBeDisabled();
    await user.type(box(canvas), 'vivi15');
    await expect(button).toBeEnabled();
    await expect(box(canvas)).toHaveValue('vivi15');
  },
};

const refusedWith = (code: string, line: string): Story => ({
  args: { tab: 'available' },
  play: async (context) => {
    await saveCode(code)(context);
    const { canvas } = context;
    // The toast host keeps its own alert region, so find the line by its words.
    await expect(await canvas.findByText(line)).toHaveAttribute('role', 'alert');
    await expect(box(canvas)).toBeInvalid();
    // The refused code stays in the box for the member to correct; typing takes the line away.
    await expect(box(canvas)).toHaveValue(code);
    // The frames draw no focus ring: let go of the button before the shot.
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

const saved: Story = {
  args: { tab: 'available' },
  play: async (context) => {
    await saveCode('vivi15')(context);
    const { canvas } = context;
    // The toast fades in: wait until it is shown, then hover it, which pauses its timer, so it holds for the shot.
    await waitFor(() => expect(canvas.getByText(fill(t.saved, { code: 'VIVI15' }))).toBeVisible());
    await userEvent.hover(canvas.getByText(fill(t.saved, { code: 'VIVI15' })));
    await expect(box(canvas)).toHaveValue('');
    // The cursor stays in the box for the next code; the frames draw no focus ring, so let go of it before the shot.
    await expect(box(canvas)).toHaveFocus();
    box(canvas).blur();
    await expect(canvas.queryByText(t.code.errors.conflict)).not.toBeInTheDocument();
  },
};

const unknownCode = refusedWith('WWWWW', t.code.errors.not_found);
// SUMMER10 is the seeded member's own voucher.
const duplicate = refusedWith('SUMMER10', t.code.errors.conflict);

/** @summary Use to check typing in the wallet's box at 1440: "Lưu voucher" is off while the box is empty and on once a code is typed. */
export const TypingDesktop: Story = { ...desktop, ...typing };
/** @summary Use to check typing in the wallet's box on a phone: "Lưu" off, then on. */
export const TypingMobile: Story = { ...mobile, ...typing };
/** @summary Use to check an unknown code at 1440: "Mã không tồn tại hoặc đã hết hạn" under the box, the field's border red (1296:29847). */
export const UnknownCodeDesktop: Story = { ...desktop, ...unknownCode };
/** @summary Use to check an unknown code on a phone: the 12px line under the field, "Lưu" level with the field's bottom (1355:26667). */
export const UnknownCodeMobile: Story = { ...mobile, ...unknownCode };
/** @summary Use to check a code already in the wallet at 1440: "Mã này đã có trong ví" under the box. No frame draws this line. */
export const DuplicateCodeDesktop: Story = { ...desktop, ...duplicate };
/** @summary Use to check a code already in the wallet on a phone. No frame draws this line. */
export const DuplicateCodeMobile: Story = { ...mobile, ...duplicate };
/** @summary Use to check a saved code at 1440: the box empty again and the green toast "Đã lưu mã VIVI15 vào Ví Voucher" (1296:30085). The saved voucher leading the list needs the server re-read, which a story cannot do. */
export const SavedDesktop: Story = { ...desktop, ...saved };
/** @summary Use to check a saved code on a phone: the cream box empty again and the toast (1355:26833). */
export const SavedMobile: Story = { ...mobile, ...saved };

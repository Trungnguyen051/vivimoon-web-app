import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { AddressesOutline, FavoritesOutline, OrderOutline, OrdersOutline, ProfileOutline, VouchersOutline } from './account-outlines';
import { OrderHeading } from './order-detail-view';
import { OrderStatusPill } from './order-status-pill';

const dict = getDictionary('vi');
/** Each account page's address under `/account/`, with its outline as the layouts hand it down. */
const OUTLINES = {
  profile: <ProfileOutline title={dict.account.accountInfo} />,
  addresses: <AddressesOutline title={dict.addresses.title} />,
  favorites: <FavoritesOutline title={dict.favorites.title} />,
  vouchers: <VouchersOutline title={dict.vouchers.title} />,
  orders: <OrdersOutline title={dict.orders.title} />,
  'orders/order-seed-1': (
    <OrderOutline
      heading={<OrderHeading as="p" order={{ code: 'VVM-SEED0001', placedAt: '2026-08-20T03:00:00.000Z' }} dict={dict} />}
      pill={<OrderStatusPill status="pending" label={dict.orders.display.pending} />}
      hasSteps
      lineCount={1}
      giftCount={0}
    />
  ),
};
type Args = { page: keyof typeof OUTLINES };

/**
 * What stands inside the account frame between a tap and the page's answer. The frame is the real one and stays still; the title is
 * written, the rest is the kit's grey, each part the size of what replaces it. The outlines take no data.
 *
 * @summary The loading screens of the account pages, each at 1440 and 375, inside the account frame.
 */
const meta = {
  title: 'Account/Outlines',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account' } } },
  /** `-m-6` undoes the preview's padding, so the frame has the screen's full width, its own padding only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  render: ({ page }) => (
    <AccountShell
      locale="vi"
      name="Nguyễn Thị Mai"
      dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
    >
      {OUTLINES[page]}
    </AccountShell>
  ),
  play: async ({ canvasElement, canvas }) => {
    const greys = [...canvasElement.querySelectorAll('[data-slot="skeleton"]')].filter((grey) => grey.checkVisibility());
    await expect(greys.length).toBeGreaterThan(5);
    // The page brings its own heading: one here would be read twice.
    await expect(canvas.queryByRole('heading')).not.toBeInTheDocument();
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** @summary Account info, 1440: a card of five fields in three columns, and its button. */
export const ProfileDesktop: Story = { args: { page: 'profile' }, ...desktop };
/** @summary Account info, 375: the title bar, and the fields one under the other. */
export const ProfileMobile: Story = { args: { page: 'profile' }, ...mobile };
/** @summary The Address Book, 1440: the add button beside the title, and two Addresses. */
export const AddressesDesktop: Story = { args: { page: 'addresses' }, ...desktop };
/** @summary The Address Book, 375: no add button, since a phone's bar comes with the page. */
export const AddressesMobile: Story = { args: { page: 'addresses' }, ...mobile };
/** @summary Favorites, 1440: lens cards, three a row. */
export const FavoritesDesktop: Story = { args: { page: 'favorites' }, ...desktop };
/** @summary Favorites, 375: lens cards, two a row. */
export const FavoritesMobile: Story = { args: { page: 'favorites' }, ...mobile };
/** @summary The Voucher Wallet, 1440: code box, tabs and tickets, two a row. */
export const VouchersDesktop: Story = { args: { page: 'vouchers' }, ...desktop };
/** @summary The Voucher Wallet, 375: code box, tabs and tickets, one a row. */
export const VouchersMobile: Story = { args: { page: 'vouchers' }, ...mobile };
/** @summary The order history, 1440: tabs and orders, total and buttons on one line. */
export const OrdersDesktop: Story = { args: { page: 'orders' }, ...desktop };
/** @summary The order history, 375: tabs and orders, the buttons under the total. */
export const OrdersMobile: Story = { args: { page: 'orders' }, ...mobile };
/** @summary One order, 1440: its code and date are written, the steps run across. */
export const OrderDesktop: Story = { args: { page: 'orders/order-seed-1' }, ...desktop };
/** @summary One order, 375: its code and date are written, the steps run down. */
export const OrderMobile: Story = {
  args: { page: 'orders/order-seed-1' }, ...mobile,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3), as on the order's page; remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
};

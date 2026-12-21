import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { OrdersView } from '@/app/[locale]/account/orders/orders-view';
import { withProducts } from '@/components/commerce/history-lines';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { ORDER_TABS, type OrderTab } from '@/lib/orders/display-status';

const dict = getDictionary('vi');
const t = dict.orders;

/** The house mock members (`content/mock/users.ts`): `u-001` has an order of every display status, `u-002` none delivered, `u-003` none at all. */
const NAMES = { 'u-001': 'Nguyễn Thị Mai', 'u-002': 'Trần Khánh Linh', 'u-003': 'Phạm Minh Anh' } as const;
type Args = { who: keyof typeof NAMES; tab: OrderTab; secondPage?: boolean; moreLines?: boolean };

/**
 * The order history page at 1440 and 375, around the account frame, from the house mocks in a loader. Desktop: empty `1295:28099`, list
 * `1295:28284`; mobile: empty `1355:25254`, list `1355:25320`. The orders are the seeded ones of member `u-001` (one of each display status),
 * read through `mockOrders.list` with the tab asked for, so the counts and the buttons are what the mock says.
 *
 * @summary The order history at 1440 and 375: empty, the list on "Tất cả", a filtered tab, a tab with no orders, a second page and an order of many lines.
 */
const meta = {
  title: 'Account/OrdersPage',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D5), and D9 (the delivered pill's green text on its tint); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/orders' } } },
  /** `-m-6` undoes the preview's padding, so the frame has the screen's full width, its own padding only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [
    async ({ args }) => {
      const { orders, ...list } = await mockOrders.list(args.who, { tab: args.tab });
      const cards = await Promise.all(orders.map(async (order) => {
        // The "more than two lines" order: the seeded shipped order, with a third line of the same lens.
        const wide = args.moreLines && order.id === 'order-seed-3';
        const full = wide ? { ...order, lines: [...order.lines, { ...order.lines[0], lineKey: 'l3', quantity: 2, lineTotal: order.lines[0].unitPrice * 2 }] } : order;
        return { order: full, lines: await withProducts(full.lines) };
      }));
      // A second page: the same read, drawn as page 2 of 2.
      const paged = args.secondPage ? { ...list, page: 2, pageCount: 2 } : list;
      return { list: paged, cards, member: (await mockLoyalty.get(args.who)).member };
    },
  ],
  render: (args, { loaded }) => (
    <AccountShell
      locale="vi"
      name={NAMES[args.who]}
      member={loaded.member}
      dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier }}
    >
      <OrdersView list={loaded.list} cards={loaded.cards} tab={args.tab} locale="vi" dict={dict} />
    </AccountShell>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

const tabLabel = (tab: OrderTab, count: number) => fill(t.tabLabel, { label: tab === 'all' ? t.allTab : t.display[tab], count });

/** @summary Use to check a member with no orders at 1440: no tabs, the "Bạn chưa có đơn hàng nào" state and "Mua sắm ngay" (1295:28099). */
export const EmptyDesktop: Story = {
  args: { who: 'u-003', tab: 'all' }, ...desktop,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: t.empty.title })).toBeVisible();
    await expect(canvas.queryByRole('tablist')).not.toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: t.empty.shop })).toBeVisible();
  },
};

/** @summary Use to check the empty history on a phone: the title bar, the smaller empty state and its button (1355:25254). */
export const EmptyMobile: Story = {
  args: { who: 'u-003', tab: 'all' }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: t.empty.title })).toBeVisible();
    await expect(canvas.getByRole('link', { name: t.empty.shop })).toBeVisible();
  },
};

/** @summary Use to check "Tất cả" at 1440 with an order of every display status: six tabs with counts, five cards, "Mua lại" only where the order allows it (1295:28284). */
export const AllDesktop: Story = {
  args: { who: 'u-001', tab: 'all' }, ...desktop,
  play: async ({ canvas, loaded }) => {
    await expect(canvas.getByRole('tab', { name: tabLabel('all', loaded.list.counts.all), selected: true })).toBeVisible();
    for (const status of ORDER_TABS.filter((tab) => tab !== 'all')) {
      await expect(canvas.getAllByText(t.display[status]).length).toBeGreaterThan(0);
    }
    await expect(canvas.getAllByRole('button', { name: t.buyAgain }).length).toBeGreaterThan(0);
  },
};

/** @summary Use to check "Tất cả" on a phone: tabs that scroll sideways, the title bar and cards with the short "Chi tiết" (1355:25320). */
export const AllMobile: Story = {
  args: { who: 'u-001', tab: 'all' }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('link', { name: t.card.details }).length).toBeGreaterThan(0);
    await expect(canvas.getByRole('tablist')).toBeVisible();
  },
};

/**
 * @summary Use to check the sticky tabs on a phone (note 1355:26380): a page of nine cards with the tab row sticking at the top, under where the site header sits.
 *
 * The story has no site header, so the row's top offset is its 49px. Scrolling the page is measured in the evidence (the test frame does not scroll).
 */
export const StickyTabsMobile: Story = {
  args: { who: 'u-001', tab: 'all' }, ...mobile,
  play: async ({ canvas }) => {
    const row = getComputedStyle(canvas.getByRole('tablist').closest('[data-slot="tabs"]')!);
    await expect(row.position).toBe('sticky');
    await expect(row.top).toBe('49px');
  },
};

/** @summary Use to check a filtered tab at 1440: "Đã giao" marked, only its orders listed and the other tabs still counted. */
export const DeliveredTabDesktop: Story = {
  args: { who: 'u-001', tab: 'delivered' }, ...desktop,
  play: async ({ canvas, loaded }) => {
    await expect(canvas.getByRole('tab', { name: tabLabel('delivered', loaded.list.counts.delivered), selected: true })).toBeVisible();
    await expect(canvas.getAllByRole('article')).toHaveLength(loaded.cards.length);
    await expect(canvas.queryByText(t.display.pending)).not.toBeInTheDocument();
  },
};

/** @summary Use to check a filtered tab on a phone: "Đã giao" marked and only its cards. */
export const DeliveredTabMobile: Story = {
  args: { who: 'u-001', tab: 'delivered' }, ...mobile,
  play: async ({ canvas, loaded }) => {
    await expect(canvas.getAllByRole('article')).toHaveLength(loaded.cards.length);
  },
};

/** @summary Use to check a tab with no orders at 1440: the tabs stay, the same empty state shows below them. */
export const TabWithNoOrdersDesktop: Story = {
  // `u-002` has orders, none of them delivered.
  args: { who: 'u-002', tab: 'delivered' }, ...desktop,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: t.empty.title })).toBeVisible();
    await expect(canvas.getAllByRole('tab')).toHaveLength(ORDER_TABS.length);
  },
};

/** @summary Use to check a tab with no orders on a phone: the sideways tabs and the empty state under them. */
export const TabWithNoOrdersMobile: Story = {
  args: { who: 'u-002', tab: 'delivered' }, ...mobile,
  play: TabWithNoOrdersDesktop.play,
};

/** @summary Use to check the second page at 1440: the kit Pagination under the cards with page 2 marked and its arrows linking back. */
export const SecondPageDesktop: Story = {
  args: { who: 'u-001', tab: 'all', secondPage: true }, ...desktop,
  play: async ({ canvas }) => {
    const pager = canvas.getByRole('navigation', { name: dict.collection.pagination.label });
    await expect(pager).toBeVisible();
    await expect(canvas.getByRole('link', { name: '2', current: 'page' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: dict.collection.pagination.previous })).toHaveAttribute('href', '/vi/account/orders');
  },
};

/** @summary Use to check the second page on a phone, with the pagination at its smaller size. */
export const SecondPageMobile: Story = {
  args: { who: 'u-001', tab: 'all', secondPage: true }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation', { name: dict.collection.pagination.label })).toBeVisible();
  },
};

/** @summary Use to check an order of three lines at 1440: two shown, "Xem thêm 1 sản phẩm" opens the third in place. */
export const MoreLinesDesktop: Story = {
  args: { who: 'u-001', tab: 'shipping', moreLines: true }, ...desktop,
  play: async ({ canvas }) => {
    const more = canvas.getByRole('button', { name: /Xem thêm 1 sản phẩm/ });
    await expect(more).toBeVisible();
    await userEvent.click(more);
    await expect(canvas.queryByRole('button', { name: /Xem thêm/ })).not.toBeInTheDocument();
  },
};

/** @summary Use to check the same three-line order on a phone: "Xem thêm" under the second line. */
export const MoreLinesMobile: Story = {
  args: { who: 'u-001', tab: 'shipping', moreLines: true }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /Xem thêm 1 sản phẩm/ })).toBeVisible();
  },
};

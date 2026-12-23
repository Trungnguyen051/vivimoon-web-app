import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { SiteShell } from '@/components/layout/site-shell';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { OrdersView } from '@/app/[locale]/account/orders/orders-view';
import { withProducts } from '@/components/commerce/history-lines';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { mockOrders, resetMockOrdersState } from '@/lib/api/resources/orders/mock';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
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
 * read through `mockOrders.list` with the tab asked for, so the counts and the buttons are what the mock says. "Huỷ đơn hàng" and "Đã nhận được hàng"
 * answer from the mock through Mock Service Worker (`.storybook/handlers.ts`); the card shows the order the route answered where it is.
 *
 * @summary The order history at 1440 and 375: empty, the list on "Tất cả", a filtered tab, a tab with no orders, a second page, an order of many lines, a cancel and a received.
 */
const meta = {
  title: 'Account/OrdersPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D5), and D9 (the delivered pill's green text on its tint); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/orders' } } },
  /** `-m-6` undoes the preview's padding, so the frame has the screen's full width, its own padding only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  // The signed-in member: the cancel and received `POST`s (the handlers' session) read the store.
  beforeEach: ({ args }) => {
    useSessionStore.setState({ user: { id: args.who, name: NAMES[args.who], phone: '0912345678' }, status: 'authenticated' });
  },
  loaders: [
    async ({ args }) => {
      // The mock keeps a cancel or a received for the session: start every story from the seeded orders.
      resetMockOrdersState();
      const { orders, ...list } = await mockOrders.list(args.who, { tab: args.tab });
      const cards = await Promise.all(orders.map(async (order) => {
        // The "more than two lines" order: the seeded shipped order, with a third line of the same lens.
        const wide = args.moreLines && order.id === 'order-seed-3';
        const full = wide ? { ...order, lines: [...order.lines, { ...order.lines[0], lineKey: 'l3', quantity: 2, lineTotal: order.lines[0].unitPrice * 2 }] } : order;
        return { order: full, lines: await withProducts(full.lines) };
      }));
      // A second page: the same read, drawn as page 2 of 2.
      const paged = args.secondPage ? { ...list, page: 2, pageCount: 2 } : list;
      return { list: paged, cards, member: (await mockLoyalty.get(args.who)).member, menu: await mockCatalog.getProductMenu(), opening: await mockSearch.getOpeningContent('vi') };
    },
  ],
  render: (args, { loaded }) => (
    <>
    <AccountShell
      locale="vi"
      name={NAMES[args.who]}
      member={loaded.member}
      dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
    >
      <OrdersView list={loaded.list} cards={loaded.cards} tab={args.tab} locale="vi" dict={dict} />
    </AccountShell>
    <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>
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
    await expect(canvas.queryByRole('navigation', { name: t.tabsLabel })).not.toBeInTheDocument();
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
    await expect(canvas.getByRole('link', { name: tabLabel('all', loaded.list.counts.all), current: 'page' })).toBeVisible();
    for (const status of ORDER_TABS.filter((tab) => tab !== 'all')) {
      await expect(canvas.getAllByText(t.display[status]).length).toBeGreaterThan(0);
    }
    await expect(canvas.getAllByRole('button', { name: t.buyAgain }).length).toBeGreaterThan(0);
    // The phone's sticky row is a phone's only.
    await expect(getComputedStyle(canvas.getByRole('navigation', { name: t.tabsLabel }).closest('[data-scroll-away]')!).position).toBe('static');
  },
};

/** @summary Use to check "Tất cả" on a phone: tabs that scroll sideways, the title bar and cards with the short "Chi tiết" (1355:25320). */
export const AllMobile: Story = {
  args: { who: 'u-001', tab: 'all' }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('link', { name: t.card.details }).length).toBeGreaterThan(0);
    await expect(canvas.getByRole('navigation', { name: t.tabsLabel })).toBeVisible();
  },
};

/**
 * @summary Use to check the header and tabs on a scrolling phone: both leave on the way down and return together on the way up.
 *
 * Scroll the story by hand. No frame draws the motion; note 1355:26380 asks for the sticky row. The play function scrolls down and up,
 * and checks both stay for keyboard focus and an open search, neither of which moves the page; it ends at the top of the page.
 */
export const ScrollingMobile: Story = {
  args: { who: 'u-001', tab: 'all' }, ...mobile,
  render: (args, { loaded }) => (
    <SiteShell locale="vi" dict={dict} menu={loaded.menu} opening={loaded.opening}>
      <AccountShell
        locale="vi"
        name={NAMES[args.who]}
        member={loaded.member}
        dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
      >
        <OrdersView list={loaded.list} cards={loaded.cards} tab={args.tab} locale="vi" dict={dict} />
      </AccountShell>
    </SiteShell>
  ),
  play: async ({ canvas }) => {
    const header = document.querySelector('[data-site-header]')!;
    const row = canvas.getByRole('navigation', { name: t.tabsLabel }).closest('[data-scroll-away]')!;
    const scroll = (top: number) => window.scrollTo({ top, behavior: 'instant' });
    /** The row right under the header, both whole on screen. */
    const shown = () => waitFor(() => {
      expect(header.getBoundingClientRect().top).toBeCloseTo(0, 0);
      expect(row.getBoundingClientRect().top).toBeCloseTo(header.getBoundingClientRect().bottom, 0);
    });
    const hidden = () => waitFor(() => {
      expect(header.getBoundingClientRect().bottom).toBeLessThanOrEqual(0);
      expect(row.getBoundingClientRect().bottom).toBeLessThanOrEqual(0.5);
    });
    /** Past the time a smooth scroll needs to start, the page is still where it was. */
    const stayedAt = async (top: number) => {
      await new Promise((done) => setTimeout(done, 400));
      await expect(window.scrollY).toBe(top);
    };

    scroll(600);
    await hidden();
    scroll(500);
    await shown();
    scroll(700);
    await hidden();
    // Keyboard focus in the row brings both back, and they stay while it is there.
    within(row as HTMLElement).getAllByRole('link')[0].focus({ preventScroll: true });
    await shown();
    (document.activeElement as HTMLElement).blur();
    await hidden();
    scroll(600);
    await shown();
    within(row as HTMLElement).getAllByRole('link')[0].focus();
    await stayedAt(600);
    await userEvent.click(within(header as HTMLElement).getByRole('button', { name: dict.common.search }));
    await stayedAt(600);
    scroll(800);
    await new Promise((done) => setTimeout(done, 400));
    await shown();
    await userEvent.keyboard('{Escape}');
    // Escape gives focus back to the search icon; drop it, so no focus ring is in the shot.
    await waitFor(() => expect(within(header as HTMLElement).getByRole('button', { name: dict.common.search })).toHaveFocus());
    (document.activeElement as HTMLElement).blur();
    scroll(0);
    await waitFor(() => expect(header.getBoundingClientRect().top).toBeGreaterThan(0));
  },
};

/** @summary Use to check a filtered tab at 1440: "Đã giao" marked, only its orders listed and the other tabs still counted. */
export const DeliveredTabDesktop: Story = {
  args: { who: 'u-001', tab: 'delivered' }, ...desktop,
  play: async ({ canvas, loaded }) => {
    await expect(canvas.getByRole('link', { name: tabLabel('delivered', loaded.list.counts.delivered), current: 'page' })).toBeVisible();
    await expect(canvas.getAllByRole('article')).toHaveLength(loaded.cards.length);
    await expect(canvas.queryByText(t.display.pending)).not.toBeInTheDocument();
  },
};

/** @summary Use to check a filtered tab on a phone: "Đã giao" marked, scrolled into view in the row, and only its cards. */
export const DeliveredTabMobile: Story = {
  args: { who: 'u-001', tab: 'delivered' }, ...mobile,
  play: async ({ canvas, loaded }) => {
    await expect(canvas.getAllByRole('article')).toHaveLength(loaded.cards.length);
    const nav = canvas.getByRole('navigation', { name: t.tabsLabel });
    const row = nav.getBoundingClientRect();
    const current = within(nav).getByRole('link', { current: 'page' }).getBoundingClientRect();
    await expect(current.left).toBeGreaterThanOrEqual(row.left);
    await expect(current.right).toBeLessThanOrEqual(row.right);
    // It moves sideways only: its half-pixel height leaves 1px over, which a finger could drag up and down.
    await expect(getComputedStyle(nav).overflowY).toBe('hidden');
    // The row scrolled, not the page.
    await expect(window.scrollY).toBe(0);
  },
};

/** @summary Use to check a tab with no orders at 1440: the tabs stay, the same empty state shows below them. */
export const TabWithNoOrdersDesktop: Story = {
  // `u-002` has orders, none of them delivered.
  args: { who: 'u-002', tab: 'delivered' }, ...desktop,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: t.empty.title })).toBeVisible();
    await expect(within(canvas.getByRole('navigation', { name: t.tabsLabel })).getAllByRole('link')).toHaveLength(ORDER_TABS.length);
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
    // The button is gone, so focus is on the lines it revealed; let go before the shot, as the frame draws no ring.
    await waitFor(() => expect(document.activeElement?.tagName).toBe('UL'));
    (document.activeElement as HTMLElement).blur();
  },
};

/** @summary Use to check the same three-line order on a phone: "Xem thêm" under the second line. */
export const MoreLinesMobile: Story = {
  args: { who: 'u-001', tab: 'shipping', moreLines: true }, ...mobile,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /Xem thêm 1 sản phẩm/ })).toBeVisible();
  },
};

/** The card of an order, found by its code. */
const cardOf = (canvas: Canvas, code: string) => within(canvas.getAllByRole('article').find((a) => within(a).queryByText(fill(t.card.code, { code })))!);
type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];

/**
 * Cancels "Chờ xác nhận" `VVM-SEED0001` through the pop-up (the second reason) and waits for the answer: the card says "Đã huỷ" where it is,
 * with "Mua lại" for its new actions, the neutral toast shows, and the tab counts stay as they were (the frame keeps them; they follow the next read).
 */
const cancels: Story['play'] = async ({ canvas, loaded }) => {
  const before = loaded.list.counts;
  await userEvent.click(cardOf(canvas, 'VVM-SEED0001').getByRole('button', { name: t.cancel.action }));
  const popup = within(await screen.findByRole('dialog', { name: fill(t.cancel.title, { code: 'VVM-SEED0001' }) }));
  await userEvent.click(popup.getByRole('radio', { name: t.cancel.reasons['change-address'] }));
  await userEvent.click(popup.getByRole('button', { name: t.cancel.confirm }));
  // The pop-up closes once the cancel is answered; until then the page behind it is hidden from the accessibility tree.
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 5000 });
  const card = cardOf(canvas, 'VVM-SEED0001');
  await expect(await card.findByText(t.display.cancelled, { selector: '[data-status]' })).toBeVisible();
  await expect(card.queryByRole('button', { name: t.cancel.action })).not.toBeInTheDocument();
  await expect(card.getByRole('button', { name: t.buyAgain })).toBeVisible();
  await waitFor(() => expect(canvas.getByText(fill(t.cancel.done, { code: 'VVM-SEED0001' }))).toBeVisible());
  await expect(canvas.getByRole('link', { name: tabLabel('pending', before.pending) })).toBeVisible();
  // A hovered toast pauses its timer, so it holds for the shot.
  await userEvent.hover(canvas.getByText(fill(t.cancel.done, { code: 'VVM-SEED0001' })));
};

/** @summary Use to check a cancel at 1440 (1295:29051): "Chờ xác nhận" becomes "Đã huỷ" on its own card, "Mua lại" appears, the neutral toast "Đã huỷ đơn hàng #…" shows and the tab counts are unchanged. */
export const CancelDesktop: Story = { args: { who: 'u-001', tab: 'all' }, ...desktop, play: cancels };

/** @summary Use to check a cancel on a phone (1355:26046): the same card change, the toast under the header. */
export const CancelMobile: Story = { args: { who: 'u-001', tab: 'all' }, ...mobile, play: cancels };

/** Presses "Đã nhận được hàng" on `VVM-SEED0003` and waits for the answer: the card is "Đã giao" where it is, with "Mua lại", and no toast. */
const receives: Story['play'] = async ({ canvas }) => {
  await userEvent.click(cardOf(canvas, 'VVM-SEED0003').getByRole('button', { name: t.received.action }));
  const card = cardOf(canvas, 'VVM-SEED0003');
  await expect(await card.findByText(t.display.delivered, { selector: '[data-status]' })).toBeVisible();
  await expect(card.queryByRole('button', { name: t.received.action })).not.toBeInTheDocument();
  await expect(card.getByRole('button', { name: t.buyAgain })).toBeVisible();
  await expect(document.querySelector('[data-slot="toast"]')).toBeNull();
};

/** @summary Use to check "Đã nhận được hàng" at 1440: the shipping card becomes "Đã giao" where it is, with "Mua lại" and no toast (none is drawn). */
export const ReceivedDesktop: Story = { args: { who: 'u-001', tab: 'all' }, ...desktop, play: receives };

/** @summary Use to check "Đã nhận" on a phone: the same change on the short-labelled card. */
export const ReceivedMobile: Story = { args: { who: 'u-001', tab: 'all' }, ...mobile, play: receives };

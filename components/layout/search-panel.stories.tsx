import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { AnnouncementBar } from './announcement-bar';
import { Header } from './header';
import { SearchPanel } from './search-panel';
import { RECENT_SEARCHES_KEY } from '@/features/recent-searches/recent-searches';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';

const MENU = await mockCatalog.getProductMenu();
const OPENING = await mockSearch.getOpeningContent('vi');
const dict = getDictionary('vi');
const t = dict.search.panel;

/**
 * The search panel in its header, over a page as tall as the frame: `1334:32911` at 1440, `1350:23624` at 375. It is opened
 * by pressing the magnifier, as a shopper does. The recent searches are the ones the frames draw, put on the device first.
 */
const meta = {
  title: 'Layout/SearchPanel',
  component: SearchPanel,
  args: { locale: 'vi', dict, opening: OPENING, header: { current: null }, onNavigate: fn(), triggerClassName: '' },
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/products' } } },
  render: ({ locale, opening }) => (
    <div className="-m-6 h-[812px] bg-white lg:h-[1024px]">
      <AnnouncementBar claims={dict.announcement} />
      <Header locale={locale} dict={dict} menu={MENU} opening={opening} />
      <p className="p-4 text-body-16 lg:p-10 lg:pt-120">Trang người mua đang xem</p>
    </div>
  ),
} satisfies Meta<typeof SearchPanel>;
export default meta;
type Story = StoryObj<typeof meta>;

const withRecent = (words: string[]) => () => {
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(words));
  return () => localStorage.removeItem(RECENT_SEARCHES_KEY);
};
const DRAWN = ['Mocha Brown', 'lens cận', 'bảo quản lens', 'Olive Air'];

/** Opens the panel and waits for it to rest. */
const openPanel: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: dict.common.search }));
  const panel = await screen.findByRole('dialog', { name: dict.common.search });
  await waitFor(() => expect(within(panel).getByRole('searchbox')).toHaveFocus());
  await waitFor(() => expect(document.getAnimations()).toHaveLength(0));
};

const desktop = (words: string[]): Story => ({
  globals: { viewport: { value: 'desktop' } },
  beforeEach: withRecent(words),
  play: async (context) => {
    await openPanel(context);
    const header = document.querySelector('[data-site-header]')!.getBoundingClientRect();
    const panel = screen.getByRole('dialog').getBoundingClientRect();
    await expect([panel.top, panel.left, panel.width]).toEqual([header.bottom, 0, header.width]);
    const dark = document.querySelector('[data-slot="popover-backdrop"]')!;
    await expect(dark.getBoundingClientRect().top).toBe(header.bottom);
    await expect(getComputedStyle(dark).backgroundColor).toMatch(/0\.6\)$/);
    await expect(screen.getByRole('button', { name: dict.common.close })).toHaveStyle({ color: 'rgb(8, 144, 255)' });
    await expect(screen.queryAllByRole('heading', { name: t.recent })).toHaveLength(words.length ? 1 : 0);
  },
});

const mobile = (words: string[]): Story => ({
  globals: { viewport: { value: 'mobile' } },
  beforeEach: withRecent(words),
  play: async (context) => {
    await openPanel(context);
    const { top, left, width, height } = screen.getByRole('dialog').getBoundingClientRect();
    await expect([top, left, width, height]).toEqual([0, 0, window.innerWidth, window.innerHeight]);
    await expect(screen.getByRole('button', { name: t.back })).toBeVisible();
    await expect(screen.queryAllByRole('heading', { name: t.recent })).toHaveLength(words.length ? 1 : 0);
  },
});

/**
 * What a returning shopper sees on opening Search: their own searches first, then what others look for and the best-sellers.
 * @summary The desktop panel before typing, with recent searches.
 */
export const RecentDesktop = desktop(DRAWN);
/**
 * The same shopper on a phone: Search covers the header too, and the back arrow stands where "Đóng" is on desktop.
 * @summary The phone's full-screen Search before typing, with recent searches.
 */
export const RecentMobile = mobile(DRAWN);
/**
 * On a device that has searched for nothing the recent block is left out whole.
 * @summary The desktop panel before typing, with no recent search.
 */
export const NoRecentDesktop = desktop([]);
/**
 * A first Search on a phone: the popular keywords come straight under the field.
 * @summary The phone's full-screen Search before typing, with no recent search.
 */
export const NoRecentMobile = mobile([]);

/**
 * The × takes one chip away and searches nothing; "Xoá tất cả" takes the block.
 * @summary Recent searches after one was removed.
 */
export const RecentRemoved: Story = {
  ...RecentDesktop,
  play: async (context) => {
    await openPanel(context);
    const { userEvent } = context;
    await userEvent.click(screen.getByRole('button', { name: fill(t.removeRecent, { q: DRAWN[1] }) }));
    await expect(screen.queryByRole('link', { name: DRAWN[1] })).not.toBeInTheDocument();
    await expect(localStorage.getItem(RECENT_SEARCHES_KEY)).toBe(JSON.stringify(DRAWN.filter((words) => words !== DRAWN[1])));
    await expect(screen.getByRole('dialog')).toBeVisible();
  },
};

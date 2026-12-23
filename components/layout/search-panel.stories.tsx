import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http } from 'msw';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { fail } from '@/.storybook/handlers';
import { AnnouncementBar } from './announcement-bar';
import { Header } from './header';
import { SearchPanel } from './search-panel';
import { RECENT_SEARCHES_KEY } from '@/features/recent-searches/recent-searches';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';

const MENU = await mockCatalog.getProductMenu();
const OPENING = await mockSearch.getOpeningContent('vi');
const dict = getDictionary('vi');
const t = dict.search.panel;

/**
 * The search panel in its header, over a page as tall as the frame: before typing `1334:32911` at 1440 and `1350:23624` at 375,
 * while typing `1334:33325` and `1350:23703`, with nothing suggested `1334:33731` and `1350:23775`. It is opened by pressing the
 * magnifier, as a shopper does. The recent searches are the ones the frames draw, put on the device first.
 */
const meta = {
  title: 'Layout/SearchPanel',
  component: SearchPanel,
  args: { locale: 'vi', dict, opening: OPENING, header: { current: null }, onNavigate: fn(), triggerClassName: '' },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/products' } } },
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

/** Opens the panel and types the words. */
const typed = (words: string): NonNullable<Story['play']> => async (context) => {
  await openPanel(context);
  await context.userEvent.type(screen.getByRole('searchbox'), words);
};
const shown = (selector: string) => [...screen.getByRole('dialog').querySelectorAll(selector)].filter((e) => e.checkVisibility());

const typing = (viewport: 'desktop' | 'mobile', most: { keywords: number; lenses: number; articles: number }): Story => ({
  globals: { viewport: { value: viewport } },
  beforeEach: withRecent([]),
  play: async (context) => {
    await typed('gray')(context);
    await screen.findByRole('link', { name: 'savage gray' });
    const found = await mockSearch.getSuggestions({ q: 'gray', locale: 'vi' });
    await expect(shown('a[href*="/search?"]')).toHaveLength(Math.min(most.keywords, found.keywords.length));
    await expect(shown('a[href*="/product/"]')).toHaveLength(Math.min(most.lenses, found.lenses.length));
    await expect(shown('a[href*="/articles/"]')).toHaveLength(Math.min(most.articles, found.articles.length));
    for (const mark of shown('mark')) await expect(mark).toHaveStyle({ color: 'rgb(153, 126, 79)', backgroundColor: 'rgba(0, 0, 0, 0)' });
    const total = screen.getByText(fillCount(t.count, found.lensTotal, 'vi'));
    if (viewport === 'mobile') await expect(total).toHaveStyle({ color: 'rgb(153, 153, 153)' });
    else await expect(total).not.toBeVisible();
  },
});
/**
 * From two typed characters the opening content gives way to keywords, lenses and Articles that match, one column each.
 * @summary The desktop panel while typing "gray".
 */
export const TypingDesktop = typing('desktop', { keywords: 4, lenses: 4, articles: 3 });
/**
 * On a phone the keywords come first with no heading, then two lenses and two Articles, each kind with its total.
 * @summary The phone's Search while typing "gray".
 */
export const TypingMobile = typing('mobile', { keywords: 3, lenses: 2, articles: 2 });

const nothing = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  beforeEach: withRecent([]),
  play: async (context) => {
    await typed('kính râm')(context);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(t.nothing));
    await expect(screen.queryAllByRole('heading')).toEqual([]);
    await expect(screen.getByRole('searchbox')).toHaveFocus();
  },
});
/**
 * Words that match nothing leave the field alone in the panel; only a screen reader hears why, and Enter still searches.
 * @summary The desktop panel with nothing suggested.
 */
export const NothingSuggestedDesktop = nothing('desktop');
/**
 * The same on a phone: an empty screen under the field.
 * @summary The phone's Search with nothing suggested.
 */
export const NothingSuggestedMobile = nothing('mobile');

const failing = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  beforeEach: ({ msw }) => {
    msw.use(http.get('/api/search/suggest', () => fail('internal', 'forced by the story')));
    return withRecent([])();
  },
  play: async (context) => {
    await typed('gray')(context);
    await expect(await screen.findByText(t.failed)).toBeVisible();
    await expect(screen.getByRole('searchbox')).toHaveFocus();
  },
});
/**
 * When the suggestions cannot be loaded the panel says so in one line, and Enter still searches. No frame draws it.
 * @summary The desktop panel after a failed request.
 */
export const FailedDesktop = failing('desktop');
/**
 * The same line on a phone.
 * @summary The phone's Search after a failed request.
 */
export const FailedMobile = failing('mobile');

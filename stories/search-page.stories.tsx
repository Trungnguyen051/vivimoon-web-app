import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, spyOn } from 'storybook/test';
import SearchLayout from '@/app/[locale]/search/layout';
import SearchPageAlone from '@/app/[locale]/search/page';
import { search } from '@/lib/api/resources/search';
import { SEARCH_PAGE_SIZES, type SearchTab } from '@/lib/api/schemas/search';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { inLayout } from '@/tests/in-layout';

const SearchPage = inLayout(SearchLayout, SearchPageAlone);

const dict = getDictionary('vi');
const t = dict.search;

/**
 * The Search results page as the server renders it, its results read from the mock: the title, the field, the tabs
 * with their counts, then the lenses and Articles found; with a kind or everything missing, what stands in its place. The
 * words are the frames' own: "gray" finds both kinds, "đeo lens" Articles only and "kính râm" nothing.
 *
 * @summary The Search results page, one story per tab, per paged tab and per empty state, at 1440 and 375.
 */
const meta = {
  title: 'Search/SearchPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen' },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The page at an address: the loader renders it, and the router hooks read the same params. `missing` is the kind nothing is found of, `all` for both. */
const at = (query: { q: string; tab?: SearchTab }, viewport: 'desktop' | 'mobile', missing?: SearchTab): Story => ({
  globals: { viewport: { value: viewport } },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/search', query } } },
  loaders: [async () => ({
    page: await SearchPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve(query) }),
  })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas }) => {
    const title = viewport === 'desktop' ? `Kết quả tìm kiếm cho “${query.q}”` : `Kết quả cho “${query.q}”`;
    await expect(canvas.getByRole('heading', { level: 1, name: title })).toBeVisible();
    // The headings are drawn on "Tất cả" only.
    for (const heading of canvas.getAllByRole('heading', { level: 2 })) {
      await expect(heading.classList.contains('sr-only')).toBe(query.tab !== undefined);
    }
    if (missing) {
      await expect(canvas.getByRole('heading', { level: 2, name: t.empty.title[missing] })).toBeVisible();
      await expect(canvas.getByText(t.empty.text)).toHaveStyle({ color: 'rgb(153, 153, 153)' });
    }
    if (missing === 'lens') {
      await expect(canvas.getByRole('link', { name: viewport === 'desktop' ? 'XEM TẤT CẢ MẪU LENS' : 'Mua sắm ngay' })).toBeVisible();
    }
    if (missing === 'all') {
      await expect(canvas.queryByRole('navigation', { name: t.tabsLabel })).not.toBeInTheDocument();
      await expect(canvas.getByRole('link', { name: 'Lens 6 tháng' })).toBeVisible();
      return;
    }
    const current = canvas.getByRole('link', { current: 'page' });
    await expect(current.textContent).toMatch(new RegExp(`^${t.tabs[query.tab ?? 'all']} \\(\\d+\\)$`));
    await expect(current).toHaveStyle({ color: 'rgb(26, 26, 26)', borderBottomColor: 'rgb(26, 26, 26)' });
    // Only the Lens tab is sorted; with one page there are no page numbers.
    const sort = canvas.queryByRole('combobox', { name: dict.filters.sort });
    if (query.tab === 'lens') await expect(sort).toHaveTextContent('Mặc định');
    else await expect(sort).not.toBeInTheDocument();
    await expect(canvas.queryByRole('navigation', { name: dict.collection.pagination.label })).not.toBeInTheDocument();
  },
});

/**
 * The last of three pages, from a made answer: the mock catalog fits one page. The results read is answered for this one
 * render and put back (a loader, as in `product-page.stories.tsx`), and a short last page keeps the picture under 4,000px.
 */
const lastPage = (tab: 'lens' | 'blog', viewport: 'desktop' | 'mobile'): Story => {
  const query = { q: 'lens', tab, page: '3' };
  return {
    globals: { viewport: { value: viewport } },
    parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/search', query } } },
    loaders: [async () => {
      const { lenses, articles } = await search.getResults({ q: 'lens', tab });
      const answer = { lenses: lenses.slice(0, 4), lensTotal: 2 * SEARCH_PAGE_SIZES.lens.lenses + 4, articles: articles.slice(0, 3), articleTotal: 2 * SEARCH_PAGE_SIZES.blog.articles + 3, page: 3 };
      const spy = spyOn(search, 'getResults').mockResolvedValue(answer);
      try {
        return { page: await SearchPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve(query) }) };
      } finally {
        spy.mockRestore();
      }
    }],
    render: (_, { loaded }) => <div>{loaded.page}</div>,
    play: async ({ canvas }) => {
      const current = canvas.getAllByRole('link', { current: 'page' }).at(-1)!;
      await expect(current).toHaveTextContent('3');
      await expect(current).toHaveStyle({ color: 'rgb(255, 255, 255)', backgroundColor: 'rgb(26, 26, 26)' });
      await expect(canvas.getByRole('link', { name: dict.collection.pagination.previous })).toHaveAttribute('href', `/vi/search?q=lens&tab=${tab}&page=2`);
    },
  };
};

/**
 * Where a Search lands: the first 8 lenses, then the first 6 Articles, each under its heading.
 * @summary "Tất cả" on desktop.
 */
export const AllDesktop: Story = at({ q: 'gray' }, 'desktop');
/** @summary "Tất cả" on a phone: lenses two to a row, Articles one. */
export const AllMobile: Story = at({ q: 'gray' }, 'mobile');
/**
 * Only the lenses, up to 24, with no heading above them.
 * @summary The Lens tab on desktop.
 */
export const LensTabDesktop: Story = at({ q: 'gray', tab: 'lens' }, 'desktop');
/** @summary The Lens tab on a phone. */
export const LensTabMobile: Story = at({ q: 'gray', tab: 'lens' }, 'mobile');
/**
 * Only the Articles, up to 12, with no heading above them.
 * @summary The "Bài viết" tab on desktop.
 */
export const ArticleTabDesktop: Story = at({ q: 'gray', tab: 'blog' }, 'desktop');
/** @summary The "Bài viết" tab on a phone. */
export const ArticleTabMobile: Story = at({ q: 'gray', tab: 'blog' }, 'mobile');
/**
 * More than 24 lenses: the pages are numbered under the grid, as on the product list (`1098:70980`, `1253:43419`).
 * @summary The last page of the Lens tab on desktop.
 */
export const LensPagesDesktop: Story = lastPage('lens', 'desktop');
/** @summary The last page of the Lens tab on a phone. */
export const LensPagesMobile: Story = lastPage('lens', 'mobile');
/**
 * More than 12 Articles: the same page numbers, and no sort.
 * @summary The last page of the "Bài viết" tab on desktop.
 */
export const ArticlePagesDesktop: Story = lastPage('blog', 'desktop');
/** @summary The last page of the "Bài viết" tab on a phone. */
export const ArticlePagesMobile: Story = lastPage('blog', 'mobile');
/**
 * Words found in Article titles only: the Lens block says so and leads to the product list (`1336:33642`).
 * @summary Articles only, on desktop.
 */
export const ArticlesOnlyDesktop: Story = at({ q: 'đeo lens' }, 'desktop', 'lens');
/** @summary Articles only, on a phone, where the button reads "Mua sắm ngay" (`1351:24249`). */
export const ArticlesOnlyMobile: Story = at({ q: 'đeo lens' }, 'mobile', 'lens');
/**
 * Words found on lenses only: the "Bài viết" block says so, with no button. Not drawn; it mirrors Articles only (spec #484).
 * @summary Lenses only, on desktop.
 */
export const LensesOnlyDesktop: Story = at({ q: 'trong suốt' }, 'desktop', 'blog');
/** @summary Lenses only, on a phone. */
export const LensesOnlyMobile: Story = at({ q: 'trong suốt' }, 'mobile', 'blog');
/**
 * Nothing found at all: no tabs; the empty state, the popular keywords and four best-selling lenses (`1336:33747`).
 * @summary Nothing found, on desktop.
 */
export const NothingFoundDesktop: Story = at({ q: 'kính râm' }, 'desktop', 'all');
/** @summary Nothing found, on a phone: keywords wrap, lenses two to a row (`1351:24343`). */
export const NothingFoundMobile: Story = at({ q: 'kính râm' }, 'mobile', 'all');

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import SearchPage from '@/app/[locale]/search/page';
import type { SearchTab } from '@/lib/api/schemas/search';
import { getDictionary } from '@/lib/i18n/dictionaries';

const t = getDictionary('vi').search;

/**
 * The Search results page as the server renders it, its results read from the mock: the title, the field, the tabs
 * with their counts, then the lenses and Articles found. The words are the frames' own, "gray".
 *
 * @summary The Search results page, one story per tab at 1440 and 375.
 */
const meta = {
  title: 'Search/SearchPage',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D5); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, layout: 'fullscreen' },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The page at an address: the loader renders it, and the router hooks read the same params. */
const at = (query: { q: string; tab?: SearchTab }, viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/search', query } } },
  loaders: [async () => ({
    page: await SearchPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve(query) }),
  })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas }) => {
    const title = viewport === 'desktop' ? 'Kết quả tìm kiếm cho “gray”' : 'Kết quả cho “gray”';
    await expect(canvas.getByRole('heading', { level: 1, name: title })).toBeVisible();
    const current = canvas.getByRole('link', { current: 'page' });
    await expect(current.textContent).toMatch(new RegExp(`^${t.tabs[query.tab ?? 'all']} \\(\\d+\\)$`));
    await expect(current).toHaveStyle({ color: 'rgb(26, 26, 26)', borderBottomColor: 'rgb(26, 26, 26)' });
    // The headings are drawn on "Tất cả" only.
    for (const heading of canvas.getAllByRole('heading', { level: 2 })) {
      await expect(heading.classList.contains('sr-only')).toBe(query.tab !== undefined);
    }
  },
});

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

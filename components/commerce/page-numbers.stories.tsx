import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { PageNumbers } from './page-numbers';

const dict = getDictionary('vi');
const t = dict.collection.pagination;

/** The pages under the product list (`1098:70980`, `1253:43419`), the search results and the order history. */
const meta = {
  title: 'Commerce/PageNumbers',
  component: PageNumbers,
  args: { page: 2, pageCount: 3, hrefFor: (n) => `/vi/search?q=lens&tab=lens&page=${n}`, dict },
  play: async ({ canvas, args }) => {
    const current = canvas.getByRole('link', { current: 'page' });
    await expect(current).toHaveTextContent(String(args.page));
    await expect(current).toHaveStyle({ color: 'rgb(255, 255, 255)', backgroundColor: 'rgb(26, 26, 26)' });
    await expect(canvas.getAllByRole('link')).toHaveLength(args.pageCount + 2);
    const previous = canvas.getByRole('link', { name: t.previous });
    if (args.page === 1) await expect(previous).toHaveStyle({ color: 'rgb(204, 204, 204)' });
    else await expect(previous).toHaveAttribute('href', args.hrefFor(args.page - 1));
  },
} satisfies Meta<typeof PageNumbers>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use under any list split into numbered pages: every number and both arrows are links.
 * @summary A middle page on desktop, both arrows live.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary A middle page on a phone: smaller type and arrows. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };
/**
 * Where a list opens: there is nothing before it, so the arrow back is grey and cannot be pressed.
 * @summary The first page on desktop.
 */
export const FirstPageDesktop: Story = { args: { page: 1 }, globals: { viewport: { value: 'desktop' } } };
/** @summary The first page on a phone. */
export const FirstPageMobile: Story = { args: { page: 1 }, globals: { viewport: { value: 'mobile' } } };

/** The first, a middle and the last page of 9, 20 and 100. Each row is a landmark of its own here, so each gets its own name. */
const manyPages = {
  tags: ['!manifest'],
  render: (args) => (
    <div className="flex flex-col gap-4">
      {[9, 20, 100].flatMap((pageCount) => [1, pageCount / 2 | 0, pageCount].map((page) => (
        <PageNumbers
          key={`${page}/${pageCount}`} {...args} page={page} pageCount={pageCount}
          dict={{ ...dict, collection: { ...dict.collection, pagination: { ...t, label: `${t.label} ${page}/${pageCount}` } } }}
        />
      )))}
    </div>
  ),
  play: async ({ canvas }) => {
    const rows = canvas.getAllByRole('navigation');
    await expect(rows).toHaveLength(9);
    // A centred row too wide for its place sticks out on both sides, and only the right one scrolls: measure the row itself (the story setup checks the scroll).
    for (const row of rows) await expect(row.firstElementChild!.getBoundingClientRect().width, row.ariaLabel!).toBeLessThanOrEqual(row.clientWidth);
  },
} satisfies Story;
/**
 * A list past seven pages: the first, the last, the current page and its neighbours show, the rest is "…".
 * @summary The first, a middle and the last page of 9, 20 and 100 pages on desktop.
 */
export const ManyPagesDesktop: Story = { ...manyPages, globals: { viewport: { value: 'desktop' } } };
/** @summary The same rows on a phone, where none may be wider than the screen. */
export const ManyPagesMobile: Story = { ...manyPages, globals: { viewport: { value: 'mobile' } } };

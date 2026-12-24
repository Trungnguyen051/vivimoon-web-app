import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, spyOn } from 'storybook/test';
import ArticlesLayout from '@/app/[locale]/articles/(list)/layout';
import ArticlesPageAlone from '@/app/[locale]/articles/(list)/page';
import { articles } from '@/content/mock';
import { editorial } from '@/lib/api/resources/editorial';
import type { Article } from '@/lib/api/schemas/editorial';
import { CARDS_PER_PAGE, ROWS_PER_STEP } from '@/lib/editorial/list-url';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { inLayout } from '@/tests/in-layout';

const ArticlesPage = inLayout(ArticlesLayout, ArticlesPageAlone);

const dict = getDictionary('vi');
const t = dict.articles;
type Canvas = Parameters<NonNullable<StoryObj['play']>>[0]['canvas'];

/** The frame draws 14 pages; the mock fills one. The rest is generated here and fed through the read, not padded into the mock. */
const PAGES = 14;
const many = (list: Article[]) => Array.from({ length: PAGES * CARDS_PER_PAGE }, (_, i) => {
  const article = list[i % list.length];
  return { ...article, slug: `${article.slug}-${i}` };
});

/**
 * The Knowledge list as the server renders it, read from the editorial mock: on desktop (`1088:1371`) the Lead Article, the
 * Makeup Looks, the cards with their page numbers and the quiz; on a phone (`1141:12505`) the title, the search box and the
 * chips first, rows with "Xem thêm bài viết" in place of the cards, a quiz button and the newsletter form.
 *
 * @summary The Knowledge list page at 1440 and 375: whole, on many pages, narrowed, and with nothing found.
 */
const meta = {
  title: 'Knowledge/KnowledgeListPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/articles' } } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const listOf = (canvas: Canvas) => canvas.getByRole('heading', { level: 2, name: t.listTitle }).closest('section')!;
const articleLinks = (canvas: Canvas) =>
  [...listOf(canvas).querySelectorAll<HTMLElement>('a[href*="/articles/"]')].filter((a) => a.checkVisibility());

/**
 * What each width draws, and what the other width's screen reader and keyboard never meet: `ByRole` finds only what is in the
 * accessibility tree, and a `display: none` part is in neither that nor the tab order.
 */
const drawsDesktop = async (canvas: Canvas) => {
  await expect(canvas.getByRole('heading', { level: 1, name: t.title })).toHaveStyle({ position: 'absolute', width: '1px' });
  await expect(canvas.queryByRole('searchbox')).toBeNull();
  await expect(canvas.queryByRole('navigation', { name: t.filterLabel })).toBeNull();
  await expect(canvas.queryByRole('combobox')).toBeNull();
  await expect(canvas.queryByRole('link', { name: t.showMore })).toBeNull();
  await expect(canvas.queryByRole('link', { name: t.quizCta.button })).toBeNull();
  await expect(canvas.queryByRole('textbox', { name: dict.newsletter.emailLabel })).toBeNull();
  await expect(canvas.getByRole('heading', { level: 2, name: dict.quiz.title })).toBeVisible();
};
/** The desktop list itself, which a search that matches nothing leaves out. */
const drawsCards = async (canvas: Canvas) => {
  await expect(canvas.getByRole('heading', { level: 2, name: t.listTitle })).toHaveStyle({ fontSize: '48px', color: 'rgb(26, 26, 26)' });
  const [card] = articleLinks(canvas);
  await expect(card).toHaveStyle({ borderTopLeftRadius: '20px' });
  await expect(Math.round(card.getBoundingClientRect().width)).toBe(437);
};
const drawsMobile = async (canvas: Canvas) => {
  await expect(canvas.getByRole('heading', { level: 1, name: t.title })).toHaveStyle({ fontSize: '20px', color: 'rgb(26, 26, 26)' });
  await expect(canvas.getByRole('searchbox', { name: t.searchLabel })).toBeVisible();
  await expect(canvas.getByRole('navigation', { name: t.filterLabel })).toBeVisible();
  await expect(canvas.queryByRole('navigation', { name: dict.collection.pagination.label })).toBeNull();
  await expect(canvas.queryByRole('heading', { level: 2, name: dict.quiz.title })).toBeNull();
  await expect(canvas.getByRole('link', { name: t.quizCta.button })).toBeVisible();
  await expect(canvas.getByRole('textbox', { name: dict.newsletter.emailLabel })).toBeVisible();
};

const at = (viewport: 'desktop' | 'mobile', query: Record<string, string> = {}, play?: (canvas: Canvas) => Promise<void>, long = false): Story => ({
  globals: { viewport: { value: viewport } },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/articles', query } } },
  loaders: [async () => {
    const page = () => ArticlesPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve(query) });
    if (!long) return { page: await page() };
    const { featured, articles: list } = await editorial.listArticles();
    const all = many(list);
    const spy = spyOn(editorial, 'listArticles').mockImplementation(async ({ start = 0, size = all.length } = {}) => ({
      featured, articles: all.slice(start, start + size), total: all.length,
    }));
    try {
      return { page: await page() };
    } finally {
      spy.mockRestore();
    }
  }],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas }) => {
    await (viewport === 'desktop' ? drawsDesktop : drawsMobile)(canvas);
    // Short enough for a picture at full size, so the page needs no story per section (#466).
    await expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(4000);
    await play?.(canvas);
  },
});

/** On this page of 14: twelve cards, the Lead Article still on top, and the page's number marked. */
const onPage = (n: number) => async (canvas: Canvas) => {
  await drawsCards(canvas);
  await expect(articleLinks(canvas)).toHaveLength(CARDS_PER_PAGE);
  await expect(canvas.getByRole('link', { name: t.readNow })).toBeVisible();
  // The Lead Article's title: on top only, never on a card too.
  await expect(canvas.getAllByText(/^Lens khoá ẩm hay lens cho mắt thở/).filter((el) => el.checkVisibility())).toHaveLength(1);
  await expect(canvas.getByRole('link', { current: 'page' })).toHaveTextContent(String(n));
  // Under the first card, as drawn, not in the middle.
  await expect(canvas.getByRole('navigation', { name: dict.collection.pagination.label }).querySelector('ul')!.getBoundingClientRect().left).toBe(40);
  await expect(canvas.getByRole('link', { name: String(PAGES) })).toHaveAttribute('href', `/vi/articles?page=${PAGES}`);
};
const noLead = (canvas: Canvas) => expect(canvas.queryByRole('link', { name: t.readNow })).toBeNull();
const looks = (canvas: Canvas) => canvas.queryByRole('heading', { level: 2, name: t.makeupLooks.title });
/** A phone's narrowed list: no Lead Article and no Makeup Looks, so what was found, or not, comes right under the chips. */
const underTheChips = async (canvas: Canvas, first: HTMLElement) => {
  await noLead(canvas);
  await expect(looks(canvas)).toBeNull();
  const chips = canvas.getByRole('navigation', { name: t.filterLabel }).getBoundingClientRect();
  await expect(Math.round(first.getBoundingClientRect().top - chips.bottom)).toBeLessThanOrEqual(32);
};

/**
 * Where "Kiến thức" in the menu lands: the featured Article leads, and one page holds the others, so no page numbers.
 * @summary The Knowledge list on desktop, on the sample Articles.
 */
export const DefaultDesktop: Story = at('desktop', {}, async (canvas) => {
  await drawsCards(canvas);
  await expect(articleLinks(canvas)).toHaveLength(articles.length - 1);
  await expect(canvas.queryByRole('navigation', { name: dict.collection.pagination.label })).toBeNull();
});
/**
 * The same on a phone: six rows, then a button for more.
 * @summary The Knowledge list on a phone, on the sample Articles.
 */
export const DefaultMobile: Story = at('mobile', {}, async (canvas) => {
  await expect(looks(canvas)).toBeVisible();
  await expect(articleLinks(canvas)).toHaveLength(ROWS_PER_STEP);
  await expect(canvas.getByRole('link', { name: t.showMore })).toHaveAttribute('href', `/vi/articles?shown=${2 * ROWS_PER_STEP}`);
});
/**
 * With more Articles than one page holds, twelve cards and the page numbers, as the frame draws them.
 * @summary Page 1 of 14 on desktop.
 */
export const ManyPagesDesktop: Story = at('desktop', {}, onPage(1), true);
/**
 * Further in, the Lead Article stays on top and the numbers fold on both sides.
 * @summary Page 7 of 14 on desktop.
 */
export const MiddlePageDesktop: Story = at('desktop', { page: '7' }, onPage(7), true);
/**
 * An address with a Reading Theme opened on desktop: no Lead Article, but the Makeup Looks stay.
 * @summary Desktop's list narrowed to "Người mới đeo lens".
 */
export const NarrowedDesktop: Story = at('desktop', { theme: 'beginner' }, async (canvas) => {
  await drawsCards(canvas);
  await noLead(canvas);
  await expect(looks(canvas)).toBeVisible();
});
/**
 * After a chip: only its Articles, the featured one among them, right under the chips: no Lead Article, no Makeup Looks.
 * @summary A phone's list narrowed to "Người mới đeo lens".
 */
export const NarrowedMobile: Story = at('mobile', { theme: 'beginner' }, async (canvas) => {
  await underTheChips(canvas, listOf(canvas));
  await expect(canvas.getByRole('link', { current: true })).toHaveTextContent(t.readingThemes.beginner);
  await expect(articleLinks(canvas)).toHaveLength(articles.filter((a) => a.readingTheme === 'beginner').length);
});
/**
 * When no Article matches the words: one line right under the chips, in the list's place.
 * @summary A phone's list with nothing found.
 */
export const NothingFoundMobile: Story = at('mobile', { q: 'kính râm' }, async (canvas) => {
  const line = canvas.getByText(dict.search.empty.title.blog);
  await expect(line).toBeVisible();
  await underTheChips(canvas, line);
  await expect(canvas.queryByRole('heading', { level: 2, name: t.listTitle })).toBeNull();
});
/**
 * The same on desktop, for an address shared from a phone: the line between the Makeup Looks and the quiz, in the cards' place.
 * @summary Desktop's list with nothing found.
 */
export const NothingFoundDesktop: Story = at('desktop', { q: 'kính râm' }, async (canvas) => {
  await expect(canvas.getByText(dict.search.empty.title.blog)).toBeVisible();
  await noLead(canvas);
  await expect(looks(canvas)).toBeVisible();
  await expect(canvas.queryByRole('heading', { level: 2, name: t.listTitle })).toBeNull();
});
/**
 * After "Xem thêm bài viết" brought the last ones: every row, and no button.
 * @summary A phone's list with every Article shown.
 */
export const AllShownMobile: Story = at('mobile', { shown: '12' }, async (canvas) => {
  await expect(articleLinks(canvas)).toHaveLength(articles.length - 1);
  await expect(canvas.queryByRole('link', { name: t.showMore })).toBeNull();
});

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import ArticlesPage from '@/app/[locale]/articles/page';
import { getDictionary } from '@/lib/i18n/dictionaries';

const dict = getDictionary('vi');
const t = dict.articles;
type Canvas = Parameters<NonNullable<StoryObj['play']>>[0]['canvas'];

/** Each section by something only it holds, in the page's order. */
const SECTIONS = {
  title: (c: Canvas) => c.getByRole('heading', { level: 1, name: t.title }),
  lead: (c: Canvas) => c.getByText(t.leadEyebrow),
  themes: (c: Canvas) => c.getByRole('navigation', { name: t.filterLabel }),
  search: (c: Canvas) => c.getByRole('searchbox', { name: t.searchLabel }),
  articles: (c: Canvas) => c.getByRole('heading', { level: 2, name: t.gridTitle }),
  makeupLooks: (c: Canvas) => c.getByRole('heading', { level: 2, name: t.makeupLooksTitle }),
  quiz: (c: Canvas) => c.getByRole('heading', { level: 2, name: dict.quiz.title }),
  newsletter: (c: Canvas) => c.getByRole('heading', { level: 2, name: dict.newsletter.title }),
};
type Section = keyof typeof SECTIONS;

/**
 * The Knowledge list page as the server renders it, fed by the editorial mock: the title, the Lead Article, the Reading
 * Theme chips, the search box and the sort, the grid of Articles, the Makeup Looks, the quiz and the newsletter form.
 *
 * @summary The Knowledge list page on the sample Articles: whole at 1440 and 375, and section by section on a phone.
 */
const meta = {
  title: 'Knowledge/KnowledgeListPage',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/articles' } } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [async () => ({ page: await ArticlesPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve({}) }) })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas }) => {
    const marks = Object.values(SECTIONS).map((find) => find(canvas));
    for (let i = 1; i < marks.length; i++) {
      await expect(marks[i - 1].compareDocumentPosition(marks[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The page on a phone with only these sections left in it, for a full-size picture: the whole page's is scaled down to 4,000px (#466). */
const onlyMobile = (...keep: Section[]): Story => ({
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    const kept = keep.map((section) => SECTIONS[section](canvas));
    // The column that holds every section: the page's title and its last section meet there.
    let column: HTMLElement = SECTIONS.title(canvas);
    const last = SECTIONS.newsletter(canvas);
    while (!column.contains(last)) column = column.parentElement!;
    for (const child of column.children) child.toggleAttribute('hidden', !kept.some((mark) => child.contains(mark)));
    for (const mark of kept) await expect(mark).toBeVisible();
    await expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(4000);
  },
});

/**
 * Where "Kiến thức" in the menu lands: nothing narrowed, the newest Article leading and the next six in the grid.
 * @summary The whole Knowledge list on desktop.
 */
export const DefaultDesktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary The whole Knowledge list on a phone, for the order of its sections; the stories below show each at full size. */
export const DefaultMobile: Story = { globals: { viewport: { value: 'mobile' } } };
/** @summary The top of the list on a phone: the title, the Lead Article, the Reading Themes, the search box and the sort. */
export const TopMobile: Story = onlyMobile('title', 'lead', 'themes', 'search');
/** @summary The grid of Articles on a phone, one to a row, with the button that shows more. */
export const ArticlesMobile: Story = onlyMobile('articles');
/** @summary The Makeup Looks on a phone, one to a row. */
export const MakeupLooksMobile: Story = onlyMobile('makeupLooks');
/** @summary The quiz and the newsletter form that close the page on a phone. */
export const QuizAndNewsletterMobile: Story = onlyMobile('quiz', 'newsletter');

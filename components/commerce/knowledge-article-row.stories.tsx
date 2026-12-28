import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { articles } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { KnowledgeArticleRow } from './knowledge-article-row';

const find = (slug: string) => {
  const article = articles.find((a) => a.slug === slug);
  if (!article) throw new Error(`no mock Article ${slug}`);
  return article;
};
const drawn = find('cach-deo-lens-lan-dau');
const long = find('ve-sinh-va-bao-quan-lens');

/** An Article on a phone's Knowledge pages (`1141:12655`, `1141:12811`). No desktop story: desktop draws `ArticleCard` in its place. */
const meta = {
  title: 'Knowledge/KnowledgeArticleRow',
  component: KnowledgeArticleRow,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  globals: { viewport: { value: 'mobile' } },
  /** The width a phone's 16px gutters leave. */
  decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>],
  args: { article: drawn, locale: 'vi', dict: getDictionary('vi') },
  play: async ({ args, canvas, canvasElement }) => {
    const { article } = args;
    await expect(canvas.getByRole('link')).toHaveAttribute('href', `/vi/articles/${article.slug}`);
    await expect(canvas.getByText(args.dict.articles.readingThemesShort[article.readingTheme]))
      .toHaveStyle({ color: 'rgb(153, 126, 79)', textTransform: 'uppercase', fontSize: '12px' });
    await expect(canvas.getByText(article.title.vi)).toHaveStyle({ color: 'rgb(26, 26, 26)', fontSize: '14px', lineHeight: '20px' });
    await expect(canvas.getByText(/ · \d+ phút đọc · /)).toHaveStyle({ color: 'rgb(153, 153, 153)', fontSize: '12px' });
    await expect(canvasElement.querySelector('img')!.parentElement).toHaveStyle({ width: '120px', height: '88px', borderRadius: '12px' });
  },
} satisfies Meta<typeof KnowledgeArticleRow>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * In a list of Articles on a phone, under a heading that says what the list is.
 * @summary A row as drawn, its title on two lines.
 */
export const Mobile: Story = {};
/**
 * A title is never cut: a long one makes the row taller than its picture.
 * @summary A row whose title takes three lines.
 */
export const LongTitleMobile: Story = {
  args: { article: long },
  play: async (context) => {
    await meta.play(context);
    await expect(context.canvas.getByRole('link').getBoundingClientRect().height).toBeGreaterThan(88);
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, spyOn } from 'storybook/test';
import ArticleLayout from '@/app/[locale]/articles/[slug]/layout';
import ArticlePageAlone from '@/app/[locale]/articles/[slug]/page';
import { articles } from '@/content/mock';
import { editorial } from '@/lib/api/resources/editorial';
import { inLayout } from '@/tests/in-layout';

const ArticlePage = inLayout(ArticleLayout, ArticlePageAlone);

/**
 * An Article page as the server renders it, read from the mock: the Article whose text has a subheading and pictures, with the
 * three related Articles the frames draw, and an Article with none related. Frames `1091:1424` (desktop) and `1141:12746` (phone).
 *
 * @summary The Article page with related Articles and without, at 1440 and 375.
 */
const meta = {
  title: 'Knowledge/ArticlePage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The three the frames draw under the text. The mock relates at most two to any Article: it has no more under one Reading Theme. */
const DRAWN = ['cach-deo-lens-lan-dau', 'dia-va-gdia-la-gi', 'lens-cho-ngay-ky-yeu'].map((slug) => {
  const article = articles.find((a) => a.slug === slug);
  if (!article) throw new Error(`no mock Article ${slug}`);
  return article;
});

const BLOCKS = 'savage-gray-hay-slayed-gray';
const ALONE = 'cach-deo-lens-lan-dau';

const page = (slug: string) => ArticlePage({ params: Promise.resolve({ locale: 'vi', slug }) });

const at = (slug: string, viewport: 'desktop' | 'mobile', related: typeof DRAWN): Story => ({
  globals: { viewport: { value: viewport } },
  loaders: [async () => {
    const spy = spyOn(editorial, 'listRelatedArticles').mockResolvedValue(related);
    try {
      return { page: await page(slug) };
    } finally {
      spy.mockRestore();
    }
  }],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas, canvasElement }) => {
    const phone = viewport === 'mobile';
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveStyle({ fontSize: phone ? '20px' : '48px', textWrap: 'wrap', color: 'rgb(26, 26, 26)' });
    await expect(canvas.getByRole('link', { name: 'Kiến thức' })).toHaveStyle({ color: 'rgb(153, 153, 153)' });
    await expect(canvas.getByRole('link', { current: 'page' })).toHaveStyle({ color: 'rgb(26, 26, 26)' });
    const line = canvasElement.querySelector('header p');
    await expect(line).toHaveStyle({ fontSize: phone ? '12px' : '14px', color: 'rgb(153, 153, 153)' });
    // The picture under the title; the drawn Article's text has two more, and a subheading.
    const pictures = canvasElement.querySelectorAll('[class*="max-w-200"] img');
    await expect(pictures).toHaveLength(slug === BLOCKS ? 3 : 1);
    await expect(canvasElement.querySelectorAll('article h2')).toHaveLength(slug === BLOCKS ? 1 : 0);
    for (const picture of pictures) {
      await expect(picture).toHaveStyle(phone ? { width: '343px', height: '220px', borderRadius: '16px' } : { width: '800px', height: '440px', borderRadius: '24px' });
    }

    const heading = canvas.queryByRole('heading', { name: 'Bài viết liên quan' });
    if (related.length === 0) {
      await expect(heading).not.toBeInTheDocument();
      return;
    }
    await expect(heading).toHaveStyle({ fontSize: phone ? '20px' : '48px' });
    // Cards on desktop, rows on a phone, never both: the hidden list is out of the accessibility tree.
    const links = canvas.getAllByRole('link').slice(-3);
    await expect(canvas.getAllByRole('list')).toHaveLength(2);
    await expect(links.map((a) => a.getAttribute('href'))).toEqual(related.map((a) => `/vi/articles/${a.slug}`));
    for (const link of links) {
      if (phone) await expect(link).toHaveTextContent(/ · \d+ phút đọc · /);
      else await expect(link).toHaveStyle({ borderTopLeftRadius: '20px', borderTopColor: 'rgb(229, 229, 229)' });
    }
  },
});

/**
 * Where an Article on the Knowledge list or in Search opens: the whole Article to read, then where to read on.
 * @summary An Article on desktop: title, reading time and date, picture, text with a subheading and pictures, three related cards (1091:1424).
 */
export const RelatedDesktop: Story = at(BLOCKS, 'desktop', DRAWN);
/**
 * The same page on a phone, for its tighter column and for what a phone draws otherwise.
 * @summary The same Article on a phone, its related Articles as rows (1141:12746).
 */
export const RelatedMobile: Story = at(BLOCKS, 'mobile', DRAWN);
/**
 * When the read relates nothing to an Article, the section is left out whole, its heading too.
 * @summary An Article with none related on desktop: the page ends on the text.
 */
export const NoRelatedDesktop: Story = at(ALONE, 'desktop', []);
/**
 * The same on a phone: the page ends on the text's own bottom room.
 * @summary An Article with none related on a phone.
 */
export const NoRelatedMobile: Story = at(ALONE, 'mobile', []);

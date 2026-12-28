import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { articles } from '@/content/mock';
import { FEATURED_SLUG } from '@/lib/api/resources/editorial/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { LeadArticle } from './lead-article';

const drawn = articles.find((a) => a.slug === FEATURED_SLUG);
if (!drawn) throw new Error(`no mock Article ${FEATURED_SLUG}`);
const dict = getDictionary('vi');

/** The featured Article that opens the Knowledge list (`1088:1459`, `1141:12558`). */
const meta = {
  title: 'Knowledge/LeadArticle',
  component: LeadArticle,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  args: { article: drawn, locale: 'vi', dict },
} satisfies Meta<typeof LeadArticle>;
export default meta;
type Story = StoryObj<typeof meta>;

const play = (phone: boolean): Story['play'] => async ({ canvas, canvasElement }) => {
  // Two links a screen reader meets, the title and the button; the picture's is out of its way.
  await expect(canvas.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')]))
    .toEqual([drawn.title.vi, dict.articles.readNow].map((text) => [text, `/vi/articles/${FEATURED_SLUG}`]));
  await expect(canvasElement.querySelector('img')!.parentElement)
    .toHaveStyle(phone ? { width: '343px', height: '210px', borderRadius: '16px' } : { width: '680px', height: '420px', borderRadius: '24px' });
  await expect(canvas.getByText(/ · Nổi bật$/)).toHaveStyle({ color: 'rgb(153, 126, 79)', textTransform: 'uppercase', fontSize: phone ? '12px' : '14px' });
  await expect(canvas.getByRole('heading', { level: 2 })).toHaveStyle({ fontSize: phone ? '20px' : '32px', textWrap: 'wrap' });
  await expect(canvas.getByText(drawn.excerpt.vi)).toHaveStyle({ color: 'rgb(89, 89, 89)', fontSize: phone ? '14px' : '16px' });
  await expect(canvas.getByRole('link', { name: dict.articles.readNow }))
    .toHaveStyle({ height: phone ? '36px' : '52px', fontSize: phone ? '14px' : '18px', backgroundColor: 'rgb(153, 126, 79)' });
};

/**
 * On desktop: the picture beside the text, in the 1,200px the page leaves it.
 * @summary The Lead Article on desktop.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  decorators: [(Story) => <div className="w-300"><Story /></div>],
  play: play(false),
};
/**
 * On a phone: the picture over the text, and a smaller button with no arrow.
 * @summary The Lead Article on a phone.
 */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>],
  play: play(true),
};

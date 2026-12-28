import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { articles } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ArticleCard } from './article-card';

const drawn = articles.find((a) => a.slug === 'savage-gray-hay-slayed-gray');
if (!drawn) throw new Error('no mock Article savage-gray-hay-slayed-gray');

/** The kit's Article card, which the Search results and the Knowledge list draw the same (`1336:33405`, `1090:1435`; phone `1351:24038`). */
const meta = {
  title: 'Commerce/ArticleCard',
  component: ArticleCard,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { article: drawn, locale: 'vi', readingTime: getDictionary('vi').articles.readingTime },
} satisfies Meta<typeof ArticleCard>;
export default meta;
type Story = StoryObj<typeof meta>;

const opensTheArticle: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('link')).toHaveAttribute('href', `/vi/articles/${drawn.slug}`);
};
const coloured: Story['play'] = async ({ canvas }) => {
  const words = canvas.getAllByText('Gray', { selector: 'mark' });
  await expect(words).toHaveLength(2);
  for (const word of words) await expect(word).toHaveStyle({ color: 'rgb(153, 126, 79)', backgroundColor: 'rgba(0, 0, 0, 0)' });
};

const desktop = { globals: { viewport: { value: 'desktop' } }, decorators: [(Story) => <div className="w-[437px]"><Story /></div>] } satisfies Partial<Story>;
const mobile = { globals: { viewport: { value: 'mobile' } }, decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>] } satisfies Partial<Story>;

/**
 * Anywhere Articles are listed without a Search behind them: the title is one colour.
 * @summary The card in a desktop list, 437 wide.
 */
export const Desktop: Story = { ...desktop, play: opensTheArticle };
/**
 * The same card one to a row on a phone, with the tighter padding and the smaller title.
 * @summary The card in a phone's list, 343 wide.
 */
export const Mobile: Story = { ...mobile, play: opensTheArticle };
/**
 * In Search results: pass the typed words and each is coloured in the title, every time it appears.
 * @summary A desktop result for "gray", both "Gray" of the title in gold.
 */
export const FoundDesktop: Story = { ...desktop, args: { words: 'gray' }, play: coloured };
/**
 * The same result on a phone.
 * @summary A phone's result for "gray", both "Gray" of the title in gold.
 */
export const FoundMobile: Story = { ...mobile, args: { words: 'gray' }, play: coloured };

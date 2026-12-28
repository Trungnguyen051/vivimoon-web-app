import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ArticleRow } from './article-row';

const [article] = (await mockSearch.getSuggestions({ q: 'gray', locale: 'vi' })).articles;

/** The search panel's Article row (`1334:33717` on desktop, `1350:23761` on a phone): one drawing, as wide as its column. */
const meta = {
  title: 'Search/ArticleRow',
  component: ArticleRow,
  args: { article, locale: 'vi', dict: getDictionary('vi') },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link')).toHaveAttribute('href', `/vi/articles/${article.slug}`);
    // The title is not coloured, whatever was typed (`1334:33717`).
    await expect(canvas.getByText(article.title.vi)).toHaveStyle({ color: 'rgb(26, 26, 26)' });
    await expect(canvas.getByText(/^Bài viết · \d+ phút đọc$/)).toHaveStyle({ color: 'rgb(153, 153, 153)' });
  },
} satisfies Meta<typeof ArticleRow>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Under "Bài viết" while typing; a long title takes two lines.
 * @summary An Article suggested in the desktop panel's column.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, decorators: [(Story) => <div className="w-118"><Story /></div>] };
/**
 * The same row in a phone's narrower column.
 * @summary An Article suggested on a phone.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>] };

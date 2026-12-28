import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getRouter } from '@storybook/nextjs-vite/navigation.mock';
import { expect, screen, waitFor } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ArticleSort } from './article-sort';

const dict = getDictionary('vi');

/** The order select beside a phone's "Bài viết mới nhất" (`1141:12651`). No desktop story: desktop draws no sort. */
const meta = {
  title: 'Knowledge/ArticleSort',
  component: ArticleSort,
  parameters: { nextjs: { appDirectory: true } },
  globals: { viewport: { value: 'mobile' } },
  /** The width a phone's 16px gutters leave. */
  decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>],
  args: { sort: 'newest', hrefs: { newest: '/vi/articles', oldest: '/vi/articles?sort=oldest' }, dict },
} satisfies Meta<typeof ArticleSort>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * At rest: the order the list is in, in the small grey text of the frame.
 * @summary "Mới nhất" with its arrow.
 */
export const Mobile: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('combobox', { name: dict.articles.sortLabel });
    await expect(trigger).toHaveTextContent('Mới nhất');
    await expect(trigger).toHaveStyle({ color: 'rgb(89, 89, 89)', fontSize: '12px', height: '16px', gap: '4px', borderBottomWidth: '0px' });
    await expect(trigger.querySelector('svg')).toHaveStyle({ width: '14px', height: '14px' });
    // A finger may land above or below the drawn text.
    const { left, top, bottom } = trigger.getBoundingClientRect();
    for (const y of [top - 8, bottom + 8]) await expect(document.elementFromPoint(left + 4, y)).toBe(trigger);
  },
};
/**
 * Opened, then the other order picked: the list opens in it, where the reader is.
 * @summary Picking "Cũ nhất".
 */
export const PickOldestMobile: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: dict.articles.sortLabel }));
    await expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual(['Mới nhất', 'Cũ nhất']);
    await userEvent.click(screen.getByRole('option', { name: 'Cũ nhất' }));
    await expect(getRouter().push).toHaveBeenCalledWith('/vi/articles?sort=oldest', { scroll: false });
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { KeywordRow } from './keyword-row';

const dict = getDictionary('vi');

/** The search panel's keyword suggestion (`1334:33677` on desktop, `1350:23727` on a phone): one drawing, as wide as its column. */
const meta = {
  title: 'Search/KeywordRow',
  component: KeywordRow,
  args: { keyword: 'savage gray', locale: 'vi', dict, onFill: fn() },
  parameters: { nextjs: { appDirectory: true } },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('link', { name: 'savage gray' })).toHaveAttribute('href', '/vi/search?q=savage+gray');
    const arrow = canvas.getByRole('button', { name: fill(dict.search.panel.fill, { q: 'savage gray' }) });
    await expect(arrow).toHaveStyle({ color: 'rgb(153, 153, 153)' });
    await userEvent.click(arrow);
    await expect(args.onFill).toHaveBeenCalledWith('savage gray');
    // Leaves the picture without a focus ring.
    arrow.blur();
  },
} satisfies Meta<typeof KeywordRow>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Under "Gợi ý từ khoá" while typing: the words search, the arrow only fills the field.
 * @summary A keyword suggestion in the desktop panel's column.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, decorators: [(Story) => <div className="w-80"><Story /></div>] };
/**
 * The first thing under the field on a phone, with no heading above.
 * @summary A keyword suggestion on a phone.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>] };

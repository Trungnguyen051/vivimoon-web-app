import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { SwipeRow } from './swipe-row';

const CARDS = ['Thường', 'Vilenser', 'Vip Vilenser', 'SVip Vilenser'];
const card = 'flex h-30 w-60 shrink-0 snap-start items-center justify-center rounded-[16px] bg-primary-1 text-body-14';

/**
 * A row wider than the screen, under the page's gutter. The cards here are plain boxes; the real ones are lens cards, tiles
 * and tier cards.
 *
 * @summary The sideways-scrolling row on a phone: plain, with its bar, and named for the keyboard.
 */
const meta = {
  title: 'Commerce/SwipeRow',
  component: SwipeRow,
  globals: { viewport: { value: 'mobile' } },
  args: { className: 'gap-3', children: CARDS.map((name) => <div key={name} className={card}>{name}</div>) },
  /** `-mx-2` leaves the page's own 16px gutter, which the row bleeds over. */
  decorators: [(Story) => <div className="-mx-2"><Story /></div>],
} satisfies Meta<typeof SwipeRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use when every card is a link: Tab goes through the cards and scrolls the row with it. */
export const LinkedCards: Story = {
  args: { children: CARDS.map((name) => <a key={name} href="#card" className={card}>{name}</a>) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('group')).not.toBeInTheDocument();
    await expect(canvas.getAllByRole('link')).toHaveLength(CARDS.length);
  },
};

/** @summary Use `label` when no card holds a link or button: the row itself takes focus, and the arrow keys scroll it. */
export const NamedRow: Story = {
  args: { label: 'Tất cả hạng thẻ' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('group', { name: 'Tất cả hạng thẻ' })).toHaveFocus();
  },
};

/** @summary Use `progress` for the drawn bar under the row on a phone (`1157:42065`). */
export const WithProgress: Story = {
  args: { label: 'Tất cả hạng thẻ', progress: true },
};

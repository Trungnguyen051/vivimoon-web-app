import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { SwipeRow } from './swipe-row';

const CARDS = ['Thường', 'Vilenser', 'Vip Vilenser', 'SVip Vilenser'];
const card = 'flex h-30 w-60 shrink-0 snap-start items-center justify-center rounded-2xl bg-primary-1 text-body-14';

/**
 * A row wider than the screen, under the page's gutter. The cards here are plain boxes; the real ones are lens cards, tiles
 * and tier cards.
 *
 * @summary The sideways-scrolling row plain, with its phone bar, and named for the keyboard.
 */
const meta = {
  title: 'Commerce/SwipeRow',
  component: SwipeRow,
  args: { className: 'gap-3', children: CARDS.map((name) => <div key={name} className={card}>{name}</div>) },
  /** The page's own gutter, 16px on a phone and 40px on desktop, which the row bleeds over. */
  decorators: [(Story) => <div className="-mx-2 md:mx-4"><Story /></div>],
} satisfies Meta<typeof SwipeRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use when every card is a link: Tab goes through the cards and scrolls the row with it. */
export const LinkedCards: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { children: CARDS.map((name) => <a key={name} href="#card" className={card}>{name}</a>) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('group')).not.toBeInTheDocument();
    await expect(canvas.getAllByRole('link')).toHaveLength(CARDS.length);
  },
};

/** @summary Use `label` when no card holds a link or button: the row itself takes focus, and the arrow keys scroll it. */
export const NamedRow: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { label: 'Tất cả hạng thành viên' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('group', { name: 'Tất cả hạng thành viên' })).toHaveFocus();
  },
};

/** @summary Use `progress` for the drawn bar under the row on a phone (`1157:42065`); it goes from `lg` up. */
export const WithProgress: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { label: 'Tất cả hạng thành viên', progress: true },
};

/** @summary Use for a row wider than the page at 1440: it bleeds over the 40px gutter and scrolls, with no bar. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { label: 'Tất cả hạng thành viên', progress: true, children: [...CARDS, ...CARDS].map((name, i) => <div key={i} className={card}>{name}</div>) },
  play: async ({ canvas }) => {
    const row = canvas.getByRole('group', { name: 'Tất cả hạng thành viên' });
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { restsAtStart } from '@/components/ui/carousel-play';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { MakeupTones } from './makeup-tones';

const dict = getDictionary('vi');
/** The mock read's tones, which every 6-month lens carries. */
const tones = products.find((p) => p.makeupTones)!.makeupTones!.map((t) => ({ id: t.id, title: t.title.vi, text: t.text.vi, image: t.image }));
const title = dict.pdp.tones.title;
const dot = (n: number) => fill(`${dict.common.goToSlide}: ${title}`, { n });

/** "Tông make up gợi ý" on the product page, fed by the mock read: desktop `1095:27698`, mobile `1129:2626`. */
const meta = {
  title: 'Commerce/MakeupTones',
  component: MakeupTones,
  /** The page's gutter: `-m-6` undoes the preview's padding, then the section bleeds out of `PageContainer`'s as on the page. */
  decorators: [(Story) => <div className="-m-6 px-4 py-10 md:px-10"><Story /></div>],
  args: {
    tones,
    title,
    note: dict.pdp.tones.note,
    labels: { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide, carousel: dict.common.carousel, slide: dict.common.slide },
  },
  play: async ({ canvas }) => {
    for (const tone of tones) await expect(canvas.getByRole('group', { name: tone.title })).toBeInTheDocument();
    await expect(canvas.getAllByText(dict.pdp.tones.note)).toHaveLength(tones.length);
  },
} satisfies Meta<typeof MakeupTones>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the desktop tones against `1095:27698`: 1000-wide cards, the picture rising over each card's top, arrows and dots that move along. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true'));
    await userEvent.click(canvas.getByRole('button', { name: `${dict.common.nextSlide}: ${title}` }));
    await expect(canvas.getByRole('button', { name: dot(2) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dot(1) }));
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await restsAtStart(canvas);
    // Focus off, so the shot is the frame's.
    (document.activeElement as HTMLElement).blur();
  },
};

/** @summary Use to check the phone tones against `1129:2626`: 311-wide cards, the picture on top, a row that swipes with no arrows or dots. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: `${dict.common.nextSlide}: ${title}` })).toBeNull();
    const row = canvas.getByRole('group', { name: tones[0].title }).parentElement!.parentElement!;
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
  },
};

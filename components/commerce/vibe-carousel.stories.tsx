import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { vibes } from '@/content/mock/products-home';
import { carouselLabels } from '@/lib/i18n/carousel-labels';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { VibeCarousel } from './vibe-carousel';

const dict = getDictionary('vi');
const title = dict.home.vibes.title;

/** "Đổi lens, đổi vibe" on Products Home, fed by the mock read: desktop `2788:70719`; no phone frame is drawn. */
const meta = {
  title: 'Commerce/VibeCarousel',
  component: VibeCarousel,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    title,
    labels: carouselLabels(dict.common),
    items: vibes.map(({ id, picture }) => ({ id, image: picture.src, alt: picture.alt.vi })),
  },
} satisfies Meta<typeof VibeCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

/** @summary Use to check the row at 1440 against `2788:70719`: it starts with only the arrow on, which moves it until the end. */
export const DefaultDesktop: Story = {
  ...at('desktop'),
  play: async ({ canvas, userEvent }) => {
    const previous = canvas.getByRole('button', { name: `${dict.common.previousSlide}: ${title}` });
    const next = canvas.getByRole('button', { name: `${dict.common.nextSlide}: ${title}` });
    await waitFor(() => expect(next).not.toHaveAttribute('aria-disabled'));
    await expect(previous).toHaveAttribute('aria-disabled', 'true');

    for (let i = 0; i < vibes.length && !next.hasAttribute('aria-disabled'); i++) await userEvent.click(next);
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    // At the end the last picture stands whole inside the page's gutter.
    const last = canvas.getAllByRole('group').at(-1)!;
    await waitFor(() => expect(Math.abs(last.getBoundingClientRect().right - (window.innerWidth - 40))).toBeLessThan(2));

    while (!previous.hasAttribute('aria-disabled')) await userEvent.click(previous);
    const first = canvas.getAllByRole('group')[0];
    await waitFor(() => expect(Math.abs(first.getBoundingClientRect().left - first.parentElement!.parentElement!.getBoundingClientRect().left)).toBeLessThan(1));
    previous.blur();
  },
};

/** @summary Use to check the row on a phone, where the title stands above it and a finger swipes it. */
export const DefaultMobile: Story = {
  ...at('mobile'),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    await expect(canvas.getAllByRole('group')).toHaveLength(vibes.length);
  },
};

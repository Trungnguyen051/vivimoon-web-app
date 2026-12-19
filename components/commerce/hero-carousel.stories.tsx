import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { heroSlides } from '@/content/mock/products-home';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { HeroCarousel } from './hero-carousel';

const dict = getDictionary('vi');

/** Products Home's hero, fed by the mock read's slides: desktop `1094:5677`, mobile in `1122:169`. */
const meta = {
  title: 'Commerce/HeroCarousel',
  component: HeroCarousel,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    labels: { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide },
    slides: heroSlides.map((s) => ({ id: s.id, image: s.picture.src, alt: s.picture.alt.vi, href: `/vi${s.href}` })),
  },
} satisfies Meta<typeof HeroCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const base: Story = {
  play: async ({ canvas, userEvent }) => {
    const first = heroSlides[0];
    await expect(canvas.getByRole('link', { name: first.picture.alt.vi })).toHaveAttribute('href', `/vi${first.href}`);
    await expect(canvas.getByRole('button', { name: `${dict.common.goToSlide} 1` })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.nextSlide }));
    await expect(canvas.getByRole('button', { name: `${dict.common.goToSlide} 2` })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: `${dict.common.goToSlide} 1` }));
    await expect(canvas.getByRole('button', { name: `${dict.common.goToSlide} 1` })).toHaveAttribute('aria-current', 'true');
  },
};

/** @summary The hero across the full 1440 width: 56px arrows at the sides and a long dot for the slide in view. */
export const DefaultDesktop: Story = { ...at('desktop'), ...base };
/** @summary The hero on a phone: the same slides at 2:1, with 32px arrows and small dots under a short shade. */
export const DefaultMobile: Story = { ...at('mobile'), ...base };

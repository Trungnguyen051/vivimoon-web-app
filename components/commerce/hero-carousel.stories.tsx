import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { heroSlides } from '@/content/mock/products-home';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { restsAtStart } from '@/components/ui/carousel-play';
import { HeroCarousel } from './hero-carousel';

const dict = getDictionary('vi');

/** Products Home's hero, fed by the mock read's slides: desktop `1094:5677`, mobile in `1122:169`. */
const meta = {
  title: 'Commerce/HeroCarousel',
  component: HeroCarousel,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    title: dict.home.hero.title,
    labels: { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide, carousel: dict.common.carousel, slide: dict.common.slide },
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
    await expect(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 1 }) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.nextSlide }));
    await expect(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 2 }) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 1 }) }));
    await expect(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 1 }) })).toHaveAttribute('aria-current', 'true');
    // The arrow keys move it too, and past the first slide comes the last.
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: heroSlides.length }) })).toHaveAttribute('aria-current', 'true');
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 1 }) })).toHaveAttribute('aria-current', 'true');
    (document.activeElement as HTMLElement).blur();
    await restsAtStart(canvas);
  },
};

/** @summary Use to check the desktop hero against `1094:5677`, and as the example of a Products Home campaign row at 1440. */
export const DefaultDesktop: Story = { ...at('desktop'), ...base };
/** @summary Use to check the hero on a phone, where the arrows and dots shrink, against the hero in `1122:169`. */
export const DefaultMobile: Story = { ...at('mobile'), ...base };

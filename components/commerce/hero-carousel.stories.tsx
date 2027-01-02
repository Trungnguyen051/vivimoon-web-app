import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { heroSlides } from '@/content/mock/products-home';
import { carouselLabels } from '@/lib/i18n/carousel-labels';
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
    labels: carouselLabels(dict.common),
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
    // From a campaign's link the arrow keys take the focus along: Enter opens the campaign in view.
    const links = canvas.getAllByRole('link');
    links[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(links[1]).toHaveFocus();
    // Past the first campaign comes the last.
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect(links.at(-1)).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(links[0]).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: dict.common.nextSlide }));
    await expect(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 2 }) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 1 }) }));
    await expect(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 1 }) })).toHaveAttribute('aria-current', 'true');
    await restsAtStart(canvas);
  },
};

/** @summary Use to check the desktop hero against `1094:5677`, and as the example of a Products Home campaign row at 1440. */
export const DefaultDesktop: Story = { ...at('desktop'), ...base };
/** @summary Use to check the hero on a phone, where the arrows and dots shrink, against the hero in `1122:169`. */
export const DefaultMobile: Story = {
  ...at('mobile'),
  ...base,
  // The test's Chromium shrinks the 2881px photo to a phone in one of two ways, sharp or soft, and the picture differed from run to run.
  // At 750px, twice the phone's width, it is drawn one way (26 of 26 runs; at 1440px it was not). The shop itself serves a phone a small copy.
  args: { slides: meta.args.slides.map((slide, i) => (i === 0 ? { ...slide, image: '/hero-eyessence-750.jpg' } : slide)) },
};

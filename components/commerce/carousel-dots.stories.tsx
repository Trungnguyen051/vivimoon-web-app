import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { CarouselDots } from './carousel-dots';

const dict = getDictionary('vi');

/**
 * The dots of Products Home's three carousels, each in its own drawing: the hero's over a photo
 * (`1094:5677`, `1122:169`), the featured lens's (`1094:6449`, `1122:282`) and VIVIMOON TV's (desktop only).
 */
const meta = {
  title: 'Commerce/CarouselDots',
  component: CarouselDots,
  args: { count: 4, selected: 1, onSelect: fn(), label: dict.common.goToSlide, tone: 'featured', className: 'gap-1 lg:gap-2' },
} satisfies Meta<typeof CarouselDots>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const hero: Story = {
  args: { tone: 'hero', className: 'gap-1.5 lg:gap-2' },
  decorators: [(Story) => <div className="inline-flex bg-neutral-1 p-4"><Story /></div>],
};

/** @summary Use to check the hero's white dots over a photo at 1440 against `1094:5677`. */
export const HeroDesktop: Story = { ...at('desktop'), ...hero };
/** @summary Use to check the hero's smaller dots on a phone against `1122:169`. */
export const HeroMobile: Story = { ...at('mobile'), ...hero };

/** @summary Use to check the featured lens dots at 1440 against `1094:6449`. */
export const FeaturedDesktop: Story = { ...at('desktop') };
/** @summary Use to see the selected dot marked current and a click reporting its slide's index. */
export const SelectsSlide: Story = {
  ...at('desktop'),
  tags: ['!manifest'],
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 2 }) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n: 4 }) }));
    await expect(args.onSelect).toHaveBeenCalledWith(3);
  },
};
/** @summary Use to check the featured lens's smaller dots on a phone against `1122:282`; a press just over or under a dot is still that dot's. */
export const FeaturedMobile: Story = {
  ...at('mobile'),
  play: async ({ canvas }) => {
    for (const el of canvas.getAllByRole('button')) {
      const { left, width, top, height } = el.getBoundingClientRect();
      for (const dy of [-11, 11]) await expect(document.elementFromPoint(left + width / 2, top + height / 2 + dy)).toBe(el);
    }
  },
};

/** @summary Use to check VIVIMOON TV's dots, drawn between its arrows at 1440 only (a phone swipes). */
export const TvDesktop: Story = { ...at('desktop'), args: { tone: 'tv', className: 'gap-2' } };

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { featuredLenses } from '@/content/mock/products-home';
import { products } from '@/content/mock';
import { carouselLabels } from '@/lib/i18n/carousel-labels';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { restsAtStart } from '@/components/ui/carousel-play';
import { FeaturedLensCarousel } from './featured-lens-carousel';

const dict = getDictionary('vi');

/** The mock read's featured lenses, each with its product as the read fills it in. */
const slides = featuredLenses.map(({ productId, ...lens }) => {
  const product = products.find((p) => p.id === productId)!;
  return {
    id: product.id, eyebrow: lens.eyebrow.vi, name: product.name, text: lens.text.vi, image: lens.image,
    lensImage: lens.lensImage,
    specs: lens.specs.map((s) => ({ label: s.label.vi, value: s.value })),
    href: `/vi/product/${product.slug}`,
  };
});

/** Products Home's "Sản phẩm mới", fed by the mock read: desktop `1094:6449`, mobile `1122:282`. */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/FeaturedLensCarousel',
  component: FeaturedLensCarousel,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    title: dict.home.featured.title,
    labels: carouselLabels(dict.common),
    ctaLabel: dict.home.featured.cta,
    slides,
  },
} satisfies Meta<typeof FeaturedLensCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });
type PlayContext = Parameters<NonNullable<Story['play']>>[0];
/** Every slide draws the dots: the one to press is in the slide in view. */
const dot = (canvas: PlayContext['canvas'], n: number) =>
  canvas.getAllByRole('button', { name: fill(dict.common.goToSlide, { n }) }).find((el) => !el.closest('[inert]'))!;

/** The keyboard reaches the lens in view and no other, and stays on the same control as the arrow keys change the lens. */
const keysMoveTheLens = async ({ canvas, userEvent }: Pick<PlayContext, 'canvas' | 'userEvent'>) => {
  const links = canvas.getAllByRole('link', { name: dict.home.featured.cta });
  for (const link of links.slice(1)) {
    link.focus();
    await expect(link).not.toHaveFocus();
  }
  links[0].focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect(links[1]).toHaveFocus();
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  await expect(links.at(-1)).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect(links[0]).toHaveFocus();
  dot(canvas, 2).focus();
  await userEvent.keyboard('{Enter}');
  await expect(links[1].closest('[role="group"]')).toContainElement(document.activeElement as HTMLElement);
  await expect(dot(canvas, 2)).toHaveFocus();
  await userEvent.keyboard('{ArrowLeft}');
};

/** @summary Use to check the desktop section against `1094:6449`: the arrows and the arrow keys move between lenses, the dots and the focus follow. */
export const DefaultDesktop: Story = {
  ...at('desktop'),
  play: async ({ canvas, canvasElement, userEvent }) => {
    // Checked here because the baseline misses both faults: square bottom corners and faint leaves differ too little from the background.
    await expect(canvasElement.querySelector('img[src*="featured-key-visual"]')!.parentElement).toHaveStyle({ borderRadius: '220px 220px 16px 16px' });
    await expect(canvasElement.querySelector('img[src*="featured-leaves"]')).toHaveStyle({ opacity: '1' });
    await expect(dot(canvas, 1)).toHaveAttribute('aria-current', 'true');
    await keysMoveTheLens({ canvas, userEvent });
    await userEvent.click(canvas.getByRole('button', { name: dict.common.nextSlide }));
    await expect(dot(canvas, 2)).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.previousSlide }));
    await expect(dot(canvas, 1)).toHaveAttribute('aria-current', 'true');
    await expect(canvas.getAllByRole('link', { name: dict.home.featured.cta })[0]).toHaveAttribute('href', slides[0].href);
    for (const name of [dict.common.previousSlide, dict.common.nextSlide]) {
      await expect(canvas.getByRole('button', { name })).toHaveStyle({ color: 'rgb(107, 79, 29)' });
    }
    await restsAtStart(canvas);
  },
};

/** @summary Use to check the phone section against `1122:282`: no arrows, the dots move between lenses. */
export const DefaultMobile: Story = {
  ...at('mobile'),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.queryByRole('button', { name: dict.common.nextSlide })).toBeNull();
    await expect(canvasElement.querySelector('img[src*="featured-leaves"]')).toHaveStyle({ opacity: '0.34' });
    await userEvent.click(dot(canvas, 2));
    await expect(dot(canvas, 2)).toHaveAttribute('aria-current', 'true');
    await userEvent.click(dot(canvas, 1));
    await expect(dot(canvas, 1)).toHaveAttribute('aria-current', 'true');
    // The focus went along to the new slide's dot, with a ring that a real tap does not draw.
    (document.activeElement as HTMLElement).blur();
    await restsAtStart(canvas);
  },
};

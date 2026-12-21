import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { featuredLenses } from '@/content/mock/products-home';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cardImage } from '@/lib/products/plp-card';
import { FeaturedLensCarousel } from './featured-lens-carousel';

const dict = getDictionary('vi');

/** The mock read's featured lenses, each with its product as the read fills it in. */
const slides = featuredLenses.map(({ productId, ...lens }) => {
  const product = products.find((p) => p.id === productId)!;
  return {
    id: product.id, eyebrow: lens.eyebrow.vi, name: product.name, text: lens.text.vi, image: lens.image,
    lensImage: cardImage(product, 'eye'),
    specs: lens.specs.map((s) => ({ label: s.label.vi, value: s.value })),
    href: `/vi/product/${product.slug}`,
  };
});

/** Products Home's "Sản phẩm mới", fed by the mock read: desktop `1094:6449`, mobile `1122:282`. */
const meta = {
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  title: 'Commerce/FeaturedLensCarousel',
  component: FeaturedLensCarousel,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    title: dict.home.featured.title,
    labels: { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide },
    ctaLabel: dict.home.featured.cta,
    slides,
  },
} satisfies Meta<typeof FeaturedLensCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });
const dot = (n: number) => fill(dict.common.goToSlide, { n });

/**
 * Back on the first lens, and its slide done moving, so the shot holds still. Embla eases out over
 * a long sub-pixel tail, and a shot inside it draws every glyph a fraction off: wait for 0, not < 1px.
 */
const backAtFirst = async (canvasElement: HTMLElement) => {
  const first = canvasElement.querySelector('[aria-roledescription="slide"]')!;
  const viewport = first.parentElement!.parentElement!;
  const offset = () => Math.abs(first.getBoundingClientRect().left - viewport.getBoundingClientRect().left);
  await waitFor(() => expect(offset()).toBeLessThan(0.01), { timeout: 3000 });
};

/** @summary Use to check the desktop section against `1094:6449`: the arrows move between lenses, the dots follow. */
export const DefaultDesktop: Story = {
  ...at('desktop'),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.nextSlide }));
    await expect(canvas.getByRole('button', { name: dot(2) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.previousSlide }));
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await expect(canvas.getAllByRole('link', { name: dict.home.featured.cta })[0]).toHaveAttribute('href', slides[0].href);
    await backAtFirst(canvasElement);
  },
};

/** @summary Use to check the phone section against `1122:282`: no arrows, the dots move between lenses. */
export const DefaultMobile: Story = {
  ...at('mobile'),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.queryByRole('button', { name: dict.common.nextSlide })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: dot(2) }));
    await expect(canvas.getByRole('button', { name: dot(2) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dot(1) }));
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await backAtFirst(canvasElement);
  },
};

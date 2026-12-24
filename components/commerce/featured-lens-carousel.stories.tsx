import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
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
/** One row of dots serves every slide: `getByRole` fails on a second. */
const dot = (canvas: PlayContext['canvas'], n: number) => canvas.getByRole('button', { name: fill(dict.common.goToSlide, { n }) });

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
    // The pressed dot keeps the focus, with a ring that a real tap does not draw.
    (document.activeElement as HTMLElement).blur();
    await restsAtStart(canvas);
  },
};

/** One short lens between two long ones: the tallest text sets where the button and the dots stand. */
const unevenSlides = [
  slides[1],
  { ...slides[0], id: 'long', name: 'Lens Sakura Hồng Đào Ánh Nhũ Một Ngày', text: `${slides[0].text} ${slides[1].text} ${slides[0].text}` },
  { ...slides[0], id: 'short', name: 'Aqua', text: 'Trong suốt, đeo một ngày.' },
];

/** How wide the band is, 22px high around a dot's middle, where a press lands on that dot and no other. */
const ownArea = (el: HTMLElement) => {
  const { left, width, top, height } = el.getBoundingClientRect();
  const hit = (dx: number) => [-11, 0, 11].every((dy) => document.elementFromPoint(left + width / 2 + dx, top + height / 2 + dy) === el);
  return Array.from({ length: 81 }, (_, i) => i - 40).filter(hit).length;
};

/** The dots are one row outside the slides, still on every frame of each move, clear of every slide's button, and easy to press. */
const dotsStandStill: Story['play'] = async ({ canvas, userEvent }) => {
  const dots = unevenSlides.map((_, i) => dot(canvas, i + 1));
  const row = dots[0].parentElement!;
  await expect(row.closest('[role="group"]')).toBeNull();
  const slidesRow = canvas.getAllByRole('group')[0].parentElement!;
  // A long name or text wraps in its slide; it does not widen it past the window.
  for (const slide of canvas.getAllByRole('group')) await expect(slide.offsetWidth).toBe(slidesRow.parentElement!.clientWidth);
  const place = () => { const { x, y } = row.getBoundingClientRect(); return `${Math.round(x)},${Math.round(y)}`; };
  const start = place();

  for (const n of [2, 3, 1]) {
    const places = new Set<string>();
    const slidePlaces = new Set<string>();
    await userEvent.click(dots[n - 1]);
    await waitFor(() => {
      places.add(place());
      slidePlaces.add(slidesRow.style.transform);
      expect(slidePlaces.size).toBeGreaterThan(5);
    }, { interval: 16, timeout: 5000 });
    await expect([...places]).toEqual([start]);
    await expect(dots[n - 1]).toHaveAttribute('aria-current', 'true');
    await expect(dots[n - 1]).toHaveFocus();
    await expect(dot(canvas, n)).toBe(dots[n - 1]);
    // The dots to go to each have 24 by 24 of their own, whichever is selected.
    await waitFor(() => dots.filter((d) => d !== dots[n - 1]).forEach((d) => expect(ownArea(d)).toBeGreaterThanOrEqual(24)));
  }

  for (const link of canvas.getAllByRole('link', { name: dict.home.featured.cta })) {
    await expect(link.getBoundingClientRect().bottom).toBeLessThan(row.getBoundingClientRect().top);
  }
  dots[0].blur();
  await restsAtStart(canvas);
};

/** @summary Use to check that names and texts of different lengths neither move the dots nor run into them at 1440. */
export const UnevenTextsDesktop: Story = { ...at('desktop'), args: { slides: unevenSlides }, play: dotsStandStill };

/** @summary Use to check that names and texts of different lengths neither move the dots nor run into them on a phone. */
export const UnevenTextsMobile: Story = { ...at('mobile'), args: { slides: unevenSlides }, play: dotsStandStill };

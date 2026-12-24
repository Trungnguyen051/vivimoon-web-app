import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent } from 'storybook/test';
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

/** A long lens between two shorter ones: the tallest text sets where the button and the dots stand. */
const unevenSlides = [
  slides[1],
  { ...slides[0], id: 'long', name: 'Lens Sakura Hồng Đào Ánh Nhũ Một Ngày', text: `${slides[0].text} ${slides[1].text} ${slides[0].text}` },
  { ...slides[0], id: 'short', name: 'Aqua', text: 'Trong suốt, đeo một ngày.' },
];

const nextFrame = () => new Promise(requestAnimationFrame);

/** How wide the band is, 24px high around a dot's middle, where a press lands on that dot and no other. */
const ownArea = (el: HTMLElement) => {
  const { left, width, top, height } = el.getBoundingClientRect();
  const hit = (dx: number) => [-11.5, 0, 11.5].every((dy) => document.elementFromPoint(left + width / 2 + dx, top + height / 2 + dy) === el);
  return Array.from({ length: 81 }, (_, i) => i - 40).filter(hit).length;
};

/** The dots are one row outside the slides, in one place on every frame of a move of each kind, clear of every slide's button, and easy to press. */
const dotsStandStill: Story['play'] = async ({ canvas, userEvent }) => {
  await document.fonts.ready;
  const dots = unevenSlides.map((_, i) => dot(canvas, i + 1));
  const row = dots[0].parentElement!;
  await expect(row.closest('[role="group"]')).toBeNull();
  const slidesRow = canvas.getAllByRole('group')[0].parentElement!;
  const view = slidesRow.parentElement!;
  // A long name or text wraps in its slide; it does not widen it past the window.
  for (const slide of canvas.getAllByRole('group')) await expect(slide.offsetWidth).toBe(view.clientWidth);

  const press = (n: number) => () => userEvent.click(dots[n - 1]);
  const swipe = async () => {
    const { left, top, width } = view.getBoundingClientRect();
    const at = (part: number) => ({ clientX: left + width * part, clientY: top + 100, button: 0 });
    await fireEvent.mouseDown(view, at(0.8));
    for (const part of [0.6, 0.4, 0.2]) { await fireEvent.mouseMove(document, at(part)); await nextFrame(); }
    await fireEvent.mouseUp(document, at(0.2));
  };
  const quickly = async () => { for (const n of [2, 3, 1, 3]) { dots[n - 1].click(); for (let i = 0; i < 4; i++) await nextFrame(); } };
  const arrow = canvas.queryByRole('button', { name: dict.common.nextSlide });
  // The row's own width does not squeeze the long mark: 44px on desktop, 40 on a phone.
  await expect(dots[0].getBoundingClientRect().width).toBe(arrow ? 44 : 40);
  // Each move, and the lens it ends on. The key is pressed on the dot that the press before it left focused.
  const moves: [string, () => Promise<void>, number][] = [
    ['dot', press(2), 2], ['key', () => userEvent.keyboard('{ArrowRight}'), 3], ['swipe', swipe, 1],
    ...(arrow ? [['arrow', () => userEvent.click(arrow), 2] as [string, () => Promise<void>, number]] : []),
    ['quick presses', quickly, 3], ['dot back', press(1), 1],
  ];

  // The test runner turns every transition off (`.storybook/vitest.setup.ts`); the dots' own is part of what must not move the row.
  for (const d of dots) d.style.setProperty('transition', 'all var(--transition-duration-base) var(--ease-out)', 'important');
  const place = () => { const { x, y } = row.getBoundingClientRect(); return `${x.toFixed(1)},${y.toFixed(1)}`; };
  const start = place();
  for (const [name, move, end] of moves) {
    const places = new Set<string>();
    const slidePlaces = new Set<string>();
    let still = 0;
    const done = move();
    // Every frame until the slides have moved and then stood for 10.
    for (let frame = 0; frame < 300 && still < 10; frame++) {
      await nextFrame();
      places.add(place());
      still = slidePlaces.has(slidesRow.style.transform) && slidePlaces.size > 5 ? still + 1 : 0;
      slidePlaces.add(slidesRow.style.transform);
    }
    await done;
    await expect({ name, places: [...places], moved: slidePlaces.size > 5 }).toEqual({ name, places: [start], moved: true });
    await expect(dot(canvas, end)).toBe(dots[end - 1]);
    await expect(dots[end - 1]).toHaveAttribute('aria-current', 'true');
    if (name.startsWith('dot')) await expect(dots[end - 1]).toHaveFocus();
    // Each dot to go to has its own 24 by 24.
    for (const d of dots) if (d !== dots[end - 1]) await expect(ownArea(d)).toBeGreaterThanOrEqual(24);
  }

  for (const link of canvas.getAllByRole('link', { name: dict.home.featured.cta })) {
    await expect(link.getBoundingClientRect().bottom).toBeLessThan(row.getBoundingClientRect().top);
  }
  for (const d of dots) d.style.removeProperty('transition');
  dots[0].blur();
  await restsAtStart(canvas);
};

/** @summary Use to check that names and texts of different lengths neither move the dots nor run into them at 1440. */
export const UnevenTextsDesktop: Story = { ...at('desktop'), tags: ['!manifest'], args: { slides: unevenSlides }, play: dotsStandStill };

/** @summary Use to check that names and texts of different lengths neither move the dots nor run into them on a phone. */
export const UnevenTextsMobile: Story = { ...at('mobile'), tags: ['!manifest'], args: { slides: unevenSlides }, play: dotsStandStill };

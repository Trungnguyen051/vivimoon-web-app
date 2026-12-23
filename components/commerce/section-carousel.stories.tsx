import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import Image from 'next/image';
import { expect, fireEvent, waitFor } from 'storybook/test';
import { restsAtStart } from '@/components/ui/carousel-play';
import { CarouselItem } from '@/components/ui/carousel';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { SectionCarousel } from './section-carousel';

const dict = getDictionary('vi');
const t = dict.pdp.photos;
const labels = { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide, carousel: dict.common.carousel, slide: dict.common.slide };
const dot = (n: number) => fill(`${dict.common.goToSlide}: ${t.title}`, { n });
/** The buyers' photos as plain items: the carousel sizes nothing, each item sizes itself. */
const photos = products.find((p) => p.buyerPhotos)!.buyerPhotos!;
const items = (count: number) => photos.slice(0, count).map((photo, i) => (
  <CarouselItem key={photo.id} aria-label={`${i + 1}/${count}`} className="relative size-50 overflow-hidden rounded-xl bg-neutral-4 lg:size-100 lg:rounded-2xl">
    <Image src={photo.image} alt={fill(t.photo, { n: i + 1 })} fill className="object-cover" sizes="(min-width: 1024px) 400px, 200px" />
  </CarouselItem>
));

/** The shell of the product page's tones, photos and videos sections, drawn here with the buyers' photos: desktop `1097:30402`, mobile `1129:4114`. The members' testimonials use it with the arrows by the heading (`1007:3105`). */
const meta = {
  title: 'Commerce/SectionCarousel',
  component: SectionCarousel,
  /** The page's gutter: `-m-6` undoes the preview's padding, then the row bleeds out of `PageContainer`'s as on the page. */
  decorators: [(Story) => <div className="-m-6 px-4 py-10 md:px-10"><Story /></div>],
  args: { title: t.title, subtitle: t.subtitle, labels, rowClassName: 'gap-2', children: items(photos.length) },
} satisfies Meta<typeof SectionCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the desktop carousel against `1097:30402`: the heading and line over the row, arrows and dots under it that move along. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true'));
    await expect(canvas.getByRole('region', { name: t.title })).toHaveAttribute('aria-roledescription', dict.common.carousel);
    for (const slide of canvas.getAllByRole('group')) await expect(slide).toHaveAttribute('aria-roledescription', dict.common.slide);
    const previous = canvas.getByRole('button', { name: `${labels.previous}: ${t.title}` });
    const next = canvas.getByRole('button', { name: `${labels.next}: ${t.title}` });
    // The row ends, so an arrow turns off at its end and keeps the focus that turned it off (#456).
    await expect(previous).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(next);
    await expect(canvas.getByRole('button', { name: dot(2) })).toHaveAttribute('aria-current', 'true');
    await expect(previous).not.toHaveAttribute('aria-disabled');
    for (const _ of photos) await userEvent.keyboard('{ArrowRight}');
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getAllByRole('button').at(-2)).toHaveAttribute('aria-current', 'true');
    await expect(next).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(next).not.toHaveAttribute('aria-disabled');
    // Back to the drawn state, focus off, so the shot is the frame's.
    await userEvent.click(canvas.getByRole('button', { name: dot(1) }));
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await restsAtStart(canvas);
    (document.activeElement as HTMLElement).blur();
  },
};

/** @summary Use to check the phone row against `1129:4114`: the items swipe under a finger, with no arrows or dots. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: `${labels.next}: ${t.title}` })).toBeNull();
    const row = canvas.getByRole('img', { name: fill(t.photo, { n: 1 }) }).parentElement!.parentElement!.parentElement!;
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    // The browser itself scrolls the row by the arrow keys: the row takes focus, and nothing cancels the key (#456).
    row.focus();
    await expect(row).toHaveFocus();
    await expect(fireEvent.keyDown(row, { key: 'ArrowRight' })).toBe(true);
    row.blur();
  },
};

/** @summary Use for `arrows="heading"` at 1440 (`1007:3105`): two round arrows by a 28px heading, and no dots. A phone never shows arrows. */
export const ArrowsByHeadingDesktop: Story = {
  args: { arrows: 'heading', subtitle: undefined },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent }) => {
    const first = canvas.getByRole('img', { name: fill(t.photo, { n: 1 }) });
    const start = first.getBoundingClientRect().left;
    await userEvent.click(await canvas.findByRole('button', { name: `${labels.next}: ${t.title}` }));
    // The slide takes about a second to come to rest.
    await waitFor(() => expect(first.getBoundingClientRect().left).toBeLessThan(start - 200), { timeout: 5000 });
    await userEvent.click(canvas.getByRole('button', { name: `${labels.previous}: ${t.title}` }));
    await waitFor(() => expect(Math.abs(first.getBoundingClientRect().left - start)).toBeLessThan(0.01), { timeout: 5000 });
    await expect(canvas.queryByRole('button', { name: dot(1) })).toBeNull();
    (document.activeElement as HTMLElement).blur();
  },
};

/** @summary Use to see that items which all fit on desktop get no arrows or dots, and a section with no line shows only its heading. */
export const AllFitDesktop: Story = {
  args: { subtitle: undefined, children: items(2) },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: t.title })).toBeVisible();
    await expect(canvas.queryByText(t.subtitle)).toBeNull();
    await expect(canvas.queryByRole('button', { name: `${labels.next}: ${t.title}` })).toBeNull();
  },
};

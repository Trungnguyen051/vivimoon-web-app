import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ClubMoments } from './club-moments';

const dict = getDictionary('vi');
const t = dict.loyaltyClub;
const { moments, testimonials } = await mockLoyalty.club();
const labels = { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide, carousel: dict.common.carousel, slide: dict.common.slide };
const arrow = (way: 'previous' | 'next') => `${labels[way]}: ${t.testimonials.title}`;

/**
 * The club's moments and its members' testimonials, from the club read: one cream band at 1440 (`1007:3088`), two sections at 375
 * (`1139:11961`, `1139:11978`). The mock sends the four drawn testimonials twice, so the row has more to show.
 *
 * @summary Moments and testimonials of the member club, at 1440 and 375.
 */
// The lead card's grey on gold is a drawn contrast fault axe cannot measure on a gradient: docs/reports/a11y-design-violations.md D12.
const meta = {
  title: 'Commerce/ClubMoments',
  component: ClubMoments,
  args: { moments, testimonials, locale: 'vi', dict: t, tierNames: dict.tiers, labels },
  /** `-m-6` undoes the preview's padding: the bands run edge to edge. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta<typeof ClubMoments>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use for both sections at 1440 (`1007:3088`): captions on the grey tiles, four testimonials across, the arrows by their heading. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const caption = canvas.getByText(moments[0].caption.vi);
    const tile = caption.parentElement!;
    await expect(getComputedStyle(tile.firstElementChild!).backgroundColor).toBe('rgb(204, 204, 204)');
    await expect(caption.getBoundingClientRect().bottom).toBeLessThan(tile.getBoundingClientRect().bottom);
    await expect(getComputedStyle(await canvas.findByRole('button', { name: arrow('previous') })).backgroundColor).toBe('rgb(255, 255, 255)');
    const next = canvas.getByRole('button', { name: arrow('next') });
    await expect(getComputedStyle(next).backgroundColor).toBe('rgb(17, 17, 17)');
    const first = canvasElement.querySelector('blockquote')!.parentElement!;
    const start = first.getBoundingClientRect().left;
    await userEvent.click(next);
    // The slide takes about a second to come to rest.
    await waitFor(() => expect(first.getBoundingClientRect().left).toBeLessThan(start - 300), { timeout: 5000 });
    // Back to the drawn state, focus off, so the shot is the frame's.
    await userEvent.click(canvas.getByRole('button', { name: arrow('previous') }));
    await waitFor(() => expect(Math.abs(first.getBoundingClientRect().left - start)).toBeLessThan(0.01), { timeout: 5000 });
    (document.activeElement as HTMLElement).blur();
  },
};

/** @summary Use for both sections on a phone (`1139:11961`, `1139:11978`): captions under the grey tiles, two rows to swipe, no arrows. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, canvasElement }) => {
    const caption = canvas.getByText(moments[0].caption.vi);
    const picture = caption.previousElementSibling!;
    await expect(getComputedStyle(picture).backgroundColor).toBe('rgb(229, 229, 229)');
    await expect(caption.getBoundingClientRect().top).toBeGreaterThan(picture.getBoundingClientRect().bottom);
    const quotes = canvasElement.querySelector('blockquote')!.closest('[data-slot="carousel-content"]')!;
    for (const row of [canvas.getByRole('group', { name: t.moments.title }), quotes]) await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

/** The site's own pictures stand in for the ones Vivimoon owes. */
const pictures = ['/images/moment-wedding.jpg', '/images/moment-grad.jpg', '/images/moment-party.jpg', '/images/makeup-natural.jpg'];
const pictured: Story = {
  args: { moments: moments.map((moment, i) => ({ ...moment, image: pictures[i] })), testimonials: [] },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelectorAll('figure img')).toHaveLength(moments.length);
    await expect(canvas.queryByText(t.testimonials.title)).not.toBeInTheDocument();
  },
};
/** @summary Use for tiles that have a picture, at 1440, with no testimonial: that section is left out, heading and arrows included. */
export const PicturesDesktop: Story = { globals: { viewport: { value: 'desktop' } }, ...pictured };
/** @summary Use for tiles that have a picture, on a phone, with no testimonial. */
export const PicturesMobile: Story = { globals: { viewport: { value: 'mobile' } }, ...pictured };

/** @summary Use for four testimonials and no moments at 1440: they all fit, so no arrows are drawn. */
export const FourTestimonialsDesktop: Story = {
  args: { moments: [], testimonials: testimonials.slice(0, 4) },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('figure')).toHaveLength(4);
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    await expect(canvas.queryByText(t.moments.title)).not.toBeInTheDocument();
  },
};

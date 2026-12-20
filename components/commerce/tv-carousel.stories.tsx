import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { tvItems } from '@/content/mock/products-home';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cardImage } from '@/lib/products/plp-card';
import { TvCarousel } from './tv-carousel';

const dict = getDictionary('vi');

/** The mock read's clips, each with its product as the read fills it in. */
const items = tvItems.map(({ productId, ...item }) => {
  const product = products.find((p) => p.id === productId)!;
  return {
    id: item.id, video: item.video, poster: item.poster, name: product.name, tags: item.tags.map(({ label, ...tint }) => ({ label: label.vi, ...tint })),
    lensImage: cardImage(product, 'eye'), href: `/vi/product/${product.slug}`,
  };
});

/** Products Home's VIVIMOON TV, fed by the mock read: desktop `1094:5897`, mobile `1122:449`. */
const meta = {
  title: 'Commerce/TvCarousel',
  component: TvCarousel,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    title: dict.home.tv.title,
    subtitle: dict.home.tv.subtitle,
    labels: { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide },
    playLabel: dict.home.tv.play,
    items,
  },
} satisfies Meta<typeof TvCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });
const dot = (n: number) => fill(dict.common.goToSlide, { n });

/** The mock's one tinted tag (Hazel's "Màu nâu") and a grey one beside it, as drawn on screen. */
const tagLook = (canvas: Parameters<NonNullable<Story['play']>>[0]['canvas'], label: string) => {
  const { color, backgroundColor } = getComputedStyle(canvas.getByText(label));
  return { color, backgroundColor };
};
const grey = { color: 'rgb(26, 26, 26)', backgroundColor: 'rgb(230, 230, 230)' };

/**
 * @summary Use to check the desktop section against `1094:5897`: four clips in view, the arrows and dots move along, a colour tag tinted.
 */
export const DefaultDesktop: Story = {
  ...at('desktop'),
  play: async ({ canvas, userEvent }) => {
    // The read's colours for Hazel's brown tag (#380); a tag without colours stays grey.
    await expect(tagLook(canvas, 'Màu nâu')).toEqual({ color: 'rgb(106, 81, 21)', backgroundColor: 'rgb(232, 223, 205)' });
    await expect(tagLook(canvas, 'Màu tím')).toEqual(grey);
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.nextSlide }));
    await expect(canvas.getByRole('button', { name: dot(2) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dot(1) }));
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
  },
};

/** @summary Use to check the phone section against `1122:449`: no arrows or dots, every tag grey, the row scrolls sideways under a finger. */
export const DefaultMobile: Story = {
  ...at('mobile'),
  play: async ({ canvas }) => {
    // The phone frame draws the colour tag grey too, though the read sends its colours (#380).
    await expect(tagLook(canvas, 'Màu nâu')).toEqual(grey);
    await expect(canvas.queryByRole('button', { name: dict.common.nextSlide })).toBeNull();
    const row = canvas.getByRole('group', { name: items[0].name }).parentElement!.parentElement!;
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    row.scrollLeft = 256;
    await waitFor(() => expect(row.scrollLeft).toBeGreaterThan(0));
    row.scrollLeft = 0;
  },
};

/** The first clip played, then paused on its first frame so the shot holds still. */
const playFirst: Story['play'] = async ({ canvas, canvasElement, userEvent }) => {
  await userEvent.click(canvas.getAllByRole('button', { name: fill(dict.home.tv.play, { name: items[0].name }) })[0]);
  const video = canvasElement.querySelector('video')!;
  await expect(video).toHaveAttribute('src', items[0].video);
  await waitFor(() => expect(video.currentTime).toBeGreaterThan(0), { timeout: 4000 });
  video.pause();
  video.currentTime = 0;
  await waitFor(() => expect(video.seeking).toBe(false));
};

/** @summary Use to see a clip playing inside its card at 1440, where the poster and play control were. */
export const PlayingDesktop: Story = { ...at('desktop'), play: playFirst };
/** @summary Use to see a clip playing inside its card on a phone. */
export const PlayingMobile: Story = { ...at('mobile'), play: playFirst };

const noVideo = { items: items.map(({ video: _video, ...item }) => item) };
const noPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.queryByRole('button', { name: fill(dict.home.tv.play, { name: items[0].name }) })).not.toBeInTheDocument();
};
/** @summary Use for clips the API sends without a video: the poster alone, with no play control, at 1440. */
export const WithoutVideoDesktop: Story = { ...at('desktop'), args: noVideo, play: noPlay };
/** @summary Use for clips the API sends without a video, on a phone. */
export const WithoutVideoMobile: Story = { ...at('mobile'), args: noVideo, play: noPlay };

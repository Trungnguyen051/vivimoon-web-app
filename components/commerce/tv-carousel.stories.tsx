import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { restsAtStart } from '@/components/ui/carousel-play';
import { holdFirstFrame } from '@/.storybook/first-frame';
import { brownTag, tvItems } from '@/content/mock/products-home';
import { mockDiscovery } from '@/lib/api/resources/discovery/mock';
import { carouselLabels } from '@/lib/i18n/carousel-labels';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { tvCards } from '@/lib/products/tv-cards';
import { TvCarousel } from './tv-carousel';

const dict = getDictionary('vi');

/** The mock reads, each clip with its product filled in, as the pages hand them over. */
const items = tvCards((await mockDiscovery.getProductsHome()).tvItems, 'vi');
const looks = tvCards(await mockDiscovery.listMakeupLooks(), 'vi');

/**
 * Products Home's VIVIMOON TV (desktop `1094:5897`, mobile `1122:449`) and the Knowledge list's Makeup Looks (`1090:1370`, `1141:12569`),
 * fed by the mock reads.
 *
 * @summary The video carousel in its two looks, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/TvCarousel',
  component: TvCarousel,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    title: dict.home.tv.title,
    subtitle: dict.home.tv.subtitle,
    labels: carouselLabels(dict.common),
    playLabel: dict.home.tv.play,
    items,
  },
} satisfies Meta<typeof TvCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });
const dot = (n: number) => fill(dict.common.goToSlide, { n });

/** The mock's tinted tag and an untinted one, by their words. */
const tintedTag = tvItems.flatMap((i) => i.tags).find((t) => t.color === brownTag)!.label.vi;
const greyTag = tvItems.flatMap((i) => i.tags).find((t) => !t.color && t.label.vi.startsWith('Màu'))!.label.vi;
/** A tag as drawn on screen. */
const look = (tag: HTMLElement) => {
  const { color, backgroundColor } = getComputedStyle(tag);
  return { color, backgroundColor };
};
/** `#rrggbb` as the browser reports a computed colour. */
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const grey = { color: rgb('#1a1a1a'), backgroundColor: rgb('#e5e5e5') };

/**
 * @summary Use to check the desktop section against `1094:5897`: four clips in view, the arrows and dots move along, a colour tag tinted.
 */
export const DefaultDesktop: Story = {
  ...at('desktop'),
  play: async ({ canvas, userEvent }) => {
    // The read's colours for Hazel's brown tag (#380); a tag without colours stays grey.
    await expect(look(canvas.getByText(tintedTag))).toEqual({ color: rgb(brownTag.text), backgroundColor: rgb(brownTag.background) });
    await expect(look(canvas.getByText(greyTag))).toEqual(grey);
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await expect(canvas.getByRole('region', { name: dict.home.tv.title })).toHaveAttribute('aria-roledescription', dict.common.carousel);
    for (const slide of canvas.getAllByRole('group')) await expect(slide).toHaveAttribute('aria-roledescription', dict.common.slide);
    const previous = canvas.getByRole('button', { name: dict.common.previousSlide });
    await expect(previous).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dict.common.nextSlide }));
    await expect(canvas.getByRole('button', { name: dot(2) })).toHaveAttribute('aria-current', 'true');
    await expect(previous).not.toHaveAttribute('aria-disabled');
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(canvas.getByRole('button', { name: dot(1) }));
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    await restsAtStart(canvas);
  },
};

/** @summary Use to check the phone section against `1122:449`: no arrows or dots, a colour tag tinted as on desktop, the row scrolls sideways under a finger. */
export const DefaultMobile: Story = {
  ...at('mobile'),
  play: async ({ canvas }) => {
    // The phone tints it too (designer answer 25).
    await expect(look(canvas.getByText(tintedTag))).toEqual({ color: rgb(brownTag.text), backgroundColor: rgb(brownTag.background) });
    await expect(look(canvas.getByText(greyTag))).toEqual(grey);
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
  await holdFirstFrame(video);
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

const knowledge = { look: 'knowledge', title: dict.articles.makeupLooksTitle, subtitle: undefined, items: looks } as const;
/** The heading at the gutter, not centred. */
const headingAt = (canvas: Parameters<NonNullable<Story['play']>>[0]['canvas'], left: number) =>
  expect(canvas.getByRole('heading', { name: knowledge.title }).getBoundingClientRect().left).toBe(left);

/** @summary Use to check the Knowledge list's Makeup Looks against `1090:1370`: the heading at the left on the gold band with its leaves, four of five looks in view, arrows and dots. */
export const KnowledgeDesktop: Story = {
  ...at('desktop'), args: knowledge,
  play: async ({ canvas }) => {
    await headingAt(canvas, 40);
    await expect(canvas.getByRole('button', { name: dict.common.nextSlide })).toBeVisible();
    await expect(canvas.getAllByRole('link')).toHaveLength(looks.length);
  },
};
/** @summary Use to check the Makeup Looks on a phone against `1141:12569`: a small heading on cream, the row that swipes, no arrows and no "Xem tất cả video". */
export const KnowledgeMobile: Story = {
  ...at('mobile'), args: knowledge,
  play: async ({ canvas }) => {
    await headingAt(canvas, 16);
    await expect(canvas.queryByRole('button', { name: dict.common.nextSlide })).toBeNull();
    await expect(canvas.getAllByRole('link')).toHaveLength(looks.length);
  },
};

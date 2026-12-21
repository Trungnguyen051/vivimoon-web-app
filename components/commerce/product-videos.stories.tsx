import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { ProductVideos } from './product-videos';

const dict = getDictionary('vi');
const t = dict.pdp.videos;
/** A lens of the mock read with clips, and its clips as the page hands them over. */
const lens = products.find((p) => p.videos?.length)!;
const videos = lens.videos!.map((v) => ({ id: v.id, title: v.title.vi, poster: v.poster, video: v.video }));
const dot = (n: number) => fill(`${dict.common.goToSlide}: ${t.title}`, { n });
const lensLine = fill(t.lensUsed, { name: lens.name });

/** "Video cận chất" on the product page, fed by the mock read: desktop `1097:30940`, mobile `1129:4125`. */
const meta = {
  title: 'Commerce/ProductVideos',
  component: ProductVideos,
  /** The page's gutter: `-m-6` undoes the preview's padding, then the section bleeds out of `PageContainer`'s as on the page. */
  decorators: [(Story) => <div className="-m-6 px-4 py-10 md:px-10"><Story /></div>],
  args: {
    videos,
    lensName: lens.name,
    labels: { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide },
    dict: t,
  },
} satisfies Meta<typeof ProductVideos>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

/** @summary Use to check the desktop clips against `1097:30940`: four across on the warm band, no titles, arrows and dots. */
export const Desktop: Story = {
  ...at('desktop'),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(lensLine)[0]).not.toBeVisible();
    await waitFor(() => expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true'));
  },
};

/** @summary Use to check the phone clips against `1129:4125`: white cards in a row that swipes, each with its title and "Lens dùng: {name} →" as no link (the arrow is decoration). */
export const Mobile: Story = {
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  ...at('mobile'),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(lensLine)[0]).toBeVisible();
    await expect(canvas.getAllByText(lensLine)[0].querySelector('[aria-hidden="true"]')).toHaveTextContent('→');
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvas.queryByRole('button', { name: `${dict.common.nextSlide}: ${t.title}` })).toBeNull();
  },
};

/** The first clip played, then paused on its first frame so the shot holds still. */
const playFirst: Story['play'] = async ({ canvas, canvasElement, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: fill(t.play, { title: videos[0].title }) }));
  const video = canvasElement.querySelector('video')!;
  await expect(video).toHaveAttribute('src', videos[0].video);
  await waitFor(() => expect(video.currentTime).toBeGreaterThan(0), { timeout: 4000 });
  video.pause();
  video.currentTime = 0;
  await waitFor(() => expect(video.seeking).toBe(false));
};

/** @summary Use to see a clip playing inside its card at 1440, where the poster and play control were. */
export const PlayingDesktop: Story = { ...at('desktop'), play: playFirst };
/** @summary Use to see a clip playing inside its card on a phone. */
export const PlayingMobile: Story = {
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  ...at('mobile'), play: playFirst };

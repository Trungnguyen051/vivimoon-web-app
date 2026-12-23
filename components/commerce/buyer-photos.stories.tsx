import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { BuyerPhotos } from './buyer-photos';

const dict = getDictionary('vi');
const t = dict.pdp.photos;
/** The mock read's buyers' photos, which every 6-month lens carries. */
const photos = products.find((p) => p.buyerPhotos)!.buyerPhotos!;
const dot = (n: number) => fill(`${dict.common.goToSlide}: ${t.title}`, { n });

/** "Đánh giá từ người mua" on the product page, fed by the mock read: desktop `1097:30402`, mobile `1129:4114`. */
const meta = {
  title: 'Commerce/BuyerPhotos',
  component: BuyerPhotos,
  /** The page's gutter: `-m-6` undoes the preview's padding, then the row bleeds out of `PageContainer`'s as on the page. */
  decorators: [(Story) => <div className="-m-6 px-4 py-10 md:px-10"><Story /></div>],
  args: {
    photos,
    title: t.title,
    subtitle: t.subtitle,
    photoLabel: t.photo,
    labels: { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.subtitle)).toBeVisible();
    // A photo opens nothing (spec #384).
    for (const [i] of photos.entries()) await expect(canvas.getByRole('img', { name: fill(t.photo, { n: i + 1 }) }).closest('a, button')).toBeNull();
  },
} satisfies Meta<typeof BuyerPhotos>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the desktop photos against `1097:30402`: 400px squares, arrows and dots under them that move along. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true'));
    const first = canvas.getByRole('img', { name: fill(t.photo, { n: 1 }) });
    const start = first.getBoundingClientRect().left;
    await userEvent.click(canvas.getByRole('button', { name: `${dict.common.nextSlide}: ${t.title}` }));
    await expect(canvas.getByRole('button', { name: dot(2) })).toHaveAttribute('aria-current', 'true');
    // Back to the drawn state, focus off, so the shot is the frame's.
    await userEvent.click(canvas.getByRole('button', { name: dot(1) }));
    await expect(canvas.getByRole('button', { name: dot(1) })).toHaveAttribute('aria-current', 'true');
    // The slide takes about a second to come to rest.
    await waitFor(() => expect(Math.abs(first.getBoundingClientRect().left - start)).toBeLessThan(0.01), { timeout: 5000 });
    (document.activeElement as HTMLElement).blur();
  },
};

/** @summary Use to check the phone photos against `1129:4114`: 200px squares in a row that swipes, with no arrows or dots. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: `${dict.common.nextSlide}: ${t.title}` })).toBeNull();
    const row = canvas.getByRole('img', { name: fill(t.photo, { n: 1 }) }).parentElement!.parentElement!.parentElement!;
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
  },
};

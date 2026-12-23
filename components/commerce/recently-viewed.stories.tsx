import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { Product } from '@/lib/types';
import { RecentlyViewed } from './recently-viewed';

const dict = getDictionary('vi');
const lens = (slug: string): Product => {
  const found = products.find((p) => p.slug === slug);
  if (!found) throw new Error(`no mock lens ${slug}`);
  return found;
};

/** The two lenses both frames draw, newest first, as the Listing read by ids serves them. */
const viewed = [lens('sandkiss'), lens('shadow-end')];

/** "Sản phẩm bạn đã xem", the product page's last section: desktop `1097:30455`, mobile `1129:4402`. */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/RecentlyViewed',
  component: RecentlyViewed,
  args: { products: viewed, locale: 'vi', dict },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: dict.pdp.recentlyViewed })).toBeVisible();
    await expect(canvas.getAllByRole('link', { name: /^(Sandkiss|Shadow End)$/ }).map((a) => a.textContent)).toEqual(['Sandkiss', 'Shadow End']);
  },
} satisfies Meta<typeof RecentlyViewed>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the desktop row against `1097:30455`: the 48px heading over 328-wide cards, 20 apart. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };

/** @summary Use to check the phone row against `1129:4402`: the 20px heading over two cards across that swipe. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

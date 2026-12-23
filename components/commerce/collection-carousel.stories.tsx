import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { CollectionCarousel } from './collection-carousel';

const dict = getDictionary('vi');
/** Five lenses, more than either width shows at once, as the related-lenses read may serve them. */
const related = products.slice(0, 5);

/** "Có thể bạn cũng thích", the product page's related lenses: desktop `1097:30041`, mobile `1129:4170`. */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/CollectionCarousel',
  component: CollectionCarousel,
  args: { title: dict.pdp.related, products: related, locale: 'vi', dict },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: dict.pdp.related })).toBeVisible();
    // A row with no controls (spec #384): it scrolls sideways at both widths.
    await expect(canvas.queryByRole('button', { name: dict.common.nextSlide })).toBeNull();
    const row = canvas.getByRole('link', { name: related[0].name }).closest('.snap-start')!.parentElement!;
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
  },
} satisfies Meta<typeof CollectionCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use to check the desktop row against `1097:30041`: the 48px heading over 328-wide cards, 20 apart, past the edge. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };

/** @summary Use to check the phone row against `1129:4170`: the 20px heading over two cards across that swipe. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };


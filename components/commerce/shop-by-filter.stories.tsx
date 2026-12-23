import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { colorTiles, durationTiles } from '@/content/mock/products-home';
import { filterGroups } from '@/content/mock/filter-groups';
import { products } from '@/content/mock';
import type { CountedTile } from '@/lib/api/schemas/discovery';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fillCount } from '@/lib/i18n/fill';
import { oneFilterHref, productListPath } from '@/lib/products/listing-url';
import { ShopByFilter } from './shop-by-filter';

const dict = getDictionary('vi');

/** The mock read counts a tile as the list its filter opens; the mock filter groups' rules give the same number here. */
const count = ({ filter }: Omit<CountedTile, 'count'>) => {
  const option = filterGroups.find((g) => g.id === filter.group)?.options.find((o) => o.id === filter.option);
  return option ? products.filter(option.matches).length : 0;
};
const cards = (list: Omit<CountedTile, 'count'>[]) =>
  list.map((t) => ({
    id: t.id, label: t.label.vi, images: t.images, href: oneFilterHref('vi', t.filter),
    count: fillCount(dict.home.shopByFilter.count, count(t), 'vi'),
  }));

/** Products Home's "Bạn đang tìm lens...", fed by the mock read's tiles: desktop `1094:5744`, mobile `1122:366`. */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/ShopByFilter',
  component: ShopByFilter,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    title: dict.home.shopByFilter.title,
    byColorLabel: dict.home.shopByFilter.byColor,
    byDurationLabel: dict.home.shopByFilter.byDuration,
    viewAllHref: productListPath('vi'),
    viewAllLabel: dict.home.viewAll,
    colors: cards(colorTiles),
    durations: cards(durationTiles),
  },
} satisfies Meta<typeof ShopByFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const base: Story = {
  play: async ({ canvas }) => {
    const clear = canvas.getAllByRole('link').find((a) => a.textContent?.startsWith('Không màu'));
    await expect(clear).toHaveAttribute('href', oneFilterHref('vi', { group: 'color', option: 'clear' }));
    await expect(canvas.getByRole('heading', { name: dict.home.shopByFilter.byDuration })).toBeVisible();
    await expect(canvas.getByRole('link', { name: dict.home.viewAll })).toHaveAttribute('href', productListPath('vi'));
  },
};

/** @summary Use to check "Bạn đang tìm lens..." on desktop (`1094:5744`): every colour and duration tile in one row each. */
export const DefaultDesktop: Story = { ...at('desktop'), ...base };
/** @summary Use to check the section on a phone (`1122:366`), where the tiles go two to a row. */
export const DefaultMobile: Story = { ...at('mobile'), ...base };

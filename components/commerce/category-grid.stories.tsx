import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { makeupLooks, occasions } from '@/content/mock/products-home';
import type { PictureTile } from '@/lib/api/schemas/discovery';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { oneFilterHref, productListPath } from '@/lib/products/listing-url';
import { CategoryGrid } from './category-grid';

const dict = getDictionary('vi');
const tiles = (list: PictureTile[]) =>
  list.map((t) => ({ id: t.id, label: t.label.vi, image: t.image, href: oneFilterHref('vi', t.filter) }));

/**
 * Products Home's picture tiles, fed by the mock read: the Occasions (desktop `1094:5687`, mobile
 * `1122:195`) and the makeup looks (desktop `1094:5729`, mobile `1157:41980`).
 */
const meta = {
  title: 'Commerce/CategoryGrid',
  component: CategoryGrid,
  /** Full bleed: `-m-6` undoes the preview's padding, so the section spans the frame as it does on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: {
    look: 'occasion',
    title: dict.home.moments.title,
    body: dict.home.moments.body,
    viewAllHref: productListPath('vi'),
    viewAllLabel: dict.home.viewAll,
    seeLensesLabel: dict.home.seeLenses,
    items: tiles(occasions),
  },
} satisfies Meta<typeof CategoryGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const looks: Story = {
  args: { look: 'look', title: dict.home.makeup.title, body: dict.home.makeup.body, items: tiles(makeupLooks) },
};

const opensTheList = (first: PictureTile): Story['play'] => async ({ canvas }) => {
  const tile = canvas.getAllByRole('link').find((a) => a.textContent?.startsWith(first.label.vi));
  await expect(tile).toHaveAttribute('href', oneFilterHref('vi', first.filter));
  await expect(canvas.getByRole('link', { name: dict.home.viewAll })).toHaveAttribute('href', productListPath('vi'));
};

/** @summary The Occasion row on desktop: 400 by 520 pictures with the label panel and a lens over its corner, scrolling past the fourth. */
export const OccasionsDesktop: Story = { ...at('desktop'), play: opensTheList(occasions[0]) };
/** @summary The Occasion row on a phone: 220 wide tiles to swipe, "Xem tất cả" under the row. */
export const OccasionsMobile: Story = { ...at('mobile'), play: opensTheList(occasions[0]) };
/** @summary The makeup looks on desktop: four arched pictures across, the label and "Xem lens" under each. */
export const MakeupLooksDesktop: Story = { ...at('desktop'), ...looks, play: opensTheList(makeupLooks[0]) };
/** @summary The makeup looks on a phone: 160 wide arches to swipe, with the drawn progress bar under the row. */
export const MakeupLooksMobile: Story = { ...at('mobile'), ...looks, play: opensTheList(makeupLooks[0]) };

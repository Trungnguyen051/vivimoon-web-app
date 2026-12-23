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
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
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

/** @summary Use for Occasion tiles on desktop (`1094:5687`): the row that runs past the frame's edge and scrolls. */
export const OccasionsDesktop: Story = { ...at('desktop'), play: opensTheList(occasions[0]) };
/** @summary Use to check the Occasion row on a phone (`1122:195`), where it swipes and "Xem tất cả" moves under it. */
export const OccasionsMobile: Story = { ...at('mobile'), play: opensTheList(occasions[0]) };
/** @summary Use for makeup look tiles on desktop (`1094:5729`): four across with no scroll, the label under each picture. */
export const MakeupLooksDesktop: Story = { ...at('desktop'), ...looks, play: opensTheList(makeupLooks[0]) };
/** @summary Use to check the makeup row on a phone (`1157:41980`), where it swipes with the progress bar under it. */
export const MakeupLooksMobile: Story = { ...at('mobile'), ...looks, play: opensTheList(makeupLooks[0]) };

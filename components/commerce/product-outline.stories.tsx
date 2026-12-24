import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { buyBoxSpecLine } from '@/lib/products/plp-card';
import { ProductOutline } from './product-outline';

/** What the product page's layout hands the outline of a lens. */
const argsOf = (slug: string) => {
  const lens = products.find((product) => product.slug === slug)!;
  return {
    productId: lens.id, image: lens.images[0], pictureCount: lens.images.length, name: lens.name,
    specLine: buyBoxSpecLine(lens, getDictionary('vi'), 'vi'), requiresRx: lens.requiresRx, powerCount: lens.powers.length, hasGiftBox: !!lens.giftBox,
  };
};

const meta = {
  title: 'Commerce/ProductOutline',
  component: ProductOutline,
  args: argsOf('aqua-daily-clear'),
  parameters: { layout: 'fullscreen' },
  /** Full bleed: `-m-6` undoes the preview's padding, so the outline has the width it has on the page. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta<typeof ProductOutline>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The outline as a shopper sees it: the picture is there, no text is, and the page's end is below the screen. */
const play: Story['play'] = async ({ canvas, canvasElement, args }) => {
  await expect(canvasElement.querySelector('[data-handle="gallery-picture"] img')).toBeVisible();
  await expect(canvas.getByText(args.name)).not.toBeVisible();
  await expect(canvas.getByText(args.specLine)).not.toBeVisible();
  await expect(canvasElement.firstElementChild!.getBoundingClientRect().height).toBeGreaterThan(window.innerHeight);
};

/**
 * What stands in for the product page between the tap and the answer, on desktop, for a lens with a Gift Box under its pictures.
 *
 * @summary The product page's outline at 1440.
 */
export const Desktop: Story = {
  args: argsOf('savage-gray'),
  globals: { viewport: { value: 'desktop' } },
  play,
};

/**
 * The same on a phone: the picture from edge to edge, and no bar at the bottom, which comes with the page.
 *
 * @summary The product page's outline at 375.
 */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play,
};

/**
 * On a phone the Gift Box stands between the price and the power box.
 *
 * @summary The outline at 375 of a lens with a Gift Box.
 */
export const MobileWithGiftBox: Story = {
  args: argsOf('savage-gray'),
  globals: { viewport: { value: 'mobile' } },
  play,
};

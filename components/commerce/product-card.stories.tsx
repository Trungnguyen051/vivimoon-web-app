import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { galleries, products } from '@/content/mock';
import { cardImage, type CardView } from '@/lib/products/plp-card';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { Product } from '@/lib/types';
import { ProductCard } from './product-card';

const dict = getDictionary('vi');
const lens = (slug: string): Product => {
  const found = products.find((p) => p.slug === slug);
  if (!found) throw new Error(`no mock lens ${slug}`);
  return found;
};

/** Mock lenses, each narrowed to one concept: no badge and no discount unless the story is about it. */
const plain = { ...lens('golden-hour'), cardBadge: undefined, discountPercent: undefined };
const withBadge = { ...lens('shadow-end'), discountPercent: undefined };
const withDiscount = { ...lens('sandkiss'), cardBadge: undefined };
const clear = { ...lens('moisture-clear'), cardBadge: undefined, discountPercent: undefined };
/** A lens with a picture for each list view, as the Listing read serves it (its gallery stands in). */
const mystic = lens('mystic-daily-colored');
const mysticGallery = galleries.find((g) => g.productId === mystic.id)?.contexts;
const viewed = {
  ...mystic, cardBadge: undefined, discountPercent: undefined,
  cardImages: mysticGallery && { closeUp: mysticGallery.closeUp?.[0], eye: mysticGallery.eye[0], face: mysticGallery.face[0] },
};

/**
 * The product card as the product list draws it: desktop cards in `1098:70787` (328 wide),
 * mobile cards in `1253:43357` (165.5 wide, the buttons stacked).
 */
const meta = {
  title: 'Commerce/ProductCard',
  component: ProductCard,
  args: { locale: 'vi', dict, product: plain },
  decorators: [(Story) => <div className="w-[165.5px] p-4 lg:w-[328px]"><Story /></div>],
} satisfies Meta<typeof ProductCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

const base: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: plain.name })).toBeVisible();
    await expect(canvas.getByRole('button', { name: `${dict.common.addToCart} ${plain.name}` })).toBeVisible();
    await expect(canvas.getByRole('link', { name: `${dict.collection.card.details} ${plain.name}` })).toBeVisible();
    await expect(canvas.queryByText(/%$/)).not.toBeInTheDocument();
  },
};
const badge: Story = {
  args: { product: withBadge },
  play: async ({ canvas }) => { await expect(canvas.getByText(dict.pdp.badges.new)).toBeVisible(); },
};
const discount: Story = {
  args: { product: withDiscount },
  play: async ({ canvas }) => { await expect(canvas.getByText('-28%')).toBeVisible(); },
};
const clearLens: Story = {
  args: { product: clear },
  play: async ({ canvas }) => { await expect(canvas.getByText('Khoá ẩm • 1 tháng • Trong suốt')).toBeVisible(); },
};

/** @summary The card for a lens the API gives no badge and no discount: picture, heart, name, spec line, price and both buttons in a row. */
export const DefaultDesktop: Story = { ...at('desktop'), ...base };
/** @summary Use for any lens row or grid on a phone: the card is half the width, and "Thêm vào giỏ" and "Chi tiết" stack full width. */
export const DefaultMobile: Story = { ...at('mobile'), ...base };
/** @summary A lens whose API answer carries a badge: one pill beside the heart, gold for "Mới". */
export const WithBadgeDesktop: Story = { ...at('desktop'), ...badge };
/** @summary Check on a phone that the API's badge still fits beside the heart on the half-width picture. */
export const WithBadgeMobile: Story = { ...at('mobile'), ...badge };
/** @summary A lens whose API answer carries a discount: the red "-28%" pill after the price. */
export const WithDiscountDesktop: Story = { ...at('desktop'), ...discount };
/** @summary Check on a phone that the price and its discount pill stay on one line at half width. */
export const WithDiscountMobile: Story = { ...at('mobile'), ...discount };
/** @summary A clear lens: the spec line ends with "Trong suốt" where a coloured lens shows its GDIA. */
export const ClearLensDesktop: Story = { ...at('desktop'), ...clearLens };
/** @summary Check on a phone that a clear lens's longer spec line wraps under the name, as the frame wraps it. */
export const ClearLensMobile: Story = { ...at('mobile'), ...clearLens };

/** The card in one of the list's views: the picture the lens carries for it, passed by the grid. */
const inView = (view: CardView): Story => ({
  args: { product: viewed, image: cardImage(viewed, view) },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('img')?.getAttribute('src')).toContain(cardImage(viewed, view).split('/').pop());
  },
});
/** @summary The card under the list's "Cận mắt" tab, the default: the close-up eye picture. */
export const CloseUpViewDesktop: Story = { ...at('desktop'), ...inView('closeUp') };
/** @summary Check on a phone that the half-width card crops the close-up picture as the grid shows it. */
export const CloseUpViewMobile: Story = { ...at('mobile'), ...inView('closeUp') };
/** @summary The card under the list's "Lens" tab: the lens's own picture. */
export const LensViewDesktop: Story = { ...at('desktop'), ...inView('eye') };
/** @summary Check on a phone that the lens picture still reads at half width. */
export const LensViewMobile: Story = { ...at('mobile'), ...inView('eye') };
/** @summary The card under the list's "Ảnh mẫu" tab: the model wearing the lens. */
export const ModelViewDesktop: Story = { ...at('desktop'), ...inView('face') };
/** @summary Check on a phone that the model picture's crop keeps the face at half width. */
export const ModelViewMobile: Story = { ...at('mobile'), ...inView('face') };

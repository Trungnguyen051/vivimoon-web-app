import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { products } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { Product } from '@/lib/types';
import { ProductCard } from './product-card';

const dict = getDictionary('vi');
const lens = (slug: string) => products.find((p) => p.slug === slug) as Product;

/** Mock lenses, each narrowed to one concept: no badge and no discount unless the story is about it. */
const plain = { ...lens('golden-hour'), cardBadge: undefined, discountPercent: undefined };
const withBadge = { ...lens('shadow-end'), discountPercent: undefined };
const withDiscount = { ...lens('sandkiss'), cardBadge: undefined };
const clear = { ...lens('moisture-clear'), cardBadge: undefined, discountPercent: undefined };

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
/** @summary The plain card on a phone, where "Thêm vào giỏ" and "Chi tiết" stack full width. */
export const DefaultMobile: Story = { ...at('mobile'), ...base };
/** @summary A lens whose API answer carries a badge: one pill beside the heart, gold for "Mới". */
export const WithBadgeDesktop: Story = { ...at('desktop'), ...badge };
/** @summary The badge beside the heart on a phone's narrower picture. */
export const WithBadgeMobile: Story = { ...at('mobile'), ...badge };
/** @summary A lens whose API answer carries a discount: the red "-28%" pill after the price. */
export const WithDiscountDesktop: Story = { ...at('desktop'), ...discount };
/** @summary The discount pill after the price on a phone. */
export const WithDiscountMobile: Story = { ...at('mobile'), ...discount };
/** @summary A clear lens: the spec line ends with "Trong suốt" where a coloured lens shows its GDIA. */
export const ClearLensDesktop: Story = { ...at('desktop'), ...clearLens };
/** @summary The clear lens's spec line on a phone, wrapping under the name as the frame does. */
export const ClearLensMobile: Story = { ...at('mobile'), ...clearLens };

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { accessories } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { lineKey } from '@/lib/cart/line-key';
import type { CartLine } from '@/features/cart/cart.types';
import type { GiftLine } from '@/lib/api/schemas/cart';
import { OrderItemRow } from './order-item-row';

const dict = getDictionary('vi');
const lens = (await mockCatalog.getProductBySlug('sandkiss'))!;
const variant = lens.variants[0];
const rx = { sameBothEyes: false, left: { sph: 0 }, right: { sph: -0.5 } } as const;

const pair: CartLine = {
  lineKey: lineKey(variant.id, rx), productId: lens.id, variantId: variant.id, name: lens.name, sku: variant.sku,
  unitPrice: variant.price * 2, currency: 'VND', quantity: 1, image: lens.images[0], purchaseUnit: 'pair', rx,
  lensLine: 'moisture', replacement: lens.replacement,
};
const single: CartLine = { ...pair, lineKey: lineKey(variant.id, { sph: -2.5 }), unitPrice: variant.price, purchaseUnit: 'single', rx: { sph: -2.5 } };
const gift: GiftLine = {
  productId: 'a-kits-yeu-mat', variantId: 'a-kits-yeu-mat-1', name: 'Kits yêu mắt', quantity: 1, lineTotal: 0, reason: 'product', forProductId: lens.id,
};
const accessory = accessories.find((a) => a.variants.length > 1)!;
const accessoryLine: CartLine = {
  lineKey: lineKey(accessory.variants[0].id), productId: accessory.id, variantId: accessory.variants[0].id, name: accessory.name, sku: accessory.variants[0].sku,
  variantLabel: accessory.variants[0].label, unitPrice: accessory.variants[0].price, currency: 'VND', quantity: 1,
};

/**
 * The read-only order line shared by checkout and the QR page: picture, name, summary, "x{quantity}", the discount pill and the line total,
 * with the Gift under it. Mock data from the catalogue. Desktop `1098:71701`, `1098:71703`; mobile `1133:8503`.
 */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/OrderItemRow',
  component: OrderItemRow,
  args: { line: pair, locale: 'vi', dict, lineTotal: 190_000, discountPercent: 28 },
  decorators: [(Story) => <ul className="w-[343px] max-w-[calc(100vw-2rem)] bg-white p-4 lg:w-[456px]"><Story /></ul>],
} satisfies Meta<typeof OrderItemRow>;
export default meta;

type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** @summary A pair with its Gift on desktop: the summary "Mua theo đôi • 0.0 • 0.50", "x1", the "-28%" pill and the Gift under the line (1098:71701). */
export const PairWithGiftDesktop: Story = {
  ...desktop,
  args: { gifts: [gift] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('x1')).toBeVisible();
    await expect(canvas.getByText('-28%')).toBeVisible();
    await expect(canvas.getByText('Kits yêu mắt')).toBeVisible();
  },
};

/** @summary The same pair with its Gift on a phone (1133:8503). */
export const PairWithGiftMobile: Story = { ...mobile, args: { gifts: [gift] } };

/** @summary One lens with no Gift and no discount: no pill, just the total (1098:71703). */
export const SingleLens: Story = { ...desktop, args: { line: single, discountPercent: undefined, lineTotal: variant.price } };

/** @summary An accessory shows its option as the summary, on a phone. */
export const Accessory: Story = {
  ...mobile,
  args: { line: accessoryLine, discountPercent: undefined, lineTotal: accessoryLine.unitPrice },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(accessoryLine.variantLabel!)).toBeVisible();
  },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { accessories } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { lineKey } from '@/lib/cart/line-key';
import type { CartLine } from '@/features/cart/cart.types';
import type { GiftLine } from '@/lib/api/schemas/cart';
import { CartGiftRow, CartLineItem } from './cart-line-item';

const dict = getDictionary('vi');
const lens = (await mockCatalog.getProductBySlug('sandkiss'))!;
const variant = lens.variants[0];
const rx = { sameBothEyes: false, left: { sph: -2.5 }, right: { sph: -3 } } as const;

const pair: CartLine = {
  lineKey: lineKey(variant.id, rx), productId: lens.id, variantId: variant.id, name: lens.name, sku: variant.sku, color: variant.colorLabel,
  unitPrice: variant.price * 2, currency: 'VND', quantity: 2, image: lens.images[0], purchaseUnit: 'pair', rx,
  lensLine: 'moisture', replacement: lens.replacement,
};
const single: CartLine = { ...pair, lineKey: lineKey(variant.id, { sph: -2.5 }), unitPrice: variant.price, purchaseUnit: 'single', rx: { sph: -2.5 }, quantity: 1 };
const gift: GiftLine = {
  productId: 'a-kits-yeu-mat', variantId: 'a-kits-yeu-mat-1', name: 'Kits yêu mắt', quantity: 1, lineTotal: 0, reason: 'product', forProductId: lens.id,
};
const accessory = accessories.find((a) => a.variants.length > 1)!;
const accessoryLine: CartLine = {
  lineKey: lineKey(accessory.variants[0].id), productId: accessory.id, variantId: accessory.variants[0].id, name: accessory.name, sku: accessory.variants[0].sku,
  variantLabel: accessory.variants[0].label, unitPrice: accessory.variants[0].price, currency: 'VND', quantity: 1,
};

/**
 * The cart page's line, fed by mock data: checkbox, picture, name, "Xoá", the unit and power selects, the stepper,
 * the discount pill, the price and the Gift (desktop `1097:65109`, `1097:65209`; mobile `1131:8099`, `1131:8192`).
 */
const meta = {
  title: 'Commerce/CartLineItem',
  component: CartLineItem,
  args: {
    line: pair, locale: 'vi', dict, ticked: true, powers: lens.powers, lineTotal: 190_000, discountPercent: 28,
    onTick: fn(), onEdit: fn(), onQty: fn(), onRemove: fn(),
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof CartLineItem>;
export default meta;

type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** @summary A pair with a left and a right power select, the "-28%" pill, the line total and its Gift under it, on desktop (1097:65109). */
export const PairWithGiftDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop,
  args: { gifts: [gift] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: dict.rx.leftEye })).toBeVisible();
    await expect(canvas.getByRole('combobox', { name: dict.rx.rightEye })).toBeVisible();
    await expect(canvas.getByText('Kits yêu mắt')).toBeVisible();
    await expect(canvas.getByText('-28%')).toBeVisible();
  },
};

/** @summary The same pair on a phone: the unit select full width, the powers side by side, then the stepper with the pill and price (1131:8099). */
export const PairWithGiftMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...mobile, args: { gifts: [gift] } };

/** @summary One lens: a "Mua theo chiếc" select and a single power select, on desktop (1097:65209). */
export const OneLensDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop,
  args: { line: single, lineTotal: 95_000 },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('combobox')).toHaveLength(2);
    await expect(canvas.getByRole('combobox', { name: dict.rx.power })).toBeVisible();
  },
};

/** @summary One lens on a phone (1131:8192). */
export const OneLensMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...mobile, args: { line: single, lineTotal: 95_000 } };

/** @summary A line the shopper unticked: no price and no pill, as it is not priced, on desktop. */
export const UntickedDesktop: Story = {
  ...desktop,
  args: { ticked: false, lineTotal: null, discountPercent: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).not.toBeChecked();
    await expect(canvas.getByText('—')).toBeVisible();
  },
};

/** @summary An unticked line on a phone. */
export const UntickedMobile: Story = { ...mobile, args: { ticked: false, lineTotal: null, discountPercent: undefined } };

/** @summary An accessory line: its option picker and no unit or power selects, on desktop (not drawn; today's behaviour in the new layout). */
export const AccessoryDesktop: Story = {
  ...desktop,
  args: { line: accessoryLine, accessory, powers: null, lineTotal: accessoryLine.unitPrice, discountPercent: undefined, onVariant: fn() },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('combobox')).toHaveLength(1);
  },
};

/** @summary An accessory line on a phone. */
export const AccessoryMobile: Story = {
  ...mobile,
  args: { line: accessoryLine, accessory, powers: null, lineTotal: accessoryLine.unitPrice, discountPercent: undefined, onVariant: fn() },
};

/** @summary A line the catalogue no longer sells: greyed, "Sản phẩm không còn bán", no selects or stepper, "—", still removable, on desktop (ADR 0012). */
export const NoLongerSoldDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D8); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop,
  args: { unavailable: true, lineTotal: null, discountPercent: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.cart.unavailable)).toBeVisible();
    await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: new RegExp('^' + dict.cart.remove) })).toBeEnabled();
  },
};

/** @summary A line no longer sold on a phone. */
export const NoLongerSoldMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D8); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...mobile, args: { unavailable: true, lineTotal: null, discountPercent: undefined } };

/** @summary A lens whose line carries no power: "Chưa chọn độ cận", its unit and quantity kept, two empty power selects and "—"; the line gets its price once both are picked, on desktop (ADR 0012). */
export const NoPowerYetDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop,
  args: { line: { ...pair, lineKey: lineKey(variant.id), rx: undefined }, needsRx: true, lineTotal: null, discountPercent: undefined },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(dict.cart.needsRx)).toBeVisible();
    const right = canvas.getByRole('combobox', { name: dict.rx.rightEye });
    await expect(right).toHaveTextContent(dict.pdp.chooseRx);
    await expect(canvas.getByRole('combobox', { name: dict.rx.leftEye })).toHaveTextContent(dict.pdp.chooseRx);
    // The words are read whole, not cut by the box.
    const words = right.querySelector('[data-slot="select-value"]')!;
    await expect(words.scrollWidth).toBeLessThanOrEqual(words.clientWidth);
    await userEvent.click(canvas.getByRole('button', { name: dict.common.increaseQty }));
    await expect(args.onQty).toHaveBeenCalledWith(args.line.lineKey, 3);
    await expect(args.onEdit).not.toHaveBeenCalled();
  },
};

/** @summary A lens without a power on a phone. */
export const NoPowerYetMobile: Story = {
  ...NoPowerYetDesktop, ...mobile,
};

/** @summary Powers not loaded (the product read is pending or failed): the power selects are disabled on the line's current power, on desktop. */
export const PowersNotLoadedDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop,
  args: { powers: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: dict.rx.leftEye })).toBeDisabled();
    await expect(canvas.getByRole('combobox', { name: dict.rx.rightEye })).toBeDisabled();
  },
};

/** @summary Powers not loaded on a phone. */
export const PowersNotLoadedMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...mobile, args: { powers: null } };

/** @summary A Gift tied to no line, as its own row under the list, on desktop: the picture, "Quà tặng" and the name. */
export const LooseGiftDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...desktop,
  render: () => <CartGiftRow gift={gift} dict={dict} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(dict.cart.giftLabel)).toBeVisible();
    await expect(canvas.getByText('Kits yêu mắt')).toBeVisible();
  },
};

/** @summary A Gift tied to no line on a phone. */
export const LooseGiftMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  ...mobile, render: () => <CartGiftRow gift={gift} dict={dict} /> };

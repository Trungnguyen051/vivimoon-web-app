import type { Product } from '@/lib/types';
import type { CartLine, PricedCart, PricedLine } from '@/lib/api/schemas/cart';
import type { PaymentMethodType } from '@/lib/api/schemas/payments';
import { cheapestVariant } from '@/lib/products/cheapest-variant';

export interface Ga4Item {
  /** The product's id, in every event: Google joins the steps by it. */
  item_id: string;
  /** The SKU, once a variant is chosen. */
  item_variant?: string;
  item_name: string;
  item_brand: string;
  item_category: string;
  /** Of one thing as the Cart counts it: from `add_to_cart` on, a pair's is two lenses'. */
  price: number;
  quantity: number;
}

export function toGa4Items(
  entries: { product: Product; sku?: string; price?: number; quantity?: number }[],
): Ga4Item[] {
  return entries.map(({ product, sku, price, quantity }) => ({
    item_id: product.id,
    ...(sku ? { item_variant: sku } : {}),
    item_name: product.name,
    item_brand: product.brandName,
    item_category: product.productLine,
    price: price ?? cheapestVariant(product).price,
    quantity: quantity ?? 1,
  }));
}

/**
 * Map cart-line snapshots (which lack a full Product) to GA4 items, at the server's prices where `priced` has them.
 * A line the server could not price is left out: it is in no total either (ADR-0012).
 */
export function cartLinesToGa4Items(
  lines: Pick<CartLine, 'lineKey' | 'productId' | 'sku' | 'name' | 'unitPrice' | 'quantity'>[],
  priced?: { lines: Pick<PricedLine, 'lineKey' | 'unitPrice'>[]; unavailableLines?: PricedCart['unavailableLines'] } | null,
): Ga4Item[] {
  const sold = lines.filter((l) => !priced?.unavailableLines?.some((gone) => gone.lineKey === l.lineKey));
  return sold.map((l) => ({
    item_id: l.productId,
    item_variant: l.sku,
    item_name: l.name,
    item_brand: 'Vivimoon',
    item_category: '',
    price: priced?.lines.find((p) => p.lineKey === l.lineKey)?.unitPrice ?? l.unitPrice,
    quantity: l.quantity,
  }));
}

/** The `value` of an event no server total exists for: adding to the cart and removing from it. Never shown (ADR-0003). */
export const itemsValue = (items: Ga4Item[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);

/**
 * What the shopper paid for an order's shipping. `total` less it is what was paid for the goods: a `purchase`'s `value`.
 * That is lower than the sum of the items when a Voucher took money off: that is on the whole order, and Google documents no place for it.
 * `shipping` is the fee before a shipping Voucher, and the order says only that Voucher's most (`value`), so what is left is worked out here.
 */
export function shippingPaid({ total, shipping, appliedVouchers }: Pick<PricedCart, 'total' | 'shipping' | 'appliedVouchers'>): number {
  const off = appliedVouchers.find((v) => v.type === 'shipping')?.value ?? 0;
  return Math.min(total, Math.max(0, shipping - off));
}

/** What is being bought, and its worth. */
export interface Ga4Basket {
  currency: string;
  value: number;
  items: Ga4Item[];
}

export type AnalyticsEvent =
  | { name: 'view_item_list'; params: { item_list_id: string; items: Ga4Item[] } }
  | { name: 'select_item'; params: { item_list_id: string; items: Ga4Item[] } }
  | { name: 'view_item'; params: { items: Ga4Item[] } }
  | { name: 'add_to_cart'; params: { currency: string; value: number; items: Ga4Item[] } }
  | { name: 'remove_from_cart'; params: { currency: string; value: number; items: Ga4Item[] } }
  | { name: 'view_cart'; params: { currency: string; value: number; items: Ga4Item[] } }
  | { name: 'begin_checkout'; params: Ga4Basket }
  /** The method by its id, which is the same in both languages. */
  | { name: 'add_shipping_info'; params: Ga4Basket & { shipping_tier: string } }
  | { name: 'add_payment_info'; params: Ga4Basket & { payment_type: PaymentMethodType } }
  | { name: 'add_to_wishlist'; params: { items: Ga4Item[] } }
  /** Only words that `holdsPrivate` lets go. */
  | { name: 'search'; params: { search_term: string } }
  /** `phone` is the kind of account, the one kind there is (ADR 0035), never a number. */
  | { name: 'sign_up'; params: { method: 'phone' } }
  | { name: 'login'; params: { method: 'phone' } }
  | { name: 'purchase'; params: { transaction_id: string; currency: string; value: number; shipping: number; items: Ga4Item[] } };

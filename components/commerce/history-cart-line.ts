import type { CartLine } from '@/features/cart/cart.types';
import type { HistoryLine } from './history-lines';

/**
 * An order line as checkout's `OrderItemRow` reads it: the catalogue facts when the variant is still sold, else what the order kept.
 * Shared by the order card and the order detail. Apart from `history-lines.ts` so a client component can import it without the catalogue.
 */
export function cartLineOf(l: HistoryLine): CartLine {
  return {
    lineKey: l.lineKey, productId: l.product?.id ?? l.variantId, variantId: l.variantId, name: l.product?.name ?? l.variantId,
    sku: l.product?.sku ?? '', color: l.product?.color, unitPrice: l.unitPrice, currency: l.currency, quantity: l.quantity,
    image: l.product?.image, variantLabel: l.variantLabel, purchaseUnit: l.purchaseUnit, rx: l.rx,
  };
}

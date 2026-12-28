'use client';
import { useRouter } from 'next/navigation';
import { useCart } from '@/features/cart/use-cart';
import { lineKey } from '@/lib/cart/line-key';
import { showToast } from '@/features/toast/toast-store';
import { fillCount } from '@/lib/i18n/fill';
import { purchaseUnitOf } from '@/lib/api/schemas/rx';
import type { Locale } from '@/lib/i18n/config';
import type { HistoryLine } from './history-lines';

/**
 * "Mua lại": puts every still-available line back in the cart at today's price with its Rx, then opens the cart page.
 * Lines whose variant is gone (ADR-0012) are left out, and a neutral toast says how many. A lens line without a power (an
 * old order) cannot be priced, so it never enters the cart: with nothing else to add, its product page opens to pick one.
 * `leftOut` is the counted string "{count} sản phẩm đã hết hàng, chưa được thêm".
 */
export function useBuyAgain(lines: HistoryLine[], locale: Locale, leftOut: { one: string; other: string }) {
  const router = useRouter();
  const { add } = useCart();

  return () => {
    let unavailable = 0;
    let added = false;
    const withoutPower: string[] = [];
    for (const l of lines) {
      if (!l.product) { unavailable++; continue; }
      if (l.product.requiresRx && !l.rx) { withoutPower.push(l.product.slug); continue; }
      added = true;
      add({
        // The cart's own key, never the order's: a backend may number the lines of each order from the start.
        lineKey: lineKey(l.variantId, l.rx), productId: l.product.id, variantId: l.variantId, name: l.product.name,
        sku: l.product.sku, color: l.product.color, unitPrice: l.product.price, currency: l.currency,
        quantity: l.quantity, image: l.product.image, purchaseUnit: purchaseUnitOf(l), rx: l.rx,
      });
    }
    router.push(!added && withoutPower.length > 0 ? `/${locale}/product/${withoutPower[0]}` : `/${locale}/cart`);
    if (unavailable > 0) showToast('neutral', fillCount(leftOut, unavailable, locale));
  };
}

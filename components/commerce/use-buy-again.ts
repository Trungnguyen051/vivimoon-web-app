'use client';
import { useRouter } from 'next/navigation';
import { useCart } from '@/features/cart/use-cart';
import { showToast } from '@/features/toast/toast-store';
import { fillCount } from '@/lib/i18n/fill';
import { purchaseUnitOf } from '@/lib/api/schemas/rx';
import type { Locale } from '@/lib/i18n/config';
import type { HistoryLine } from './history-lines';

/**
 * "Mua lại": puts every still-available line back in the cart at today's price with its Rx, then always opens the
 * cart page. Lines whose variant is gone (ADR-0012) are left out, and a neutral toast says how many.
 * `leftOut` is the counted string "{count} sản phẩm đã hết hàng, chưa được thêm".
 */
export function useBuyAgain(lines: HistoryLine[], locale: Locale, leftOut: { one: string; other: string }) {
  const router = useRouter();
  const { add } = useCart();

  return () => {
    let unavailable = 0;
    for (const l of lines) {
      if (!l.product) { unavailable++; continue; }
      add({
        lineKey: l.lineKey, productId: l.product.id, variantId: l.variantId, name: l.product.name,
        sku: l.product.sku, color: l.product.color, unitPrice: l.product.price, currency: l.currency,
        quantity: l.quantity, image: l.product.image, purchaseUnit: purchaseUnitOf(l), rx: l.rx,
      });
    }
    router.push(`/${locale}/cart`);
    if (unavailable > 0) showToast('neutral', fillCount(leftOut, unavailable, locale));
  };
}

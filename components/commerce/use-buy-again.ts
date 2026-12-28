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
 * Lines whose variant is gone (ADR-0012) are left out, and a neutral toast says how many (`leftOut`). A lens line without an Rx
 * (an old order) cannot be priced, so it never enters the cart: a toast of its own says how many (`needsRx`), and with nothing
 * else to add, the first one's product page opens instead, to pick the powers there.
 */
export function useBuyAgain(lines: HistoryLine[], locale: Locale, dict: Record<'leftOut' | 'needsRx', { one: string; other: string }>) {
  const router = useRouter();
  const { add } = useCart();

  return () => {
    let unavailable = 0;
    let added = false;
    const slugsWithoutRx: string[] = [];
    for (const l of lines) {
      if (!l.product) { unavailable++; continue; }
      if (l.product.requiresRx && !l.rx) { slugsWithoutRx.push(l.product.slug); continue; }
      added = true;
      add({
        // The cart's own key, never the order's: a backend may number the lines of each order from the start.
        lineKey: lineKey(l.variantId, l.rx), productId: l.product.id, variantId: l.variantId, name: l.product.name,
        sku: l.product.sku, color: l.product.color, unitPrice: l.product.price, currency: l.currency,
        quantity: l.quantity, image: l.product.image, purchaseUnit: purchaseUnitOf(l), rx: l.rx,
      });
    }
    const picksRx = !added && slugsWithoutRx.length > 0;
    router.push(picksRx ? `/${locale}/product/${slugsWithoutRx[0]}` : `/${locale}/cart`);
    if (unavailable > 0) showToast('neutral', fillCount(dict.leftOut, unavailable, locale));
    if (!picksRx && slugsWithoutRx.length > 0) showToast('neutral', fillCount(dict.needsRx, slugsWithoutRx.length, locale));
  };
}

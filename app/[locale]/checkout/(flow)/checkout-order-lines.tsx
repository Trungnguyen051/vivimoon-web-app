import type { CartLine } from '@/features/cart/cart.types';
import type { PricedCart } from '@/lib/api/schemas/cart';

/** What the lines read of a response: the priced cart's, or a placed order's (the QR page). */
export type OrderLinesPriced = Pick<PricedCart, 'lines' | 'gifts'> & Partial<Pick<PricedCart, 'unavailableLines'>>;
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { CartGiftRow } from '@/components/commerce/cart-line-item';
import { OrderItemRow } from '@/components/commerce/order-item-row';

/**
 * Checkout's read-only lines: one `OrderItemRow` each, the Gift tied to a line's product under the first such line
 * and a Gift tied to no line as its own row, as the cart draws them. Fetches nothing: `priced` is the page's response.
 */
export function CheckoutOrderLines({ lines, priced, locale, dict }: {
  lines: CartLine[]; priced: OrderLinesPriced | null; locale: Locale; dict: Dictionary;
}) {
  const gifts = priced?.gifts ?? [];
  const unavailable = new Set(priced?.unavailableLines?.map((l) => l.lineKey));
  const giftLine = (productId: string) => lines.find((l) => l.productId === productId)?.lineKey;
  const giftsFor = (lineKey: string) => gifts.filter((g) => g.forProductId && giftLine(g.forProductId) === lineKey);
  const looseGifts = gifts.filter((g) => !g.forProductId || !giftLine(g.forProductId));
  return (
    <ul className="flex flex-col">
      {lines.map((l) => {
        const priceLine = priced?.lines.find((p) => p.lineKey === l.lineKey);
        return (
          <OrderItemRow
            key={l.lineKey} line={priceLine ? { ...l, currency: priceLine.currency } : l}
            lineTotal={unavailable.has(l.lineKey) ? null : priceLine?.lineTotal ?? null}
            discountPercent={priceLine?.discountPercent}
            gifts={giftsFor(l.lineKey)} locale={locale} dict={dict}
          />
        );
      })}
      {looseGifts.map((g) => (
        <li key={g.variantId} className="border-b border-neutral-6 py-4"><CartGiftRow gift={g} dict={dict} compact /></li>
      ))}
    </ul>
  );
}

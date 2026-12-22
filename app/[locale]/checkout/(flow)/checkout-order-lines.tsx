import type { Ref } from 'react';
import type { CartLine } from '@/features/cart/cart.types';
import type { PricedCart } from '@/lib/api/schemas/cart';

/** What the lines read of a response: the priced cart's, or a placed order's (the QR page). */
export type OrderLinesPriced = Pick<PricedCart, 'lines' | 'gifts'> & Partial<Pick<PricedCart, 'unavailableLines'>>;
import type { Locale } from '@/lib/i18n/config';
import { CartGiftRow } from '@/components/commerce/cart-line-item';
import { OrderItemRow, type OrderLineDict } from '@/components/commerce/order-item-row';
import { CollapsibleContent } from '@/components/ui/collapsible';

/**
 * Checkout's read-only lines: one `OrderItemRow` each, the Gift tied to a line's product under the first such line
 * and a Gift tied to no line as its own row, as the cart draws them. Fetches nothing: `priced` is the page's response.
 * With `more`, inside a `Collapsible`, the lines past `after` are its content, a list that is there (empty, hidden) while closed.
 */
export function CheckoutOrderLines({ lines, priced, locale, dict, more, revealedRef }: {
  lines: CartLine[]; priced: OrderLinesPriced | null; locale: Locale; dict: OrderLineDict;
  /**
   * Show `after` lines, and the rest, in the list with this `id`, only when `open`. A state, not a second look: the rows are
   * the same. The caller's trigger names the `id` in `aria-controls`.
   */
  more?: { id: string; after: number; open: boolean };
  /** The revealed list, for a caller that moves focus to it; only then can it take focus. */
  revealedRef?: Ref<HTMLUListElement>;
}) {
  const visible = more && !more.open ? lines.slice(0, more.after) : lines;
  const gifts = priced?.gifts ?? [];
  const unavailable = new Set(priced?.unavailableLines?.map((l) => l.lineKey));
  const giftLine = (productId: string) => visible.find((l) => l.productId === productId)?.lineKey;
  const giftsFor = (lineKey: string) => gifts.filter((g) => g.forProductId && giftLine(g.forProductId) === lineKey);
  const looseGifts = gifts.filter((g) => !g.forProductId || !giftLine(g.forProductId));
  const rows = visible.map((l) => {
    const priceLine = priced?.lines.find((p) => p.lineKey === l.lineKey);
    return (
      <OrderItemRow
        key={l.lineKey} line={priceLine ? { ...l, currency: priceLine.currency } : l}
        lineTotal={unavailable.has(l.lineKey) ? null : priceLine?.lineTotal ?? null}
        discountPercent={priceLine?.discountPercent}
        gifts={giftsFor(l.lineKey)} locale={locale} dict={dict}
      />
    );
  });
  const head = rows.slice(0, more?.after);
  const tail = rows.slice(head.length);
  // Loose gifts close the whole list, so they end whichever of the two lists is last.
  const looseRows = looseGifts.map((g) => (
    <li key={g.variantId} className="border-b border-neutral-6 py-4"><CartGiftRow gift={g} dict={dict} compact /></li>
  ));
  return (
    <>
      <ul className="flex flex-col">{head}{more?.open ? null : looseRows}</ul>
      {more ? (
        <CollapsibleContent
          id={more.id} keepMounted tabIndex={revealedRef ? -1 : undefined}
          render={<ul ref={revealedRef} className={revealedRef ? 'flex flex-col focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none' : 'flex flex-col'} />}
        >
          {tail}{more.open ? looseRows : null}
        </CollapsibleContent>
      ) : null}
    </>
  );
}

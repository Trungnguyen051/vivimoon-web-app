'use client';
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { Collapsible, CollapsibleTrigger } from '@/components/ui/collapsible';
import { OrderStatusPill } from '@/components/commerce/order-status-pill';
import { cartLineOf } from '@/components/commerce/history-cart-line';
import type { HistoryLine } from '@/components/commerce/history-lines';
import type { OrderLineDict } from '@/components/commerce/order-item-row';
import { CancelOrderDialog, useLiveOrder, useReceived } from '@/components/commerce/cancel-order-dialog';
import { useBuyAgain } from '@/components/commerce/use-buy-again';
import { CheckoutOrderLines } from '@/app/[locale]/checkout/(flow)/checkout-order-lines';
import type { Order } from '@/lib/api/schemas/orders';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { markOpenedFromList } from '@/lib/orders/back-to-list';
import { isPlainClick } from '@/lib/utils/plain-click';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';

/** Only the words the card reads cross to the client, not the whole dictionary: `orderCardDict` (orders-view) builds it. */
export type OrderCardDict = OrderLineDict & {
  orders: Pick<Dictionary['orders'], 'card' | 'display' | 'cancel' | 'received' | 'buyAgain' | 'buyAgainLeftOut' | 'buyAgainNeedsRx'>;
  common: Pick<Dictionary['common'], 'close'>;
};

/** Lines the card shows before "Xem thêm" (note `1295:29419`: the first two). */
const VISIBLE_LINES = 2;

/**
 * One order of the order history (`Account/ Order card`, desktop `1295:28419`, mobile `1355:25381`): the code, the status pill, the date
 * and item count, the first two lines as checkout draws them with "Xem thêm" for the rest, the total and the buttons the order allows.
 * The card holds no status rule: it draws "Huỷ đơn hàng" with `cancel` (a pop-up asks why), "Đã nhận được hàng" with `received`, "Mua lại"
 * with `buy-again`, and "Xem chi tiết" always. `return` is never drawn on the card (designer answer 5). Cancelling or receiving shows the
 * order the route answered on this card where it is, whatever tab the list is on. For the member's whole list use `OrdersView`.
 *
 * @summary An order of the history: code, pill, date, two lines, total and the buttons its actions allow.
 */
export function OrderCard({ order: read, lines, locale, dict }: { order: Order; lines: HistoryLine[]; locale: Locale; dict: OrderCardDict }) {
  const t = dict.orders;
  const [order, setOrder] = useLiveOrder(read);
  const [cancelling, setCancelling] = useState(false);
  const detailsRef = useRef<HTMLAnchorElement>(null);
  const { busy: receiving, received } = useReceived(order.id, setOrder, t.received);
  const [expanded, setExpanded] = useState(false);
  const moreId = useId();
  const revealedRef = useRef<HTMLUListElement>(null);
  // "Xem thêm" goes away once pressed, so focus moves to what it revealed.
  useEffect(() => { if (expanded) revealedRef.current?.focus(); }, [expanded]);
  const buyAgain = useBuyAgain(lines, locale, { leftOut: t.buyAgainLeftOut, needsRx: t.buyAgainNeedsRx });

  const shown = expanded ? lines : lines.slice(0, VISIBLE_LINES);
  const itemCount = order.lines.reduce((n, l) => n + l.quantity, 0);
  const status = DISPLAY_STATUS[order.status];
  const detailHref = `/${locale}/account/orders/${order.id}`;
  // The detail's back link returns to this list (its tab, page and scroll) only when the detail was opened from here.
  const opened = (e: React.MouseEvent) => { if (isPlainClick(e)) markOpenedFromList(detailHref); };

  // A Gift tied to a line hidden behind "Xem thêm" waits for that line; one tied to no line of the order shows at once.
  const productOf = (l: HistoryLine) => l.product?.id ?? l.variantId;
  const shownProducts = new Set(shown.map(productOf));
  const orderProducts = new Set(lines.map(productOf));
  const gifts = (order.gifts ?? []).filter((g) => !g.forProductId || shownProducts.has(g.forProductId) || !orderProducts.has(g.forProductId));

  // The drawn order is cancel, details, received, buy again (1295:28284); the last one drawn is the filled button.
  const cancelDrawn = order.actions.includes('cancel');
  const receivedDrawn = order.actions.includes('received');
  const buyAgainDrawn = order.actions.includes('buy-again');
  const detailsLook = receivedDrawn || buyAgainDrawn ? 'outline' : 'solid';
  const wide = 'max-lg:flex-1 lg:w-39';

  return (
    <article className="overflow-clip rounded-3xl border border-neutral-5 bg-white shadow-card-1">
      <div className="flex flex-col gap-2 p-4 lg:px-6 lg:py-5">
        {/* The code stays whole: one too long to stand beside the pill sends it to a line of its own. */}
        <div className="flex flex-wrap items-start gap-1">
          <Link href={detailHref} onClick={opened} className="flex-1 text-body-18 text-neutral-1 hover:underline lg:flex-none">
            {fill(t.card.code, { code: order.code })}
          </Link>
          <OrderStatusPill status={status} label={t.display[status]} />
        </div>
        <p className="text-body-14 text-neutral-3">
          {fill(t.card.placedOn, { date: formatDate(order.placedAt) })} · {fillCount(t.card.items, itemCount, locale)}
        </p>
      </div>
      <div className="h-px bg-neutral-5" />

      <Collapsible open={expanded} onOpenChange={setExpanded} className="px-4 lg:px-6">
        <CheckoutOrderLines
          lines={lines.map(cartLineOf)} priced={{ lines: order.lines, gifts }} locale={locale} dict={dict}
          more={lines.length > VISIBLE_LINES ? { id: moreId, after: VISIBLE_LINES, open: expanded } : undefined} revealedRef={revealedRef}
        />
        {lines.length > shown.length ? (
          <CollapsibleTrigger aria-controls={moreId} render={<Button variant="link" size="sm" className="mb-4" />}>
            {fillCount(t.card.showMore, lines.length - shown.length, locale)}
          </CollapsibleTrigger>
        ) : null}
      </Collapsible>

      <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:gap-2 lg:px-6">
        <p className="flex items-center gap-2">
          <span className="text-body-16 text-neutral-2">{t.card.total}</span>
          <span className="text-title-24 text-neutral-1">{formatPrice(order.totals.total, order.totals.currency, locale)}</span>
        </p>
        <div className="flex gap-2 lg:ml-auto">
          {cancelDrawn ? (
            <Button variant="outline" tone="red" size="lg" aria-label={t.cancel.action} className="max-lg:flex-1" onClick={() => setCancelling(true)}>
              <ShortLabel long={t.cancel.action} short={t.cancel.actionShort} />
            </Button>
          ) : null}
          <Link ref={detailsRef} href={detailHref} onClick={opened} aria-label={t.card.details} className={cn(buttonVariants({ variant: detailsLook, size: 'lg' }), wide)}>
            <ShortLabel long={t.card.details} short={t.card.detailsShort} />
          </Link>
          {receivedDrawn ? (
            <Button size="lg" aria-label={t.received.action} disabled={receiving} className="max-lg:flex-1 lg:min-w-39" onClick={received}>
              <ShortLabel long={t.received.action} short={t.received.actionShort} />
            </Button>
          ) : null}
          {buyAgainDrawn ? <Button size="lg" className={wide} onClick={buyAgain}>{t.buyAgain}</Button> : null}
        </div>
      </div>
      <CancelOrderDialog
        order={order} open={cancelling} onOpenChange={setCancelling} onCancelled={setOrder}
        dict={t.cancel} closeLabel={dict.common.close} finalFocus={() => detailsRef.current}
      />
    </article>
  );
}

/** A button's words per width: the phone card writes the short one ("Huỷ đơn", "Đã nhận"); the button's `aria-label` is the long one. */
function ShortLabel({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className="lg:hidden" aria-hidden>{short}</span>
      <span className="max-lg:hidden" aria-hidden>{long}</span>
    </>
  );
}

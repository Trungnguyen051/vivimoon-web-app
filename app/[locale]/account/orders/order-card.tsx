'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { OrderStatusPill } from '@/components/commerce/order-status-pill';
import type { HistoryLine } from '@/components/commerce/history-lines';
import { useBuyAgain } from '@/components/commerce/use-buy-again';
import { CheckoutOrderLines } from '@/app/[locale]/checkout/(flow)/checkout-order-lines';
import type { CartLine } from '@/features/cart/cart.types';
import type { Order } from '@/lib/api/schemas/orders';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';

/** Lines the card shows before "Xem thêm" (note `1295:29419`: the first two). */
const VISIBLE_LINES = 2;

/** An order line as checkout's `OrderItemRow` reads it: the catalogue facts when the variant is still sold, else what the order kept. */
function cartLineOf(l: HistoryLine): CartLine {
  return {
    lineKey: l.lineKey, productId: l.product?.id ?? l.variantId, variantId: l.variantId, name: l.product?.name ?? l.variantId,
    sku: l.product?.sku ?? '', color: l.product?.color, unitPrice: l.unitPrice, currency: l.currency, quantity: l.quantity,
    image: l.product?.image, variantLabel: l.variantLabel, purchaseUnit: l.purchaseUnit, rx: l.rx,
  };
}

/**
 * One order of the order history (`Account/ Order card`, desktop `1295:28419`, mobile `1355:25381`): the code, the status pill, the date
 * and item count, the first two lines as checkout draws them with "Xem thêm" for the rest, the total and the buttons the order allows.
 * The card holds no status rule: it draws "Mua lại" when the order carries `buy-again`, and "Xem chi tiết" always. `cancel` and
 * `received` are drawn by the cancel ticket; `return` is never drawn on the card (designer answer 5). For the member's whole list use
 * `OrdersView`.
 *
 * @summary An order of the history: code, pill, date, two lines, total and the buttons its actions allow.
 */
export function OrderCard({ order, lines, locale, dict }: { order: Order; lines: HistoryLine[]; locale: Locale; dict: Dictionary }) {
  const t = dict.orders;
  const [expanded, setExpanded] = useState(false);
  const buyAgain = useBuyAgain(lines, locale, t.buyAgainLeftOut);

  const shown = expanded ? lines : lines.slice(0, VISIBLE_LINES);
  const itemCount = order.lines.reduce((n, l) => n + l.quantity, 0);
  const status = DISPLAY_STATUS[order.status];
  const detailHref = `/${locale}/account/orders/${order.id}`;

  // A Gift tied to a line hidden behind "Xem thêm" waits for that line; one tied to no line of the order shows at once.
  const productOf = (l: HistoryLine) => l.product?.id ?? l.variantId;
  const shownProducts = new Set(shown.map(productOf));
  const orderProducts = new Set(lines.map(productOf));
  const gifts = (order.gifts ?? []).filter((g) => !g.forProductId || shownProducts.has(g.forProductId) || !orderProducts.has(g.forProductId));

  // The drawn order is cancel, details, received, buy again (1295:28284); the last one drawn is the filled button.
  const buyAgainDrawn = order.actions.includes('buy-again');
  const detailsLook = buyAgainDrawn ? 'outline' : 'solid';
  const wide = 'max-lg:flex-1 lg:w-39';

  return (
    <article className="overflow-clip rounded-[24px] border border-neutral-5 bg-white shadow-card-1">
      <div className="flex flex-col gap-2 p-4 lg:px-6 lg:py-5">
        <div className="flex items-start gap-1">
          <Link href={detailHref} className="min-w-0 flex-1 text-body-18 text-neutral-1 hover:underline lg:flex-none">
            {fill(t.card.code, { code: order.code })}
          </Link>
          <OrderStatusPill status={status} label={t.display[status]} />
        </div>
        <p className="text-body-14 text-neutral-3">
          {fill(t.card.placedOn, { date: formatDate(order.placedAt) })} · {fillCount(t.card.items, itemCount, locale)}
        </p>
      </div>
      <div className="h-px bg-neutral-5" />

      <div className="px-4 lg:px-6">
        <CheckoutOrderLines
          lines={shown.map(cartLineOf)} priced={{ lines: order.lines.filter((p) => shown.some((l) => l.lineKey === p.lineKey)), gifts }}
          locale={locale} dict={dict}
        />
        {lines.length > shown.length ? (
          <Button variant="link" size="sm" className="mb-4" onClick={() => setExpanded(true)}>
            {fillCount(t.card.showMore, lines.length - shown.length, locale)}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:gap-2 lg:px-6">
        <p className="flex items-center gap-2">
          <span className="text-body-16 text-neutral-2">{t.card.total}</span>
          <span className="text-title-24 text-neutral-1">{formatPrice(order.totals.total, order.totals.currency, locale)}</span>
        </p>
        <div className="flex gap-2 lg:ml-auto">
          {/* The cancel ticket draws "Huỷ đơn hàng" (`cancel`) before this link and "Đã nhận được hàng" (`received`) after it. */}
          <Link href={detailHref} aria-label={t.card.details} className={cn(buttonVariants({ variant: detailsLook, size: 'lg' }), wide)}>
            <span className="lg:hidden" aria-hidden>{t.card.detailsShort}</span>
            <span className="max-lg:hidden" aria-hidden>{t.card.details}</span>
          </Link>
          {buyAgainDrawn ? <Button size="lg" className={wide} onClick={buyAgain}>{t.buyAgain}</Button> : null}
        </div>
      </div>
    </article>
  );
}

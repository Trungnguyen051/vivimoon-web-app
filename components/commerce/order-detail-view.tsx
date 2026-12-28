import Link from 'next/link';
import { CheckoutOrderLines } from '@/app/[locale]/checkout/(flow)/checkout-order-lines';
import { buttonVariants } from '@/components/ui/button';
import type { Order, PublicOrder } from '@/lib/api/schemas/orders';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { shippingMethodName } from '@/lib/orders/shipping-method-name';
import { formatDate, formatPhone } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { addressLine } from './address-book-list';
import { CartTotals } from './cart-totals';
import { cartLineOf } from './history-cart-line';
import type { HistoryLine } from './history-lines';
import { OrderBackLink, OrderDetailActions } from './order-detail-actions';
import { OrderStatusPill } from './order-status-pill';
import { OrderStatusTimeline } from './order-status-timeline';

/** Where an order is drawn in full: the member's detail (`1295:28765`, `1355:25857`) or the tracking result (`1075:1526`, `2301:66689`). */
type OrderPlace = 'detail' | 'tracking';

/** A card of the detail: bordered, shadowed from desktop (`Card/1`); the phone's status and delivery cards are flat and 16px round. */
const CARD = 'overflow-clip border border-neutral-5 bg-white';
const CARD_TITLE = 'text-body-16 text-neutral-1 lg:text-body-20';

/**
 * Where the two places' spacing differs. `view` is the room over the detail's back link. The rest is the tracking result's as its frames
 * draw it (`1329:71550`, `2301:66735`, `2301:66738`).
 * shortcut: the detail's frames draw those measures too, but the detail was not to change (#468); drop its set when its baselines may move.
 */
const SPACING = {
  detail: { view: 'max-lg:pt-2', statusTitle: 'lg:pb-5', lines: '', totals: '' },
  tracking: { view: '', statusTitle: 'lg:pb-6', lines: 'max-lg:[&>ul]:gap-4', totals: 'max-lg:[&>div:first-child]:gap-3 max-lg:[&>div:last-child]:items-start' },
} as const satisfies Record<OrderPlace, Record<string, string>>;

/** A cancelled or returned order draws no steps, so no empty card either. */
export const drawsSteps = (status: Order['status']) => DISPLAY_STATUS[status] !== 'cancelled' && DISPLAY_STATUS[status] !== 'returned';

/**
 * The order's code and the date it was placed. Its loading screen draws them too, as a `p`, so the page keeps one heading.
 *
 * @summary The code and date over an order's cards, in `OrderDetailView` and in its loading screen.
 */
export function OrderHeading({ as: Title, order, dict }: { as: 'h1' | 'h2' | 'p'; order: Pick<Order, 'code' | 'placedAt'>; dict: Dictionary }) {
  return (
    // In its row it takes the room the pill leaves; only a code with no break left in it sends the pill to a line of its own.
    <div className="flex flex-1 flex-col gap-1">
      {/* Balanced as every heading is (`app/globals.css`), so the `p` breaks where the `h1` does. */}
      {/* The tracking result's takes the focus after a search (`LookupAnswer`). */}
      <Title tabIndex={Title === 'h2' ? -1 : undefined} className="text-title-20 text-balance text-neutral-1 outline-none lg:text-title-32">{fill(dict.orders.card.code, { code: order.code })}</Title>
      <p className="text-body-12 text-neutral-3 lg:text-body-16 lg:text-neutral-2">{dict.orderDetail.placedOn}: {formatDate(order.placedAt)}</p>
    </div>
  );
}

/**
 * One order in full, as the member's detail (`1295:28765`, `1355:25857`) and the tracking result (`1075:1526`, `2301:66689`) show it: the
 * code, the date and the status pill, then the cards "Trạng thái đơn hàng", "Sản phẩm" with the totals and "Thông tin giao hàng". The two
 * differ in the back link and the Order Actions (the detail's) and the one button to the order's full page (the tracking result's, for its
 * owner). It takes the read and its catalogue lines as props (`withProducts`), so a story renders it with mock
 * data, and holds no status rule: the detail's buttons are the `actions` the member's read carries, the tracking result's is `ownedByViewer`.
 * To show a cancel or a received in place wrap it in `OrderDetail`, which holds the answered order.
 *
 * Use `OrderCard` for an order in the history list.
 *
 * @summary The order in full: header, status timeline, lines with totals, delivery card, and the buttons of its place.
 */
export function OrderDetailView(props: {
  lines: HistoryLine[];
  locale: Locale;
  dict: Dictionary;
} & (
  | {
      /** The member's detail, `1295:28765` and `1355:25857`: the page's `h1`, the back link and the Order Actions. */
      place: 'detail';
      order: Order;
      /** Gets the order a cancel or "Đã nhận được hàng" answered; `OrderDetail` holds it and passes it back as `order`. */
      onOrder: (order: Order) => void;
    }
  | {
      /** The tracking result, `1075:1526` and `2301:66689`: an `h2` under the page's own `h1`. */
      place: 'tracking';
      order: PublicOrder;
    }
)) {
  const { place, order, lines, locale, dict } = props;
  const spacing = SPACING[place];
  const t = dict.orderDetail;
  const itemCount = order.lines.reduce((sum, l) => sum + l.quantity, 0);
  const status = DISPLAY_STATUS[order.status];
  const { address, totals } = order;
  const delivery: { id: string; label: string; value: string | undefined; className?: string }[] = [
    // Absent from a masked read, which says nothing of who the order is for (ADR-0022).
    ...(address ? [
      { id: 'recipient', label: t.recipient, value: address.recipient },
      { id: 'phone', label: t.phone, value: formatPhone(address.phone) },
      { id: 'address', label: t.address, value: addressLine(address) },
    ] : []),
    { id: 'shipping', label: t.shippingMethod, value: order.shippingMethod && shippingMethodName(order.shippingMethod, dict) },
    // Desktop draws no "Nền tảng": its layer is hidden (`1295:28975`), a phone draws it above the waybill (`1355:25956`).
    ...(order.salesChannel ? [{ id: 'channel', label: t.salesChannel, value: order.salesChannel, className: 'lg:hidden' }] : []),
    { id: 'carrier', label: t.carrierTrackingCode, value: order.carrierTrackingCode },
  ];

  return (
    <div className={cn('flex flex-col gap-4 lg:gap-6', spacing.view)}>
      {place === 'detail' ? <OrderBackLink locale={locale} label={dict.orders.title} /> : null}

      <div className="flex flex-wrap items-start justify-between gap-4 lg:items-center">
        <OrderHeading as={place === 'detail' ? 'h1' : 'h2'} order={order} dict={dict} />
        <OrderStatusPill status={status} label={dict.orders.display[status]} />
      </div>

      {drawsSteps(order.status) ? (
        <section data-arrive aria-labelledby="order-status" className={cn(CARD, 'rounded-2xl p-4 lg:rounded-[20px] lg:px-8 lg:pt-5 lg:pb-8 lg:shadow-card-1')}>
          <h2 id="order-status" className={cn(CARD_TITLE, 'pb-3', spacing.statusTitle)}>{t.status}</h2>
          <OrderStatusTimeline status={order.status} dict={dict} />
        </section>
      ) : null}

      <section data-arrive aria-labelledby="order-lines" className={cn(CARD, 'rounded-[20px] shadow-card-1')}>
        <h2 id="order-lines" className={cn(CARD_TITLE, 'border-b border-neutral-6 p-4 lg:px-6')}>{t.lineItems}</h2>
        <div className={cn('p-4 lg:px-6 lg:py-5 lg:[&>ul>li:last-child]:border-b-0', spacing.lines)}>
          <CheckoutOrderLines
            lines={lines.map(cartLineOf)} priced={{ lines: order.lines, gifts: order.gifts ?? [] }} locale={locale} dict={dict}
          />
        </div>
        <CartTotals
          subtotal={totals.subtotal} subtotalCount={itemCount} saved={totals.discount} shipping={totals.shipping} total={totals.total}
          currency={totals.currency} locale={locale} dict={dict} className={cn('gap-3 bg-neutral-6 px-6 py-4 lg:gap-3', spacing.totals)}
        />
      </section>

      <section data-arrive aria-labelledby="order-delivery" className={cn(CARD, 'rounded-2xl lg:rounded-[20px] lg:shadow-card-1')}>
        <h2 id="order-delivery" className={cn(CARD_TITLE, 'p-4 max-lg:pb-3 lg:border-b lg:border-neutral-6 lg:px-6')}>{t.delivery}</h2>
        <dl className="grid gap-3 px-4 pb-4 lg:grid-cols-2 lg:gap-x-6 lg:gap-y-5 lg:px-6 lg:pt-5 lg:pb-6">
          {delivery.map(({ id, label, value, className }) => (
            <div key={id} className={cn('flex min-w-0 flex-col gap-0.5 lg:gap-1', className)}>
              <dt className="text-body-12 text-neutral-3 lg:text-body-14">{label}</dt>
              <dd className="text-body-14 text-neutral-1 lg:text-body-16">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </section>

      {props.place === 'detail' ? (
        <OrderDetailActions
          order={props.order} actions={props.order.actions} lines={lines} locale={locale} onOrder={props.onOrder}
          dict={{ buyAgain: dict.orders.buyAgain, leftOut: dict.orders.buyAgainLeftOut, needsRx: dict.orders.buyAgainNeedsRx, return: t.return, cancel: dict.orders.cancel, received: dict.orders.received, close: dict.common.close }}
        />
      ) : props.order.ownedByViewer ? (
        // Not read ahead: that would spend the tier-up notice, as in the Account Menu.
        <Link href={`/${locale}/account/orders/${encodeURIComponent(order.id)}`} prefetch={false} className={cn(buttonVariants({ size: 'lg' }), 'lg:self-end')}>
          <span className="lg:hidden">{dict.tracking.openOrder}</span>
          <span className="max-lg:hidden">{dict.tracking.openOrderDesktop}</span>
        </Link>
      ) : null}
    </div>
  );
}

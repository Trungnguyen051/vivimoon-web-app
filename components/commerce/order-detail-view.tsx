import { CheckoutOrderLines } from '@/app/[locale]/checkout/(flow)/checkout-order-lines';
import type { Order, OrderAction, PublicOrder } from '@/lib/api/schemas/orders';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { shippingMethodName } from '@/lib/orders/shipping-method-name';
import { formatDate, formatPhone } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { CartTotals } from './cart-totals';
import { cartLineOf } from './history-cart-line';
import type { HistoryLine } from './history-lines';
import { OrderBackLink, OrderDetailActions } from './order-detail-actions';
import { OrderStatusPill } from './order-status-pill';
import { OrderStatusTimeline } from './order-status-timeline';

/** A card of the detail: bordered, shadowed from desktop (`Card/1`); the phone's status and delivery cards are flat and 16px round. */
const CARD = 'overflow-clip border border-neutral-5 bg-white';
const CARD_TITLE = 'text-body-16 text-neutral-1 lg:text-body-20';

/**
 * One order in full, as the member's detail (`1295:28765`, `1355:25857`) and the tracking result show it: the back link, the code, the date
 * and the status pill, the cards "Trạng thái đơn hàng", "Sản phẩm" with the totals and "Thông tin giao hàng", then the order's actions.
 * It takes the read and its catalogue lines as props (`withProducts`), so a story renders it with mock data, and holds no status rule:
 * the buttons are the `actions` the member's read carries; the tracking result's public order carries none, so it draws no bar.
 * To show a cancel or a received in place wrap it in `OrderDetail`, which holds the answered order.
 * The back link shows for a signed-in member only.
 *
 * Use `OrderCard` for an order in the history list.
 *
 * @summary The order detail: header, status timeline, lines with totals, delivery card and the allowed actions.
 */
export function OrderDetailView({ order, lines, locale, dict, signedIn, titleAs: Title = 'h1', onOrder }: {
  /** The member's `Order` or the tracking result's `PublicOrder`; only the first has `actions`. */
  order: PublicOrder & { actions?: OrderAction[] };
  lines: HistoryLine[];
  locale: Locale;
  dict: Dictionary;
  signedIn: boolean;
  /** The code's heading level: the tracking page has its own `h1`. */
  titleAs?: 'h1' | 'h2';
  /**
   * Gets the order a cancel or "Đã nhận được hàng" answered. A view that shows `actions` (the member's detail, `OrderDetail`) holds the
   * answer and passes it back as `order`; a read-only view (the tracking result) passes none and draws no actions.
   */
  onOrder?: (order: Order) => void;
}) {
  const t = dict.orderDetail;
  const itemCount = order.lines.reduce((sum, l) => sum + l.quantity, 0);
  const status = DISPLAY_STATUS[order.status];
  const { address, totals } = order;
  const delivery: { id: string; label: string; value: string | undefined; className?: string }[] = [
    { id: 'recipient', label: t.recipient, value: address.recipient },
    { id: 'phone', label: t.phone, value: formatPhone(address.phone) },
    { id: 'address', label: t.address, value: [address.line1, address.ward, address.province].join(', ') },
    { id: 'shipping', label: t.shippingMethod, value: order.shippingMethod && shippingMethodName(order.shippingMethod, dict) },
    // Desktop draws no "Nền tảng": its layer is hidden (`1295:28975`), a phone draws it above the waybill (`1355:25956`).
    ...(order.salesChannel ? [{ id: 'channel', label: t.salesChannel, value: order.salesChannel, className: 'lg:hidden' }] : []),
    { id: 'carrier', label: t.carrierTrackingCode, value: order.carrierTrackingCode },
  ];

  return (
    <div className="flex flex-col gap-4 max-lg:pt-2 lg:gap-6">
      {signedIn ? <OrderBackLink locale={locale} label={dict.orders.title} /> : null}

      <div className="flex items-start justify-between gap-4 lg:items-center">
        <div className="flex flex-col gap-1">
          <Title className="text-title-20 text-neutral-1 lg:text-title-32">{fill(dict.orders.card.code, { code: order.code })}</Title>
          <p className="text-body-12 text-neutral-3 lg:text-body-16 lg:text-neutral-2">{t.placedOn}: {formatDate(order.placedAt)}</p>
        </div>
        <OrderStatusPill status={status} label={dict.orders.display[status]} />
      </div>

      {/* A cancelled or returned order draws no steps, so no empty card either. */}
      {status !== 'cancelled' && status !== 'returned' ? (
        <section aria-labelledby="order-status" className={cn(CARD, 'rounded-2xl p-4 lg:rounded-[20px] lg:px-8 lg:pt-5 lg:pb-8 lg:shadow-card-1')}>
          <h2 id="order-status" className={cn(CARD_TITLE, 'pb-3 lg:pb-5')}>{t.status}</h2>
          <OrderStatusTimeline status={order.status} dict={dict} />
        </section>
      ) : null}

      <section aria-labelledby="order-lines" className={cn(CARD, 'rounded-[20px] shadow-card-1')}>
        <h2 id="order-lines" className={cn(CARD_TITLE, 'border-b border-neutral-6 p-4 lg:px-6')}>{t.lineItems}</h2>
        <div className="p-4 lg:px-6 lg:py-5 lg:[&>ul>li:last-child]:border-b-0">
          <CheckoutOrderLines
            lines={lines.map(cartLineOf)} priced={{ lines: order.lines, gifts: order.gifts ?? [] }} locale={locale} dict={dict}
          />
        </div>
        <CartTotals
          subtotal={totals.subtotal} subtotalCount={itemCount} saved={totals.discount} shipping={totals.shipping} total={totals.total}
          currency={totals.currency} locale={locale} dict={dict} className="gap-3 bg-neutral-6 px-6 py-4 lg:gap-3"
        />
      </section>

      <section aria-labelledby="order-delivery" className={cn(CARD, 'rounded-2xl lg:rounded-[20px] lg:shadow-card-1')}>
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

      {/* Only a view that holds the answer draws actions: a function prop from the tracking page (a Server Component) answers 500. */}
      {onOrder ? (
        <OrderDetailActions
          order={order} actions={order.actions ?? []} lines={lines} locale={locale} onOrder={onOrder}
          dict={{ buyAgain: dict.orders.buyAgain, leftOut: dict.orders.buyAgainLeftOut, return: t.return, cancel: dict.orders.cancel, received: dict.orders.received, close: dict.common.close }}
        />
      ) : null}
    </div>
  );
}

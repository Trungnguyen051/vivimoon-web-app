import { notFound } from 'next/navigation';
import { OrderOutline } from '@/components/commerce/account-outlines';
import { OrderHeading, drawsSteps } from '@/components/commerce/order-detail-view';
import { OrderStatusPill } from '@/components/commerce/order-status-pill';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { AccountOutlines } from '../../account-loading';
import { readOrder } from './read-order';
import { SessionEnded } from '../../session-ended';

/**
 * What stands above the loading screen: an order that is not the member's is still answered 404, as the loading screen's first byte
 * fixes the answer at 200 (spec #585). The order's code and date go into the loading screen, so they are in the first HTML.
 */
export default async function OrderLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const order = await readOrder(id);
  // Signed out: the account layout shows the empty frame with the pop-up (spec #343).
  if (!order) return <SessionEnded />;
  const dict = getDictionary(locale);
  const status = DISPLAY_STATUS[order.status];
  return (
    <AccountOutlines
      value={{
        order: (
          <OrderOutline
            heading={<OrderHeading as="p" order={order} dict={dict} />}
            pill={<OrderStatusPill status={status} label={dict.orders.display[status]} />}
            hasSteps={drawsSteps(order.status)}
            lineCount={order.lines.length}
            giftCount={order.gifts?.length ?? 0}
          />
        ),
      }}
    >
      {children}
    </AccountOutlines>
  );
}

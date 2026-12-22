'use client';
import type { ComponentProps } from 'react';
import { RefreshAfterActions, useLiveOrder } from '@/components/commerce/cancel-order-dialog';
import { OrderDetailView } from '@/components/commerce/order-detail-view';
import type { Order } from '@/lib/api/schemas/orders';

/**
 * The member's order detail: `OrderDetailView` showing the order the server read, and, after "Huỷ đơn hàng" or "Đã nhận được hàng", the
 * order the route answered, where it is (pill, timeline and buttons). A reload or Back reads the order again on the server.
 *
 * @summary The account's order detail, which shows a cancel or a received in place.
 */
export function OrderDetail({ order: read, ...view }: { order: Order } & Pick<ComponentProps<typeof OrderDetailView>, 'lines' | 'locale' | 'dict'>) {
  const [order, setOrder] = useLiveOrder(read);
  return (
    <>
      <RefreshAfterActions />
      <OrderDetailView place="detail" order={order} onOrder={setOrder} {...view} />
    </>
  );
}

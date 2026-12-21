import { cn } from '@/lib/utils/cn';
import type { DisplayStatus } from '@/lib/orders/display-status';

/**
 * The pill colours per display status (frames 1295:28284 and 1355:25320): grey for "Chờ xác nhận" and "Đang đóng gói", black for
 * "Đang giao", a green tint for "Đã giao", a red tint for "Đã huỷ", and the neutral grey for a returned order, which draws no pill of its own.
 */
const LOOK: Record<DisplayStatus, string> = {
  pending: 'bg-neutral-5 text-neutral-2',
  packing: 'bg-neutral-5 text-neutral-2',
  shipping: 'bg-neutral-1 text-white',
  // The text is darker than the drawn #57AF53 (2.3:1 on its tint): the standards' accessibility check holds the fix in the component.
  delivered: 'bg-green-2 text-[#2F6F2C]',
  cancelled: 'bg-red-1 text-red-2',
  returned: 'bg-neutral-5 text-neutral-2',
};

/**
 * An order's status as a pill: grey, black, green or red by display status (ADR 0039). `label` is the dictionary's text for the
 * status; the caller maps the order's status through `DISPLAY_STATUS`. Smaller type on a phone, as `Account/ Order status` draws it.
 *
 * Use the kit `Badge` for a small label that is not an order status.
 *
 * @summary The order status pill of the order card and the order detail.
 */
export function OrderStatusPill({ status, label, className }: { status: DisplayStatus; label: string; className?: string }) {
  return (
    <span
      data-status={status}
      className={cn('inline-flex shrink-0 items-center rounded-full px-2 pt-0.5 pb-1 text-body-12 lg:px-3 lg:py-1 lg:text-body-14', LOOK[status], className)}
    >
      {label}
    </span>
  );
}

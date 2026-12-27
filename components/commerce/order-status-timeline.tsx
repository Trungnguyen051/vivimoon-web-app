import { Check } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';
import { DISPLAY_STATUS, type DisplayStatus } from '@/lib/orders/display-status';
import type { OrderStatus } from '@/lib/orders/statuses';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/** The steps, in the order they happen (ADR 0039): the four display statuses on the way (designer answer 32). */
const STEPS = ['pending', 'packing', 'shipping', 'delivered'] as const satisfies DisplayStatus[];

/**
 * An order's progress as four steps, across on desktop and down on a phone, the same on the member's detail (`1295:28902`, `1355:25891`)
 * and the tracking result (`1329:71554`, `2301:66696`). Steps before the current one are filled with a tick, the current one is a ring
 * with a dot, the rest are empty. The step comes from the display status, so the two carrier legs read as "Đang giao". A cancelled or
 * returned order is not a point on the way: it draws nothing (its pill says it).
 *
 * Departs from Figma: `1295:28765` and `1138:11786` still end in "Đã nhận", which the designer's answer 32 replaces with "Đã giao".
 *
 * Use `OrderStatusPill` for the status as a label.
 *
 * @summary The order's timeline: across on desktop, down on a phone, for the member's detail and the tracking result.
 */
export function OrderStatusTimeline({ status, dict, className }: {
  status: OrderStatus;
  dict: Dictionary;
  className?: string;
}) {
  const current = STEPS.findIndex((id) => id === DISPLAY_STATUS[status]);
  if (current < 0) return null;

  return (
    <ol aria-label={dict.orderDetail.status} className={cn('flex flex-col lg:flex-row', className)}>
      {STEPS.map((id, i) => {
        const state = i === current ? 'current' : i < current ? 'done' : 'upcoming';
        const last = i === STEPS.length - 1;
        // Dark before a step once the way has reached it, after it once the way has passed it.
        const before = i <= current ? 'bg-neutral-1' : 'bg-neutral-5';
        const after = i < current ? 'bg-neutral-1' : 'bg-neutral-5';
        return (
          <li
            key={id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}
            className="flex gap-3 lg:flex-1 lg:flex-col lg:items-center"
          >
            {/* The marker with its lines: a column on a phone (the line under the marker), a row on desktop (a line each side). */}
            <span aria-hidden className="flex flex-col items-center lg:w-full lg:flex-row">
              <span className={cn('max-lg:hidden lg:h-0.5 lg:flex-1', before, i === 0 && 'lg:invisible')} />
              <span
                className={cn(
                  'flex size-6 shrink-0 items-center justify-center rounded-full lg:size-9',
                  state === 'done' && 'bg-neutral-1 text-white',
                  state === 'current' && 'border-2 border-neutral-1 bg-white',
                  state === 'upcoming' && 'border border-neutral-5 bg-white lg:bg-neutral-6',
                )}
              >
                {state === 'done' ? <Check className="size-3.5 lg:size-4.5" /> : null}
                {state === 'current' ? <span className="size-2 rounded-full bg-neutral-1 lg:size-3" /> : null}
              </span>
              <span className={cn('h-4 w-0.5 lg:h-0.5 lg:w-auto lg:flex-1', after, last && 'max-lg:hidden lg:invisible')} />
            </span>
            <span className={cn('pt-0.5 text-body-14 lg:w-full lg:pt-0 lg:text-center lg:text-body-16', state === 'upcoming' ? 'text-neutral-3' : 'text-neutral-1')}>
              {dict.orders.display[id]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

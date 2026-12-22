import { Check } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';
import { DISPLAY_STATUS, type DisplayStatus } from '@/lib/orders/display-status';
import type { OrderStatus } from '@/lib/orders/statuses';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/** Where an order is drawn in full: the member's detail (`1295:28765`, `1355:25857`) or the tracking result (`1075:1526`, `2301:66689`). */
export type OrderPlace = 'detail' | 'tracking';

/** One step: its words on each width; `desktop: null` is a step only a phone draws. */
type Step = { id: DisplayStatus | 'paid'; phone: string; desktop: string | null };

/** The steps of each place, in the order they happen (ADR 0039) and the words of its own frames. */
function stepsOf(place: OrderPlace, dict: Dictionary): Step[] {
  const { pending, packing, shipping, delivered } = dict.orders.display;
  const { placedStep, paidStep, receivedStep } = dict.orderDetail;
  const between: Step[] = [
    { id: 'packing', phone: packing, desktop: packing },
    { id: 'shipping', phone: shipping, desktop: shipping },
  ];
  return place === 'detail'
    ? [{ id: 'pending', phone: pending, desktop: pending }, ...between, { id: 'delivered', phone: delivered, desktop: receivedStep }]
    : [
        { id: 'pending', phone: placedStep, desktop: pending },
        { id: 'paid', phone: paidStep, desktop: null },
        ...between,
        { id: 'delivered', phone: receivedStep, desktop: delivered },
      ];
}

/**
 * An order's progress as steps, across on desktop and down on a phone, each place and width in its own frame's words. The member's
 * detail has four (desktop `1295:28902`, mobile `1355:25891`); the tracking result four on desktop (`1329:71554`) and five on a phone
 * (`2301:66696`), with "Đã thanh toán" among them. Steps before the current one are filled with a tick, the current one is a ring with a
 * dot, the rest are empty. The step comes from the display status, so the two carrier legs read as "Đang giao"; "Đã thanh toán" comes
 * from `paid` alone. A cancelled or returned order is not a point on the way: it draws nothing (its pill says it).
 *
 * Use `OrderStatusPill` for the status as a label.
 *
 * @summary The order's timeline: across on desktop, down on a phone, for the member's detail and the tracking result.
 */
export function OrderStatusTimeline({ place, status, paid = false, dict, className }: {
  /** The detail's frames (`1295:28902`, `1355:25891`) and the tracking result's (`1329:71554`, `2301:66696`) draw different steps. */
  place: OrderPlace;
  status: OrderStatus;
  /** Ticks the tracking result's "Đã thanh toán"; the detail draws no such step. */
  paid?: boolean;
  dict: Dictionary;
  className?: string;
}) {
  const steps = stepsOf(place, dict);
  const current = steps.findIndex(({ id }) => id === DISPLAY_STATUS[status]);
  if (current < 0) return null;

  return (
    <ol aria-label={dict.orderDetail.status} className={cn('flex flex-col lg:flex-row', className)}>
      {steps.map(({ id, phone, desktop }, i) => {
        const state = i === current ? 'current' : (id === 'paid' ? paid : i < current) ? 'done' : 'upcoming';
        const last = i === steps.length - 1;
        // The lines follow the way, not the ticks: dark before a step once the way has reached it, after it once the way has passed it.
        const before = i <= current ? 'bg-neutral-1' : 'bg-neutral-5';
        const after = i < current ? 'bg-neutral-1' : 'bg-neutral-5';
        return (
          <li
            key={id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}
            className={cn('flex gap-3 lg:flex-1 lg:flex-col lg:items-center', desktop === null && 'lg:hidden')}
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
              {desktop === null || desktop === phone ? phone : (
                <>
                  <span className="lg:hidden">{phone}</span>
                  <span className="max-lg:hidden">{desktop}</span>
                </>
              )}
              {/* Its place among the ticked steps would read as paid. */}
              {id === 'paid' && !paid ? <span className="sr-only"> ({dict.orderDetail.paidStepOpen})</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

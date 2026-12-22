'use client';

import type { RefObject } from 'react';
import { Popover as PopoverPrimitive } from '@base-ui/react/popover';

import { cn } from '@/lib/utils/cn';

/**
 * A small floating panel opened by its trigger, on Base UI (shadcn's popover): Escape and a press outside close it, and
 * focus goes back to the trigger. It carries no look; the caller's classes draw it. Inside a dialog, a panel that opens
 * without taking focus must stop Escape itself, or the dialog closes too (see the power hint).
 * For a short label on a control use `Tooltip`, which never opens on a tap; for a task that takes the page over use `Dialog`.
 *
 * @summary Panel anchored to its trigger, dismissed by Escape, a press outside or focus leaving.
 */
function Popover(props: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger(props: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({
  className, side = 'bottom', sideOffset = 4, align = 'center', inline, ...props
}: PopoverPrimitive.Popup.Props & Pick<PopoverPrimitive.Positioner.Props, 'side' | 'sideOffset' | 'align'> & {
  /**
   * Draw the panel inside this element, placed by `className` alone, instead of floating beside the trigger. For a surface
   * that already has its own CSS placement: it keeps it, so its look cannot move. `side`, `align` and `sideOffset` only
   * apply without it.
   */
  inline?: RefObject<HTMLElement | null>;
}) {
  // `contents` takes the portal's and the positioner's boxes out of the layout, so the caller's own classes place the panel.
  return (
    <PopoverPrimitive.Portal container={inline} className={inline ? 'contents' : undefined}>
      <PopoverPrimitive.Positioner side={side} sideOffset={sideOffset} align={align} className={inline ? 'contents' : 'z-50'}>
        <PopoverPrimitive.Popup data-slot="popover-content" className={cn('outline-none', className)} {...props} />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverContent, PopoverTrigger };

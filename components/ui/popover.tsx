'use client';

import type { RefObject } from 'react';
import { Popover as PopoverPrimitive } from '@base-ui/react/popover';

import { cn } from '@/lib/utils/cn';

/**
 * A small floating panel opened by its trigger, on Base UI (shadcn's popover): Escape and a press outside close it, and
 * focus goes back to the trigger. It carries no look; the caller's classes draw it. Inside a dialog, a panel that opens
 * without taking focus must stop Escape itself, or the dialog closes too (see the power hint).
 * With `modal` on the popover and a `PopoverClose` inside the panel, the page behind neither scrolls nor takes focus; add
 * `backdrop` to darken it. For a short label on a control use `Tooltip`, which never opens on a tap; for a task that takes the
 * page over use `Dialog`.
 *
 * @summary Panel anchored to its trigger, dismissed by Escape, a press outside or focus leaving.
 */
function Popover(props: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger(props: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverClose(props: PopoverPrimitive.Close.Props) {
  return <PopoverPrimitive.Close data-slot="popover-close" {...props} />;
}

function PopoverContent({
  className, side = 'bottom', sideOffset = 4, align = 'center', inline, anchor, collisionAvoidance, positionerClassName, backdrop, ...props
}: PopoverPrimitive.Popup.Props & Pick<PopoverPrimitive.Positioner.Props, 'side' | 'sideOffset' | 'align' | 'anchor' | 'collisionAvoidance'> & {
  /**
   * Draw the panel inside this element, placed by `className` alone, instead of floating beside the trigger. For a surface
   * that already has its own CSS placement: it keeps it, so its look cannot move. The props that place the panel only apply
   * without it.
   */
  inline?: RefObject<HTMLElement | null>;
  /** Classes of the box that places the panel, for a panel that is cut off at its anchor's edge or fills a phone's screen. */
  positionerClassName?: string;
  /** Darkens the page behind the panel (Neutral/01 at 60%); a press on it closes. Its props say where it starts, e.g. a `style` with `top`. */
  backdrop?: PopoverPrimitive.Backdrop.Props & { className?: string };
}) {
  // `contents` takes the portal's and the positioner's boxes out of the layout, so the caller's own classes place the panel.
  return (
    <PopoverPrimitive.Portal container={inline} className={inline ? 'contents' : undefined}>
      {backdrop ? (
        <PopoverPrimitive.Backdrop
          data-slot="popover-backdrop"
          {...backdrop}
          className={cn(
            'fixed inset-0 z-50 bg-neutral-1/60 transition-opacity duration-base ease-out data-ending-style:opacity-0 data-ending-style:duration-fast data-ending-style:ease-in-out data-starting-style:opacity-0',
            backdrop.className,
          )}
        />
      ) : null}
      <PopoverPrimitive.Positioner
        side={side} sideOffset={sideOffset} align={align} anchor={anchor} collisionAvoidance={collisionAvoidance}
        className={inline ? 'contents' : cn('z-50', positionerClassName)}
      >
        <PopoverPrimitive.Popup data-slot="popover-content" className={cn('outline-none', className)} {...props} />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverClose, PopoverContent, PopoverTrigger };

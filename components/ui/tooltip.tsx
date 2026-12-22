"use client"

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"

import { cn } from "@/lib/utils/cn"

/**
 * A short label that opens when the pointer rests on its trigger or the trigger takes focus, built on Base UI.
 * Compose with `TooltipTrigger` and `TooltipContent`. Use it to say why a control is off or what an icon does,
 * never for text a member needs to act: a touch screen has no hover. A disabled button takes no focus, so
 * pass a focusable wrapper (`render={<span tabIndex={0} />}`) as the trigger and put the button inside it.
 *
 * @summary Small dark label that opens on hover and focus, above its trigger.
 */
function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 8,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<TooltipPrimitive.Positioner.Props, "side" | "sideOffset">) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner side={side} sideOffset={sideOffset} className="z-50">
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "max-w-[calc(100vw-2rem)] rounded-lg bg-neutral-1 px-3 py-2 text-body-12 text-white transition-opacity duration-fast ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 lg:text-body-14",
            className
          )}
          {...props}
        >
          {children}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipContent, TooltipTrigger }

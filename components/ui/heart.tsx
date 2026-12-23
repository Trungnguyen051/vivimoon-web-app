"use client"

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { Heart as HeartIcon } from "@untitledui/icons"

import { cn } from "@/lib/utils/cn"

const sizes = { small: "size-7 [&_svg]:size-4", big: "size-10 [&_svg]:size-6" } as const

/**
 * The kit's Heart (UI kit › Favorites, #272; shadcn's toggle, on Base UI, #454): a white circle holding a heart, off
 * (outline) or on (filled red). Small is 28 with a 16 icon, big is 40 with a 24 icon. `pressed` draws it on and announces
 * it; the caller's `aria-label` names it. Pass `pressed` always, so that a press changes nothing until the caller does.
 * For a heart that saves a product use `FavoriteButton`; for a button with a text label use `Button`.
 *
 * @summary Round favourite toggle, off or on, small or big.
 */
export function Heart({
  size = "small",
  className,
  ...props
}: Omit<TogglePrimitive.Props, "children" | "pressed" | "defaultPressed"> & {
  /** Filled red heart: the item is a favourite. */
  pressed: boolean
  /** `small` is 28 with a 16 icon (cards), `big` is 40 with a 24 icon (product page). */
  size?: keyof typeof sizes
}) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-white p-1.5 text-neutral-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 aria-pressed:text-red-2 aria-pressed:[&_svg]:fill-current",
        sizes[size],
        className
      )}
      {...props}
    >
      <HeartIcon />
    </TogglePrimitive>
  )
}

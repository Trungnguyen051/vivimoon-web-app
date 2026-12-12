import { Heart as HeartIcon } from "@untitledui/icons"

import { cn } from "@/lib/utils/cn"

/**
 * The kit's Heart (UI kit › Favorites, #272): a white circle holding a heart, off (outline)
 * or on (filled red). Small is 28 with a 16 icon, big is 40 with a 24 icon. The caller's
 * `aria-label` and `aria-pressed` name and state it.
 */
const sizes = { small: "size-7 [&_svg]:size-4", big: "size-10 [&_svg]:size-6" } as const

export function Heart({
  on = false,
  size = "small",
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & { on?: boolean; size?: keyof typeof sizes }) {
  return (
    <button
      type="button"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-white p-1.5 text-neutral-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
        sizes[size],
        on && "text-red-2",
        className
      )}
      {...props}
    >
      <HeartIcon className={cn(on && "fill-current")} />
    </button>
  )
}

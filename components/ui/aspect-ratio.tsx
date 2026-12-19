import * as React from "react"

import { cn } from "@/lib/utils/cn"

/**
 * A box that keeps a fixed width-to-height ratio, for images and media that must not shift the layout.
 * Use plain sizing classes instead when the height is free.
 *
 * @summary Box locked to a width-to-height ratio.
 */
function AspectRatio({
  ratio,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  /** Width divided by height, so `16 / 9` is a widescreen box and `1` is a square. */
  ratio: number
}) {
  return (
    <div
      data-slot="aspect-ratio"
      style={{ "--ratio": ratio } as React.CSSProperties}
      className={cn("relative aspect-(--ratio)", className)}
      {...props}
    />
  )
}

export { AspectRatio }

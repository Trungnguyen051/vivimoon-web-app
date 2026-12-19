"use client"

import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"

import { cn } from "@/lib/utils/cn"

/**
 * A thin rule between groups of content, horizontal by default or vertical. Decorative (hidden from
 * assistive tech) unless `decorative` is false. For spacing alone use margin or gap instead.
 *
 * @summary Thin horizontal or vertical divider line.
 */
function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...props
}: SeparatorPrimitive.Props & {
  /** Hide the rule from assistive tech (the default); set false only when it separates content a screen reader must announce. */
  decorative?: boolean
}) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      // Base UI always exposes the separator to assistive tech; Radix took a
      // `decorative` prop and defaulted to hiding it. Keeping the prop and its
      // default keeps every existing separator as silent as it is today, and
      // still lets a caller ask for a semantic one. Clearing `aria-orientation`
      // alongside the role matches what Radix emitted exactly.
      {...(decorative
        ? { role: "none" as const, "aria-orientation": undefined }
        : {})}
      className={cn(
        "shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        className
      )}
      {...props}
    />
  )
}

export { Separator }

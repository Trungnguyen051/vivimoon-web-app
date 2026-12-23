import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils/cn"

const field =
  "h-10 w-full min-w-0 rounded-xl border border-neutral-4 bg-white px-3 py-1 text-body-14 text-neutral-1 transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-body-14 file:text-foreground placeholder:text-neutral-3 focus-visible:border-neutral-1 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-transparent disabled:bg-neutral-5 disabled:text-neutral-2 disabled:placeholder:text-neutral-2 aria-invalid:border-red-2 lg:h-12 lg:px-4 lg:py-3 lg:text-body-16 lg:file:text-body-16"

/**
 * The kit's text input (#273; shadcn's, on Base UI, #450): white field, Neutral/04 outline, 12px corners; 40px tall on
 * mobile, 48px from `lg`. Focus darkens the outline to Neutral/01 (the kit's "Variant4") and adds
 * Button's focus ring, which the kit doesn't draw but keyboard users need;
 * error is Red/02, disabled is a Neutral/05 fill. `icon` is the kit's optional trailing
 * icon; without it only the `<input>` renders, and `className` lands on it. Inside a form use it under
 * `Field`; for a choice from a list use `Select`, for an OTP code `InputOTP`.
 *
 * @summary Single-line text field with optional trailing icon.
 */
function Input({
  className,
  type,
  icon,
  ...props
}: React.ComponentProps<"input"> & {
  /** Decorative trailing icon (the kit's calendar or search glyph); hidden from assistive tech, so the label must carry the meaning. */
  icon?: React.ReactNode
}) {
  const input = (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(field, icon ? "pr-10 lg:pr-12" : className)}
      {...props}
    />
  )

  if (!icon) return input

  return (
    <span className={cn("relative block w-full", className)}>
      {input}
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-neutral-1 lg:right-4 [&_svg]:size-5 lg:[&_svg]:size-6"
      >
        {icon}
      </span>
    </span>
  )
}

export { Input }

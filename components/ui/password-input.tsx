"use client"

import * as React from "react"
import { Eye, EyeOff } from "@untitledui/icons"

import { cn } from "@/lib/utils/cn"
import { Input } from "@/components/ui/input"

/**
 * The kit's Input with the eye from the sign-in frames (#345): hidden by default with `eye-off`
 * drawn, the eye shows what was typed and hides it again. The eye sits where Input's trailing
 * icon does, but it is a button, so it is named for what it will do (`showLabel`/`hideLabel`,
 * no English default, as Toast's `closeLabel`). A pointer press keeps focus in the field.
 * The frames draw the eye with a 1px stroke at both sizes (24px desktop, 20px mobile).
 *
 * @summary A password field with a show/hide eye; for any other text use Input.
 */
function PasswordInput({
  className,
  showLabel,
  hideLabel,
  disabled,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & { showLabel: string; hideLabel: string }) {
  const [shown, setShown] = React.useState(false)

  return (
    <span className={cn("relative block w-full", className)}>
      <Input {...props} type={shown ? "text" : "password"} disabled={disabled} className="pr-10 lg:pr-12" />
      <button
        type="button"
        aria-label={shown ? hideLabel : showLabel}
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setShown((value) => !value)}
        className="absolute top-1/2 right-3 flex -translate-y-1/2 rounded-sm text-neutral-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:text-neutral-2 lg:right-4 [&_svg]:size-5 [&_svg]:stroke-[1.2] lg:[&_svg]:size-6 lg:[&_svg]:stroke-1"
      >
        {shown ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
      </button>
    </span>
  )
}

export { PasswordInput }

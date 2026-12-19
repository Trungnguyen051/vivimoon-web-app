"use client"

import * as React from "react"

import { cn } from "@/lib/utils/cn"

/**
 * The caption of a form control: 12px on mobile, 14px from `lg`, dimmed when its control is
 * disabled. Inside a form use it through `FieldLabel`; for a heading use a heading element.
 *
 * @summary Caption for a form control.
 */
function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-body-12 text-neutral-1 lg:text-body-14 select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Label }

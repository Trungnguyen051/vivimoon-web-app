"use client"

import * as React from "react"
import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { XClose } from "@untitledui/icons"

import { cn } from "@/lib/utils/cn"

const tones = {
  success: "border-green",
  error: "border-red-2",
  neutral: "border-neutral-1",
} as const

export type ToastTone = keyof typeof tones
export const toastTones = Object.keys(tones) as ToastTone[]

/** The live-region role each tone speaks with: an error interrupts, the rest wait their turn. */
export const toastRole: Record<ToastTone, "status" | "alert"> = { success: "status", error: "alert", neutral: "status" }

export const createToastManager = ToastPrimitive.createToastManager
export const useToastManager = ToastPrimitive.useToastManager

export function ToastProvider(props: ToastPrimitive.Provider.Props) {
  return <ToastPrimitive.Provider {...props} />
}

/** The stack: fixed, always expanded, newest on top. Set its `top` to follow what it has to sit under. */
export function ToastViewport({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Viewport>) {
  const finger = React.useRef(false)

  // Base UI holds the timers after a finger's swipe or tap until the next tap elsewhere. Lifting the finger counts as leaving; said
  // again on click, which comes after the mouse events a browser imitates for a tap (they read as hovering).
  const lifted = (event: React.SyntheticEvent) => {
    if (finger.current) event.currentTarget.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body }))
  }

  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      // z-[60]: above the pop-ups and sheets (z-50), so a toast shows over an open one.
      className={cn(
        "pointer-events-none fixed inset-x-0 top-2 z-[60] flex flex-col items-center gap-2 px-4 lg:right-10 lg:left-auto lg:items-end lg:px-0",
        className
      )}
      {...props}
      onPointerDown={(event) => { finger.current = event.pointerType === "touch" }}
      onPointerUp={lifted}
      onClick={lifted}
    />
  )
}

/**
 * shadcn's toast (`base-nova`, on Base UI's Toast) in the kit's look (UI kit › Feedback & Status, #272). The box of one toast: the
 * left edge is 4px in the colour of `toast.type`; a thin border, 14px text and 343 wide below `lg`, a 2px border, 16px text and 360
 * wide from it. Put `ToastContent` with `ToastTitle` and `ToastClose` inside, under a `ToastProvider`. Site code never renders these:
 * it calls `showToast`, and the one `Toaster` draws the queue. For a message that stays in the page use an inline `FieldError` or
 * alert instead.
 *
 * @summary Transient message box in success, error or neutral tone.
 */
export function Toast({ toast, className, ...props }: ToastPrimitive.Root.Props) {
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      toast={toast}
      swipeDirection={["up", "right"]}
      // Not Base UI's `dialog`: a toast is no pop-up, and would count as one to a screen reader's dialog list. It is announced by the live regions.
      role="group"
      aria-modal={undefined}
      // Base UI hides an urgent toast's box while its close button can still be focused (axe `aria-hidden-focus`). Show it, and
      // keep the polite region from reading it: the urgent copy already has.
      aria-hidden={undefined}
      aria-live={toast.priority === "high" ? "off" : undefined}
      className={cn(
        "pointer-events-auto w-[343px] max-w-full touch-none rounded-2xl border border-l-4 bg-white text-body-14 text-neutral-1 shadow-card-1 select-none",
        "lg:w-[360px] lg:border-2 lg:border-l-4 lg:text-body-16",
        // Drops 12px and fades in over base, fades out over fast (#310); a swipe follows the finger and leaves the way it went.
        "[transform:translate(var(--toast-swipe-movement-x),var(--toast-swipe-movement-y))] transition-[opacity,translate,transform] duration-base ease-out",
        "data-starting-style:-translate-y-3 data-starting-style:opacity-0",
        "data-ending-style:-translate-y-3 data-ending-style:opacity-0 data-ending-style:duration-fast data-ending-style:ease-in-out",
        "data-ending-style:data-[swipe-direction=up]:-translate-y-full",
        "data-ending-style:data-[swipe-direction=right]:translate-x-full data-ending-style:data-[swipe-direction=right]:translate-y-0",
        // Past the limit a toast is unseen until there is room again. It keeps its place at the bottom: taken out of the
        // column it would jump over the newest.
        "data-limited:pointer-events-none data-limited:opacity-0",
        // `showToast` is the only way in, so the type is a tone.
        tones[toast.type as ToastTone],
        className
      )}
      {...props}
    />
  )
}

export function ToastContent({ className, ...props }: ToastPrimitive.Content.Props) {
  return (
    <ToastPrimitive.Content
      data-slot="toast-content"
      className={cn("flex items-center gap-2 px-4 py-3 lg:justify-between lg:gap-0 lg:py-4 lg:pr-4 lg:pl-6", className)}
      {...props}
    />
  )
}

export function ToastTitle({ className, ...props }: ToastPrimitive.Title.Props) {
  return <ToastPrimitive.Title data-slot="toast-title" render={<p />} className={cn("min-w-0 flex-1 break-words", className)} {...props} />
}

export function ToastClose({ className, ...props }: ToastPrimitive.Close.Props & { "aria-label": string }) {
  return (
    <ToastPrimitive.Close
      data-slot="toast-close"
      // Base UI hides the button until the stack is hovered or focused, which is for a collapsed pile; this stack is always open.
      aria-hidden={undefined}
      className={cn("relative shrink-0 after:absolute after:-inset-2 after:content-['']", className)}
      {...props}
    >
      <XClose className="size-5 stroke-1" />
    </ToastPrimitive.Close>
  )
}

function ToastList({ closeLabel }: { closeLabel: string }) {
  const { toasts } = useToastManager()

  return toasts.map((toast) => (
    // A set width from `lg`: the stack there is only as wide as its toasts, so a share of it would shrink them.
    <Toast key={toast.id} toast={toast} className="w-full max-w-[343px] lg:w-[349px] lg:max-w-full">
      <ToastContent>
        <ToastTitle />
        <ToastClose aria-label={closeLabel} />
      </ToastContent>
    </Toast>
  ))
}

/** The provider with its stack. `children` run inside the provider, so they can read the queue with `useToastManager`. */
export function Toaster({
  closeLabel,
  viewportProps,
  children,
  ...props
}: ToastPrimitive.Provider.Props & { closeLabel: string; viewportProps?: React.ComponentProps<typeof ToastViewport> }) {
  return (
    <ToastProvider {...props}>
      {children}
      <ToastViewport {...viewportProps}>
        <ToastList closeLabel={closeLabel} />
      </ToastViewport>
    </ToastProvider>
  )
}

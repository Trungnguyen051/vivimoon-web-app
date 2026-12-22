"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"

import { cn } from "@/lib/utils/cn"
import { XClose } from "@untitledui/icons"

/**
 * A pop-up over the page that asks for a decision or input; compose with `DialogContent`,
 * `DialogHeader`, `DialogTitle` and `DialogDescription`. Use `Alert` instead for a message
 * that does not need to interrupt the user.
 *
 * @summary Modal pop-up with a title, description and close button.
 */
function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-neutral-1/60 transition-opacity duration-base ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-fast data-ending-style:ease-in-out",
        className
      )}
      {...props}
    />
  )
}

export type CloseButtonProps =
  | {
      /** The X, shown unless this is `false`. */
      showCloseButton?: true
      /** The close button has only an icon, so this is its whole accessible name. */
      closeLabel: string
    }
  | {
      /** Set to `false` when the pop-up's own buttons are the only way out. */
      showCloseButton: false
      closeLabel?: never
    }

function DialogContent({
  className,
  children,
  closeLabel,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & CloseButtonProps) {
  return (
    <DialogPortal>
      <DialogOverlay />
      {/*
        #276 values (frames 1424:103588 mobile, 1219:25983 desktop): see the PR table.
        Motion is the vocabulary's dialog (#310): fade and scale from 95%, base in, fast out.
        `scale` and `translate` are separate properties, so the centring holds while it scales.
      */}
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-3 rounded-[24px] bg-white p-6 text-body-14 text-popover-foreground outline-none transition-[opacity,scale] duration-base ease-out sm:max-w-[343px] lg:max-w-[560px] lg:gap-6 lg:p-10 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-fast data-ending-style:ease-in-out",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="absolute -top-[22px] -right-[13px] flex size-11 items-center justify-center rounded-full border-2 border-white bg-neutral-1 text-white outline-none focus-visible:ring-2 focus-visible:ring-ring lg:-right-[22px]"
          >
            <XClose className="size-5" />
            <span className="sr-only">{closeLabel}</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "text-title-20 text-foreground lg:text-title-32",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-body-14 text-neutral-2 lg:text-body-16 *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}

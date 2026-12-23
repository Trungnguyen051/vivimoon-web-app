"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"

import { cn } from "@/lib/utils/cn"
import { ChevronDown, ChevronUp } from "@untitledui/icons"

/** The trigger's element, for the open list to take its name from: Base UI leaves the list unnamed (#516). */
const TriggerContext = React.createContext<React.RefObject<HTMLButtonElement | null>>({ current: null })

/**
 * A dropdown to pick one value from a list (#275), built on Base UI. Compose it with
 * `SelectTrigger`, `SelectValue` and the list parts; the trigger has the boxed form look
 * and the underline sort look. For free text use `Input`; for two or three options a radio group.
 *
 * @summary Dropdown for picking one value from a list.
 */
function Select<Value, Multiple extends boolean | undefined = false>(props: SelectPrimitive.Root.Props<Value, Multiple>) {
  const trigger = React.useRef<HTMLButtonElement>(null)
  return (
    <TriggerContext value={trigger}>
      <SelectPrimitive.Root {...props} />
    </TriggerContext>
  )
}

// Exported so the story can draw the open list statically (#275): white, 8px corners, Card/1 shadow.
export const selectListClass = "rounded-lg bg-white text-neutral-1 shadow-card-1"
// Items are 8x4 padded; the picked or highlighted one sits on Neutral/06. 14px on mobile, 16px on desktop.
export const selectItemClass = "flex w-full cursor-default items-center rounded-lg px-2 py-1 text-body-14 text-neutral-1 outline-hidden select-none data-highlighted:bg-neutral-6 data-selected:bg-neutral-6 data-disabled:pointer-events-none data-disabled:opacity-50 lg:text-body-16"

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 p-1", className)}
      {...props}
    />
  )
}

function SelectValue({ ...props }: SelectPrimitive.Value.Props) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

// Two kit looks (#275). `field`, the default, is the boxed dropdown the kit's forms and cart lines
// draw (Block/Thông tin nhận hàng 972:5597), matching Input. `underline` is the "Drop down" sort
// control (1095:9634): text on a Neutral/01 underline, no box.
const triggerLooks = {
  field:
    "h-10 rounded-xl border border-neutral-4 bg-white px-3 text-body-14 focus-visible:border-neutral-1 data-[size=sm]:h-8 data-[size=sm]:rounded-lg data-[size=sm]:px-2 data-[size=sm]:text-body-12 lg:h-12 lg:px-4 lg:text-body-16 [&_svg]:size-5 lg:[&_svg]:size-6",
  underline:
    "border-b border-neutral-1 bg-transparent pb-2 text-body-14 data-[size=sm]:text-body-12 [&_svg]:size-6",
} as const

function SelectTrigger({
  className,
  size = "default",
  variant = "field",
  children,
  ...props
}: Omit<SelectPrimitive.Trigger.Props, "ref"> & {
  /** `sm` is the compact trigger used in cart lines; `default` fits forms. */
  size?: "sm" | "default"
  /** `field` is the boxed look for forms; `underline` is the borderless sort control. */
  variant?: keyof typeof triggerLooks
}) {
  return (
    <SelectPrimitive.Trigger
      ref={React.useContext(TriggerContext)}
      data-slot="select-trigger"
      data-size={size}
      data-variant={variant}
      className={cn(
        // The chevron flips while open.
        "group flex w-fit items-center justify-between gap-3 overflow-clip whitespace-nowrap text-neutral-1 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive data-placeholder:text-neutral-3 data-[size=sm]:gap-2 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        triggerLooks[variant],
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={
          <ChevronDown aria-hidden className="pointer-events-none transition-transform group-data-popup-open:rotate-180" />
        }
      />
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  >) {
  const triggerRef = React.useContext(TriggerContext)
  // The name is copied, not pointed at: a browser reads a list labelled by a combobox as the combobox's value ("Mới nhất"), not its name.
  // shortcut: copied once, when the list first mounts (the trigger's first focus or open); redo it on change if a trigger is ever renamed in place.
  const nameByTrigger = React.useCallback(
    (list: HTMLElement | null) => {
      const trigger = triggerRef.current
      if (!list || !trigger) return
      const labelledBy = trigger.getAttribute("aria-labelledby")
      if (labelledBy) list.setAttribute("aria-labelledby", labelledBy)
      else list.setAttribute("aria-label", trigger.getAttribute("aria-label") ?? trigger.labels[0]?.textContent ?? "")
    },
    [triggerRef]
  )
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className="isolate z-50"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          className={cn(
            "relative isolate z-50 max-h-(--available-height) w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-x-hidden overflow-y-auto p-1 "+selectListClass+" duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List ref={nameByTrigger}>{children}</SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn("px-2 py-1 text-body-12 text-neutral-2", className)}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        selectItemClass,
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
        {children}
      </SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-neutral-5", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: SelectPrimitive.ScrollUpArrow.Props) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "top-0 z-10 flex w-full cursor-default items-center justify-center bg-white py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUp />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: SelectPrimitive.ScrollDownArrow.Props) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-white py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDown />
    </SelectPrimitive.ScrollDownArrow>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}

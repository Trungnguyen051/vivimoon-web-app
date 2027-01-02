"use client"

import * as React from "react"
import { NavigationMenu as NavigationMenuPrimitive } from "@base-ui/react/navigation-menu"
import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils/cn"

import { ChevronDown } from "@untitledui/icons"

/**
 * Root of a Base UI navigation menu: a row of triggers that open a shared popup, and plain links.
 * For a mobile menu use `Sheet`; for a single action use `Button` or `PillLink`.
 * The popup surface is rendered by the root; `align`, `alignOffset` and `sideOffset` position it.
 *
 * @summary Desktop navigation bar with triggers, links and a shared popup.
 */
function NavigationMenu({
  align = "start",
  alignOffset,
  sideOffset,
  className,
  children,
  ...props
}: NavigationMenuPrimitive.Root.Props &
  Pick<NavigationMenuPrimitive.Positioner.Props, "align" | "alignOffset" | "sideOffset">) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      className={cn(
        "group/navigation-menu relative flex max-w-max flex-1 items-center justify-center",
        className
      )}
      {...props}
    >
      {children}
      <NavigationMenuPositioner align={align} alignOffset={alignOffset} sideOffset={sideOffset} />
    </NavigationMenuPrimitive.Root>
  )
}

function NavigationMenuList({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof NavigationMenuPrimitive.List>) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn(
        "group flex flex-1 list-none items-center justify-center gap-0",
        className
      )}
      {...props}
    />
  )
}

function NavigationMenuItem({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof NavigationMenuPrimitive.Item>) {
  return (
    <NavigationMenuPrimitive.Item
      data-slot="navigation-menu-item"
      className={cn("relative", className)}
      {...props}
    />
  )
}

const navigationMenuTriggerStyle = cva(
  "group/navigation-menu-trigger inline-flex h-9 w-max items-center justify-center rounded-lg px-2.5 py-1.5 text-body-14 transition-all duration-fast ease-out outline-none hover:bg-muted focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 data-popup-open:bg-muted/50 data-popup-open:hover:bg-muted"
)

function NavigationMenuTrigger({
  className,
  children,
  ...props
}: NavigationMenuPrimitive.Trigger.Props) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(navigationMenuTriggerStyle(), "group", className)}
      {...props}
    >
      {children}{" "}
      <ChevronDown
        className="relative top-px ml-1 size-3 transition duration-fast ease-out group-data-popup-open/navigation-menu-trigger:rotate-180"
        aria-hidden="true"
      />
    </NavigationMenuPrimitive.Trigger>
  )
}

/**
 * The class string below no longer matches the registry's, and should not be re-pasted
 * from it. The registry ships `base-nova` classes that this project's Tailwind drops
 * (#97): `data-activation-direction=left:` needs brackets to be a variant at all, which
 * is why the directional slide between triggers never ran. `tests/tailwind-variants.test.ts`
 * fails on that spelling, so a paste cannot reinstate it silently.
 *
 * Twenty-five further classes were removed as unmatchable rather than left to read as
 * intent: thirteen keyed on a `data-viewport` the root stopped emitting when the
 * `viewport` prop went away — the popup carries that surface styling now, so nothing is
 * lost — eight on Radix's `data-motion`, and four on its `data-state`. The trigger's
 * `data-open:*` went the same way: Base UI maps an open trigger to `data-popup-open`.
 *
 * Those twenty-five are valid Tailwind and compile; they are dead only because Base UI
 * never emits the attributes. No test can catch them, so a re-paste from the registry
 * brings them back — compare against the primitive's `*DataAttributes.d.ts` instead.
 *
 * The popup's shadow (`504:1640`) is clipped at the top, where the popup meets the header.
 *
 * The motion is the vocabulary's (spec #326): the popup fades in over base and out over
 * fast, and moving between two panels is a fast crossfade of their contents. The
 * directional slide, the popup's scale and the positioner's glide between triggers are
 * gone on purpose; nothing here slides or bounces. `tests/motion.test.ts` holds the tokens.
 */
function NavigationMenuContent({
  className,
  ...props
}: NavigationMenuPrimitive.Content.Props) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={cn(
        "h-full w-auto p-1 transition-opacity duration-fast ease-out data-ending-style:opacity-0 data-ending-style:ease-in-out data-starting-style:opacity-0 **:data-[slot=navigation-menu-link]:focus:ring-0 **:data-[slot=navigation-menu-link]:focus:outline-none",
        className
      )}
      {...props}
    />
  )
}

function NavigationMenuPositioner({
  className,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  alignOffset = 0,
  ...props
}: NavigationMenuPrimitive.Positioner.Props) {
  return (
    <NavigationMenuPrimitive.Portal>
      <NavigationMenuPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        className={cn(
          "isolate z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) data-[side=bottom]:before:top-[-10px] data-[side=bottom]:before:right-0 data-[side=bottom]:before:left-0",
          className
        )}
        {...props}
      >
        <NavigationMenuPrimitive.Popup data-slot="navigation-menu-popup" className="relative h-(--popup-height) w-(--popup-width) rounded-b-3xl bg-popover shadow-[0_0_8px_#0000001f] [clip-path:inset(0_-0.75rem_-0.75rem)] text-popover-foreground transition-opacity duration-base ease-out outline-none data-ending-style:opacity-0 data-ending-style:duration-fast data-ending-style:ease-in-out data-starting-style:opacity-0">
          <NavigationMenuPrimitive.Viewport className="relative size-full overflow-hidden" />
        </NavigationMenuPrimitive.Popup>
      </NavigationMenuPrimitive.Positioner>
    </NavigationMenuPrimitive.Portal>
  )
}

function NavigationMenuLink({
  className,
  ...props
}: NavigationMenuPrimitive.Link.Props) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn(
        "flex items-center gap-2 rounded-lg p-2 text-body-14 transition-all duration-fast ease-out outline-none hover:bg-muted focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 data-active:bg-muted/50 data-active:hover:bg-muted data-active:focus:bg-muted [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}

function NavigationMenuIndicator({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof NavigationMenuPrimitive.Icon>) {
  return (
    <NavigationMenuPrimitive.Icon
      data-slot="navigation-menu-indicator"
      className={cn(
        "top-full z-1 flex h-1.5 items-end justify-center overflow-hidden",
        className
      )}
      {...props}
    >
      <div className="relative top-[60%] h-2 w-2 rotate-45 rounded-tl-sm bg-border shadow-md" />
    </NavigationMenuPrimitive.Icon>
  )
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
  NavigationMenuPositioner,
}

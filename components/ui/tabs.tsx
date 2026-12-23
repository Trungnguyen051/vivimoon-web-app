"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"
import Link from "next/link"

import { cn } from "@/lib/utils/cn"

/**
 * Tabs that switch between panels or views in place, built on Base UI. `segmented` on `TabsList`
 * fills the chosen tab on a grey tray (the product list's views). Compose with `TabsList`,
 * `TabsTrigger` and `TabsContent`. For moving between pages use `TabLinks`, which draws the
 * underlined Account tab (#277), or `Pagination`.
 *
 * @summary Tab strip that switches panels or views in place.
 */
function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-[orientation=horizontal]:flex-col",
        className
      )}
      {...props}
    />
  )
}

// `default` and `line` draw the kit Account tab's underline (#277), but nothing uses them: the
// Account tab itself is now `TabLinks` below. `segmented` is the product
// list's "View mode" (1095:12358, 1125:314): a Neutral/06 tray whose chosen tab is filled
// Neutral/01; its triggers restyle themselves from the list's `data-variant`.
const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center text-neutral-3 group-data-[orientation=vertical]/tabs:flex-col",
  {
    variants: {
      variant: {
        default: "gap-6",
        line: "gap-6",
        segmented: "rounded-xl bg-neutral-6 p-0.5 lg:p-1",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

// 12/16 with 8px padding and a 1.5px underline on mobile; 16/24, 12px and 2px from lg.
const underlinedTab =
  "inline-flex items-center border-b-[1.5px] border-transparent px-1 py-2 text-body-12 whitespace-nowrap text-neutral-3 transition-colors duration-fast ease-out outline-none hover:text-neutral-1 focus-visible:ring-2 focus-visible:ring-primary-4 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-active:border-neutral-1 data-active:text-neutral-1 lg:border-b-2 lg:py-3 lg:text-body-16"

// The segmented look's trigger: equal widths on mobile, 140px from lg; 12/16 type, then 14/20.
const segmentedTrigger =
  "group-data-[variant=segmented]/tabs-list:flex-1 group-data-[variant=segmented]/tabs-list:justify-center group-data-[variant=segmented]/tabs-list:gap-1 group-data-[variant=segmented]/tabs-list:rounded-lg group-data-[variant=segmented]/tabs-list:border-0 group-data-[variant=segmented]/tabs-list:px-2.5 group-data-[variant=segmented]/tabs-list:py-2 group-data-[variant=segmented]/tabs-list:text-neutral-2 group-data-[variant=segmented]/tabs-list:data-active:bg-neutral-1 group-data-[variant=segmented]/tabs-list:data-active:text-white lg:group-data-[variant=segmented]/tabs-list:w-35 lg:group-data-[variant=segmented]/tabs-list:flex-none lg:group-data-[variant=segmented]/tabs-list:gap-2 lg:group-data-[variant=segmented]/tabs-list:rounded-xl lg:group-data-[variant=segmented]/tabs-list:text-body-14"


function TabsList({
  className,
  variant = "default",
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        underlinedTab,
        segmentedTrigger,
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 text-sm outline-none", className)}
      {...props}
    />
  )
}

/**
 * Scrolls the row, never the page, to show the current link when the row mounts. Base UI's tab list
 * did the same, and like it this does not run again when the current link changes.
 */
function showCurrentLink(nav: HTMLElement | null) {
  const link = nav?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!nav || !link || nav.scrollWidth <= nav.clientWidth) return
  // Base UI's sum: unless the row is positioned, it includes the row's own offset in the page, so
  // the link stops that far short of the right edge. The baseline pictures show that.
  let left = 0
  for (let el: Element | null = link; el instanceof HTMLElement && el !== nav; el = el.offsetParent) left += el.offsetLeft
  const right = left + link.offsetWidth
  if (right > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = right - nav.clientWidth
  else if (left < nav.scrollLeft) nav.scrollLeft = left
}

/**
 * A row of links between the pages of one section, drawn as the Account tab (#277): an underline
 * marks the current one. These are navigation links, not tabs, so each is its own Tab stop. Name the
 * row with `aria-label` and compose it with `TabLink`. To switch a view in place use `Tabs`.
 * A row wider than its place scrolls sideways, never up and down.
 *
 * @summary Underlined navigation links between a section's pages.
 */
function TabLinks({ className, ...props }: React.ComponentPropsWithoutRef<"nav">) {
  return <nav ref={showCurrentLink} data-slot="tab-links" className={cn("flex w-fit items-center gap-6 overflow-x-auto overflow-y-hidden text-neutral-3", className)} {...props} />
}

/**
 * One link of `TabLinks`; `current` marks the page the shopper is on. Outside that row use a plain
 * `Link`; to switch a view in place use `TabsTrigger`.
 *
 * @summary One page's link in a `TabLinks` row.
 */
function TabLink({ current, className, ...props }: React.ComponentProps<typeof Link> & { current: boolean }) {
  return (
    <Link
      data-slot="tab-link"
      aria-current={current ? "page" : undefined}
      data-active={current || undefined}
      className={cn(underlinedTab, className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants, TabLinks, TabLink }

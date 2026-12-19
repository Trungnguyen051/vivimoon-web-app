"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils/cn"

/**
 * Tabs that switch between panels in place (the Account tab, #277), built on Base UI: an
 * underline marks the active label. Compose with `TabsList`, `TabsTrigger` and `TabsContent`.
 * For moving between pages use links or `Pagination`.
 *
 * @summary Underlined tab strip that switches panels.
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

// Kit Account tab (#277): no pill, an underline under the active label. `default` and
// `line` keep their prop so callers compile; the kit draws only this look.
const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center gap-6 text-neutral-3 group-data-[orientation=vertical]/tabs:flex-col",
  {
    variants: { variant: { default: "", line: "" } },
    defaultVariants: { variant: "default" },
  }
)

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
        // 12/16 with 8px padding and a 1.5px underline on mobile; 16/24, 12px and 2px from lg.
        "inline-flex items-center border-b-[1.5px] border-transparent px-1 py-2 text-body-12 whitespace-nowrap text-neutral-3 transition-colors outline-none hover:text-neutral-1 focus-visible:ring-2 focus-visible:ring-primary-4 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-active:border-neutral-1 data-active:text-neutral-1 lg:border-b-2 lg:py-3 lg:text-body-16",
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

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }

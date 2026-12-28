"use client"

import Link from "next/link"

import { cn } from "@/lib/utils/cn"

// 12/16 with 8px padding and a 1.5px underline on mobile; 16/24, 12px and 2px from lg.
const underlinedTab =
  "inline-flex items-center border-b-[1.5px] border-transparent px-1 py-2 text-body-12 whitespace-nowrap text-neutral-3 transition-colors duration-fast ease-out outline-none hover:text-neutral-1 focus-visible:ring-2 focus-visible:ring-primary-4 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-active:border-neutral-1 data-active:text-neutral-1 lg:border-b-2 lg:py-3 lg:text-body-16"

/**
 * Scrolls the row, never the page, to show the current link when the row mounts. Base UI's tab list
 * did the same, and like it this does not run again when the current link changes. A row that already
 * stands away from its start was swiped before the page's scripts arrived, and stays there.
 */
function showCurrentLink(nav: HTMLElement | null) {
  const link = nav?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!nav || !link || nav.scrollLeft || nav.scrollWidth <= nav.clientWidth) return
  // Base UI's sum: unless the row is positioned, it includes the row's own offset in the page, so
  // the link stops that far short of the right edge. The baseline pictures show that.
  let left = 0
  for (let el: Element | null = link; el instanceof HTMLElement && el !== nav; el = el.offsetParent) left += el.offsetLeft
  const right = left + link.offsetWidth
  if (right > nav.clientWidth) nav.scrollLeft = right - nav.clientWidth
}

/**
 * A row of links between the pages of one section, drawn as the Account tab (#277): an underline
 * marks the current one. These are navigation links, not tabs, so each is its own Tab stop. Name the
 * row with `aria-label` and compose it with `TabLink`. To switch a view in place use `ToggleGroup`.
 * A row wider than its place scrolls sideways, never up and down.
 *
 * @summary Underlined navigation links between a section's pages.
 */
function TabLinks({ className, ...props }: React.ComponentPropsWithoutRef<"nav">) {
  return <nav ref={showCurrentLink} data-slot="tab-links" className={cn("flex w-fit items-center gap-6 overflow-x-auto overflow-y-hidden text-neutral-3", className)} {...props} />
}

/**
 * One link of `TabLinks`; `current` marks the page the shopper is on. Outside that row use a plain
 * `Link`; to switch a view in place use `ToggleGroup`.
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

export { TabLinks, TabLink }

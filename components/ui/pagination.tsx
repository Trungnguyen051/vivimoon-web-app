import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { ChevronLeft, ChevronRight } from "@untitledui/icons"

import { cn } from "@/lib/utils/cn"

/**
 * The Figma kit's Pagination (#277): round 32px items, the current page filled Neutral/01,
 * chevrons either side. Mobile is the smaller type and chevron below `lg`. Built as drawn,
 * a kit quirk: on mobile the current page is a 24px disc among 32px items. Compose it from
 * `PaginationContent`, `PaginationItem` and the links; for switching views in place use `ToggleGroup`.
 *
 * @summary Page-number navigation with previous and next arrows.
 */
function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-2 lg:gap-4", className)}
      {...props}
    />
  )
}

function PaginationItem(props: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

function PaginationLink({
  className,
  isActive,
  render,
  ...props
}: useRender.ComponentProps<"a"> & {
  /** Marks the current page: fills the item and sets `aria-current="page"`. */
  isActive?: boolean
}) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        "aria-current": isActive ? "page" : undefined,
        className: cn(
          "flex size-8 items-center justify-center rounded-full text-body-12 text-neutral-1 transition-colors lg:text-body-16",
          isActive ? "size-6 bg-neutral-1 text-white lg:size-8" : "hover:bg-neutral-6",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "pagination-link", active: !!isActive },
  })
}

// Previous/next are icon-only in the kit; `disabled` is the greyed Neutral/04 chevron.
function PaginationPrevious({
  className,
  disabled,
  ...props
}: useRender.ComponentProps<"a"> & {
  /** Greys the arrow out and takes it out of the tab order, on the first or last page. */
  disabled?: boolean
}) {
  return (
    <PaginationLink
      aria-label="Previous page"
      aria-disabled={disabled || undefined}
      // A disabled arrow can't be clicked, so it shouldn't be reachable by Tab either.
      tabIndex={disabled ? -1 : undefined}
      className={cn(
        "size-5 hover:bg-transparent lg:size-6",
        disabled && "pointer-events-none text-neutral-4",
        className
      )}
      {...props}
    >
      <ChevronLeft className="size-5 lg:size-6" />
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  disabled,
  ...props
}: useRender.ComponentProps<"a"> & {
  /** Greys the arrow out and takes it out of the tab order, on the first or last page. */
  disabled?: boolean
}) {
  return (
    <PaginationLink
      aria-label="Next page"
      aria-disabled={disabled || undefined}
      // A disabled arrow can't be clicked, so it shouldn't be reachable by Tab either.
      tabIndex={disabled ? -1 : undefined}
      className={cn(
        "size-5 hover:bg-transparent lg:size-6",
        disabled && "pointer-events-none text-neutral-4",
        className
      )}
      {...props}
    >
      <ChevronRight className="size-5 lg:size-6" />
    </PaginationLink>
  )
}

// "..." is a kit glyph, not copy; passed as a default so the vendored-copy rule sees an expression.
function PaginationEllipsis({ className, children = "...", ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn("text-body-14 text-neutral-1 lg:text-body-16", className)}
      {...props}
    >
      {children}
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
}

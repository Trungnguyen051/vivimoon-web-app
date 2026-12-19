import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"

import { cn } from "@/lib/utils/cn"
import { ChevronRight, DotsHorizontal } from "@untitledui/icons"

/**
 * The trail of parent pages leading to the current one, built from `BreadcrumbList`, `BreadcrumbItem`,
 * `BreadcrumbLink`, `BreadcrumbPage` and `BreadcrumbSeparator`. Use the site navigation instead to
 * move between top-level sections.
 *
 * @summary Page trail with links to parents and the current page last.
 */
function Breadcrumb({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      aria-label="breadcrumb"
      data-slot="breadcrumb"
      className={cn(className)}
      {...props}
    />
  )
}

function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        // Kit breadcrumb (#277): 12/16 on mobile, 16/24 from lg; gaps 4 -> 8 around the chevron.
        "flex flex-wrap items-center gap-1 text-body-12 wrap-break-word text-neutral-3 lg:gap-2 lg:text-body-16",
        className
      )}
      {...props}
    />
  )
}

function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn("inline-flex items-center", className)}
      {...props}
    />
  )
}

function BreadcrumbLink({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn("transition-colors hover:text-neutral-1", className),
      },
      props
    ),
    render,
    state: {
      slot: "breadcrumb-link",
    },
  })
}

function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn("font-normal text-neutral-1", className)}
      {...props}
    />
  )
}

function BreadcrumbSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn("[&>svg]:size-4 lg:[&>svg]:size-6", className)}
      {...props}
    >
      {children ?? (
        <ChevronRight />
      )}
    </li>
  )
}

function BreadcrumbEllipsis({
  className,
  moreLabel = "More",
  ...props
}: React.ComponentProps<"span"> & {
  moreLabel?: string
}) {
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn(
        "flex size-5 items-center justify-center [&>svg]:size-4",
        className
      )}
      {...props}
    >
      <DotsHorizontal />
      <span className="sr-only">{moreLabel}</span>
    </span>
  )
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
}

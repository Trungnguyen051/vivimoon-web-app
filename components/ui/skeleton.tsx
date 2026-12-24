import { cn } from "@/lib/utils/cn"

/**
 * A pulsing grey block standing in for content that is still loading. Size and shape come from
 * `className`. For a spinner on an action use the button's loading state.
 *
 * @summary Pulsing placeholder block for loading content.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-lg bg-neutral-5", className)}
      {...props}
    />
  )
}

export { Skeleton }

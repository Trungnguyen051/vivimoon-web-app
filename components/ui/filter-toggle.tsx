import { FilterLines } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';

/**
 * The kit's "Ẩn bộ lọc" / "Hiện bộ lọc" pill (#275): outlined when the filters are shown, filled
 * Neutral/01 when hidden. Presentational (ADR-0027): draw it as the trigger of what it opens, which
 * announces it, with `render` on `CollapsibleTrigger` (the desktop column) or `DrawerTrigger` (a phone's sheet).
 * Use `FilterChip` instead for one applied filter.
 *
 * @summary Pill button that shows or hides the filter panel.
 */
export function FilterToggle({ shown = true, className, children, ...props }: {
  /** Whether the filters are currently shown; the pill is outlined when `true` and filled when `false`. */
  shown?: boolean
} & React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-neutral-1 px-4 py-2 text-body-14 whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        shown ? 'bg-white text-neutral-1' : 'bg-neutral-1 text-white',
        className,
      )}
      {...props}
    >
      <FilterLines aria-hidden className="size-5 shrink-0" />
      {children}
    </button>
  );
}

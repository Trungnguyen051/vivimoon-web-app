import { XClose } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';

/**
 * A removable applied-filter chip (#275): Neutral/03 outline, 8px corners, label then a close icon.
 * Mobile is the smaller 12px variant; Desktop (lg) is 16px. The whole chip is the remove button.
 * Use `FilterToggle` instead to show or hide the filter panel.
 *
 * @summary Removable chip for one applied filter.
 */
export function FilterChip({ className, children, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border border-neutral-3 px-2 py-1 text-body-12 text-neutral-2 transition-colors hover:bg-neutral-6 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:gap-3 lg:text-body-16',
        className,
      )}
      {...props}
    >
      {children}
      <XClose aria-hidden className="size-4 shrink-0 lg:size-6" />
    </button>
  );
}

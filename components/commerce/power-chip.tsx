import { cn } from '@/lib/utils/cn';

/**
 * One value of the kit's "Độ cận" picker (#274): 44x32, Off / On / Disabled. Presentational;
 * the buy box still picks the power through the select in rx-selector (behaviour unchanged, ADR-0027).
 */
export function PowerChip({ selected, className, ...props }: { selected?: boolean } & React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'text-body-14',
        'flex h-8 w-11 items-center justify-center rounded-lg border px-4 pt-2 pb-2.5 tabular-nums transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        selected ? 'border-neutral-1 bg-neutral-1 text-white' : 'border-transparent bg-neutral-5 text-neutral-1',
        'disabled:cursor-not-allowed disabled:bg-white disabled:text-neutral-3',
        className,
      )}
      {...props}
    />
  );
}

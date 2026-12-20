import { cn } from '@/lib/utils/cn';

/**
 * One value of the kit's "Độ cận" picker (#274): 44x32, Off / On / Disabled; 12px text on a phone (1129:2513), so "1.25" stays inside its chip. Presentational;
 * the buy box's grids (`RxSelector`) lay these out from the read's powers (spec #384).
 * For a whole power grid with its unit switch, use `RxSelector`.
 *
 * @summary A 44x32 toggle chip for one power value, drawn as the kit's "Độ cận" picker.
 */
export function PowerChip({
  selected,
  className,
  ...props
}: {
  /** Draws the chip On (dark fill) and sets `aria-pressed`; omit for Off. */
  selected?: boolean;
} & React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'flex h-8 w-11 shrink-0 items-center justify-center rounded-lg border pt-2 pb-2.5 text-body-12 tabular-nums lg:text-body-14 transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        selected ? 'border-neutral-1 bg-neutral-1 text-white' : 'border-transparent bg-neutral-5 text-neutral-1',
        'disabled:cursor-not-allowed disabled:bg-white disabled:text-neutral-3',
        className,
      )}
      {...props}
    />
  );
}

import { ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils/cn';

/**
 * One value of the kit's "Độ cận" picker (#274): 44x32, Off / On / Disabled; 12px text on a phone (1129:2513), so "1.25" stays inside its chip. Presentational;
 * the buy box's grids (`RxSelector`) lay these out from the read's powers (spec #384). It goes in a `ToggleGroup`, whose `value` says which chip is On.
 * For a whole power grid with its unit switch, use `RxSelector`.
 *
 * @summary A 44x32 toggle chip for one power value, drawn as the kit's "Độ cận" picker.
 */
export function PowerChip({ className, ...props }: React.ComponentProps<typeof ToggleGroupItem>) {
  return (
    <ToggleGroupItem
      className={cn(
        'flex h-8 w-11 shrink-0 items-center justify-center rounded-lg border border-transparent bg-neutral-5 pt-2 pb-2.5 text-body-12 text-neutral-1 tabular-nums transition-colors lg:text-body-14',
        'aria-pressed:border-neutral-1 aria-pressed:bg-neutral-1 aria-pressed:text-white disabled:cursor-not-allowed disabled:bg-white disabled:text-neutral-3',
        className,
      )}
      {...props}
    />
  );
}

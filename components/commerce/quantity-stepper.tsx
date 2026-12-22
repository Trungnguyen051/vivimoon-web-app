import { Minus, Plus } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';
import { MAX_LINE_QUANTITY } from '@/lib/api/schemas/cart';

/**
 * Shared quantity control. It stops at its limits; without `min`, minus at 1 emits 0 and the parent removes the line, as the cart does.
 * Kit Stepper (#274): Small (28 tall, 24 wide cells) below `lg`, Big (48 tall, 36 wide) from `lg`.
 * Built as drawn, so the mobile buttons are smaller than a 44px touch target.
 * A button that can do nothing more looks off and ignores presses, but stays in the Tab order: plus at
 * `MAX_LINE_QUANTITY`, minus at `min`. For picking a quantity that needs a typed number or a list of options, use a form field instead.
 *
 * @summary A minus / count / plus control for a line's quantity, Small below `lg` and Big from it.
 */
export function QuantityStepper({
  value, onChange, decreaseLabel, increaseLabel, min, className,
}: {
  value: number;
  /** Minus turns off here. Leave it out where minus at 1 does something, as the cart, which removes the line. */
  min?: number;
  /** Called with the next value, never past a limit; 0, only without `min`, means remove the line. */
  onChange: (next: number) => void;
  /** Accessible name of the minus button (localised copy). */
  decreaseLabel: string;
  /** Accessible name of the plus button (localised copy). */
  increaseLabel: string;
  className?: string;
}) {
  const btn =
    'flex h-full w-6 items-center justify-center text-neutral-1 transition-colors hover:bg-neutral-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:hover:bg-transparent lg:w-9';
  const icon = 'size-4 lg:size-5';
  // `aria-disabled`, not `disabled`, which would drop the keyboard focus as the button turns off.
  const step = (next: number, off: boolean) => ({ 'aria-disabled': off || undefined, onClick: off ? undefined : () => onChange(next), className: btn });
  return (
    <div className={cn('inline-flex h-7 items-center overflow-clip rounded-lg border border-neutral-4 lg:h-12', className)}>
      <button type="button" aria-label={decreaseLabel} {...step(value - 1, min !== undefined && value <= min)}>
        <Minus className={icon} />
      </button>
      <span className="text-body-12 lg:text-body-14 flex h-full w-6 items-center justify-center text-neutral-1 tabular-nums lg:w-9" aria-live="polite">{value}</span>
      <button type="button" aria-label={increaseLabel} {...step(value + 1, value >= MAX_LINE_QUANTITY)}>
        <Plus className={icon} />
      </button>
    </div>
  );
}

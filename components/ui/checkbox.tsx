import { Check } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';

/**
 * The kit's checkbox (#274): 24px, 4px corners, Neutral/04 outline, Primary/04 fill with a
 * white check when on. A native input underneath (kept over a Base UI button so labels,
 * forms and `getByRole('checkbox')` behave as before); `className` lands on the wrapper.
 * Use `FilterToggle` instead for a button that switches a panel on or off.
 *
 * @summary Checkbox in the kit's style, a native input underneath.
 */
export function Checkbox({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type' | 'size'>) {
  return (
    <span className={cn('relative inline-flex size-6 shrink-0', className)}>
      <input
        type="checkbox"
        className="peer size-6 cursor-pointer appearance-none rounded-sm border border-neutral-4 bg-white transition-colors checked:border-primary-4 checked:bg-primary-4 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed"
        {...props}
      />
      <Check aria-hidden className="pointer-events-none absolute inset-1 hidden size-4 stroke-1 text-white peer-checked:block" />
    </span>
  );
}

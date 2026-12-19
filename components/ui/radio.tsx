import { cn } from '@/lib/utils/cn';

/**
 * The kit's radio, "Ratio" in Figma (#274): 24px, Neutral/04 ring; on, a Primary/04 ring
 * with a 16px Primary/04 dot. A native input underneath so groups, labels and forms work
 * as before; `className` lands on the wrapper. For several independent options use a checkbox.
 *
 * @summary Round single-choice control, off or on.
 */
export function Radio({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type' | 'size'>) {
  return (
    <span className={cn('relative inline-flex size-6 shrink-0', className)}>
      <input
        type="radio"
        className="peer size-6 cursor-pointer appearance-none rounded-full border border-neutral-4 bg-white transition-colors checked:border-primary-4 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed"
        {...props}
      />
      <span aria-hidden className="pointer-events-none absolute inset-1 hidden rounded-full bg-primary-4 peer-checked:block" />
    </span>
  );
}

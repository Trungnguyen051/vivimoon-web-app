'use client';

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { Check, Minus } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';

/**
 * The kit's checkbox (#274; shadcn's, on Base UI, #450): 24px, 4px corners, Neutral/04 outline, Primary/04 fill with a white
 * check when on. Put it inside a `<label>` with its words, or give it an `aria-label`; read changes from `onCheckedChange`.
 * `disabled` looks the same. The press area reaches 12px beside the box and 4px above and below it (shadcn's 8px would overlap
 * the filter rows, 10px apart).
 * `indeterminate` is for a "select all" whose list is only partly ticked: announced as mixed and drawn as the ticked box with a
 * white dash (Figma's set 584:1524 has only Off and On, spec #446). Keep `checked` false with it, so that pressing it ticks.
 * Use `FilterToggle` instead for a button that switches a panel on or off.
 *
 * @summary Checkbox in the kit's style, with a "some selected" state.
 */
export function Checkbox({ className, indeterminate, ...props }: CheckboxPrimitive.Root.Props) {
  const Mark = indeterminate ? Minus : Check;
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      indeterminate={indeterminate}
      className={cn(
        'peer relative flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-neutral-4 bg-white transition-colors outline-none after:absolute after:-inset-x-3 after:-inset-y-1 focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary-4 data-checked:bg-primary-4 data-disabled:cursor-not-allowed data-indeterminate:border-primary-4 data-indeterminate:bg-primary-4',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="grid place-content-center text-white transition-none">
        <Mark aria-hidden className="size-4 stroke-1" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

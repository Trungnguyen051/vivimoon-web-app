'use client';

import { useEffect, useRef } from 'react';
import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { cn } from '@/lib/utils/cn';

/**
 * Arrow keys belong to the radios alone: not to a button beside one, nor to a pop-up it opens (React passes a portal's keys up here).
 * On the way down it keeps Base UI from marking the group as moved by arrows, which picks whatever radio takes focus next; on the way up, from moving.
 */
const radiosOnly: NonNullable<RadioGroupPrimitive.Props<unknown>['onKeyDown']> = (event) => {
  if ((event.target as Element).getAttribute('role') !== 'radio') event.preventBaseUIHandler();
};

/**
 * Base UI chooses the Tab stop on mount and then moves it only with focus. When the pick or an option changed since, tell it the
 * option that should hold the stop, as if focus had been there (its `onFocus`, and that of any parent, runs); focus itself does not move.
 * In a microtask: a radio knows its place in the group only after the render that follows its first one.
 */
const syncTabStop = (ref: React.RefObject<HTMLElement | null>) => queueMicrotask(() => {
  const group = ref.current;
  if (!group || group.contains(document.activeElement)) return;
  const on = [...group.querySelectorAll<HTMLElement>('[role="radio"]:not([aria-disabled="true"])')];
  const stop = on.find((r) => r.getAttribute('aria-checked') === 'true') ?? on.find((r) => r.tabIndex === 0) ?? on[0];
  if (stop && stop.tabIndex !== 0) stop.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
});

type RadioGroupProps<Value> = Omit<RadioGroupPrimitive.Props<Value | null>, 'ref' | 'onKeyDownCapture' | 'onValueChange'> & {
  /** Called with the option picked. */
  onValueChange?: (value: Value) => void;
};

/**
 * A choice of one (shadcn's radio group on Base UI, #451): one Tab stop, arrow keys move and pick, options that are off are skipped.
 * Name it with `aria-label` or `aria-labelledby`, link its error with `aria-describedby`, and put a `RadioGroupItem` in it per option.
 * `value` is `null` while nothing is picked, never `undefined`; read a pick from `onValueChange`.
 * For several independent options use `Checkbox`; for checkout's cards put `RadioCard`s in it.
 *
 * @summary A named set of radios, one of which is picked.
 */
export function RadioGroup<Value>({ className, onKeyDown, onBlur, onValueChange, ...props }: RadioGroupProps<Value>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => syncTabStop(ref));
  return (
    <RadioGroupPrimitive
      {...props}
      ref={ref}
      data-slot="radio-group"
      className={cn('grid gap-2', className)}
      // Only a radio calls it, and none has the value `null`.
      onValueChange={onValueChange && ((value) => onValueChange(value as Value))}
      onKeyDownCapture={radiosOnly}
      onKeyDown={(event) => { radiosOnly(event); onKeyDown?.(event); }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) syncTabStop(ref);
        onBlur?.(event);
      }}
    />
  );
}

/**
 * One radio of a `RadioGroup`, "Ratio" in Figma (#274): 24px, Neutral/04 ring; on, a Primary/04 ring with a 16px Primary/04 dot.
 * Put it inside a `<label>` with its words, or give it `aria-labelledby`. `disabled` looks the same. The press area reaches 12px
 * beside it and 4px above and below (shadcn's 8px would overlap the filter rows, 12px apart).
 *
 * @summary Round single-choice control, off or on, for use inside `RadioGroup`.
 */
export function RadioGroupItem({ className, ...props }: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-group-item"
      className={cn(
        'relative flex size-6 shrink-0 cursor-pointer rounded-full border border-neutral-4 bg-white transition-colors outline-none after:absolute after:-inset-x-3 after:-inset-y-1 focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary-4 data-disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    >
      <RadioPrimitive.Indicator data-slot="radio-group-indicator" className="absolute inset-[3px] rounded-full bg-primary-4 transition-none" />
    </RadioPrimitive.Root>
  );
}

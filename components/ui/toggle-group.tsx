'use client';

import { createContext, useContext } from 'react';
import { Toggle as TogglePrimitive } from '@base-ui/react/toggle';
import { ToggleGroup as ToggleGroupPrimitive } from '@base-ui/react/toggle-group';
import { cn } from '@/lib/utils/cn';

const looks = {
  default: { group: '', item: 'focus-visible:ring-3 focus-visible:ring-ring/50' },
  segmented: {
    group: 'w-full items-center rounded-xl bg-neutral-6 p-0.5 lg:w-fit lg:p-1',
    // Equal widths on mobile, 140px from lg; 12/16 type, then 14/20.
    item: 'inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-body-12 whitespace-nowrap text-neutral-2 transition-colors duration-fast ease-out hover:text-neutral-1 focus-visible:ring-2 focus-visible:ring-primary-4 aria-pressed:bg-neutral-1 aria-pressed:text-white lg:w-35 lg:flex-none lg:gap-2 lg:rounded-xl lg:text-body-14',
  },
};
type Variant = keyof typeof looks;

const VariantContext = createContext<Variant>('default');

/**
 * A row of buttons that stay pressed (shadcn's toggle group on Base UI, #455): one Tab stop, left and right arrow keys move, Enter or
 * Space picks, buttons that are off are skipped. One is always chosen, and pressing it keeps it; with `multiple` any number can be, or none.
 * Name it with `aria-label` or `aria-labelledby`, and put a `ToggleGroupItem` in it per option. `value` holds the pressed ones.
 * For a choice in a form use `RadioGroup`; for links between pages use `TabLinks`; for a single on/off button see `Heart`.
 *
 * @summary A named set of toggle buttons with one Tab stop.
 */
// shortcut: Base UI loses the Tab stop when the button holding it turns off while mounted; no set here does, sync it as `RadioGroup` does if one ever will.
export function ToggleGroup<Value extends string>({ variant = 'default', className, multiple, onValueChange, ...props }: Omit<ToggleGroupPrimitive.Props<Value>, 'defaultValue' | 'onValueChange'> & {
  /**
   * `segmented` is the product list's "View mode" (1095:12358, 1125:314): a Neutral/06 tray whose chosen button is filled Neutral/01.
   * `default` gives only the focus ring; the buttons bring their own look, as the power chips (1095:26210) and colour chips (1095:11511) do.
   */
  variant?: Variant;
  /** Called with everything pressed after the press; never with nothing, unless `multiple`. */
  onValueChange?: (value: Value[]) => void;
}) {
  return (
    <VariantContext value={variant}>
      <ToggleGroupPrimitive
        data-slot="toggle-group"
        className={cn('flex', looks[variant].group, className)}
        multiple={multiple}
        onValueChange={(value) => { if (multiple || value.length > 0) onValueChange?.(value); }}
        {...props}
      />
    </VariantContext>
  );
}

/**
 * One button of a `ToggleGroup`; `value` is what the group reports, and `aria-pressed:` classes draw it chosen.
 *
 * @summary One toggle button inside `ToggleGroup`.
 */
export function ToggleGroupItem({ className, ...props }: Omit<TogglePrimitive.Props, 'pressed' | 'defaultPressed' | 'value'> & { value: string }) {
  return <TogglePrimitive data-slot="toggle-group-item" className={cn('outline-none', looks[useContext(VariantContext)].item, className)} {...props} />;
}

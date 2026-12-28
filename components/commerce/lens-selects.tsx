'use client';
import { useId, useState } from 'react';
import type { CartLine } from '@/features/cart/cart.types';
import { purchaseUnitOf, type LensPower, type PurchaseUnit } from '@/lib/api/schemas/rx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { editLens, powersOf, type Eye } from '@/lib/cart/edit-line';
import { chipPower } from '@/lib/products/rx-ranges';
import { cn } from '@/lib/utils/cn';

/** The boxed select the line frames draw: the kit's field look, 28 tall on a phone (the kit gives 48 from `lg`). */
const SELECT_CLASS = 'h-7 w-full rounded-xl px-3 py-1 lg:px-4';

/**
 * A lens line's Purchase Unit and power select(s), each editable in place (GLOSSARY.md "Purchase Unit"). Its own file because it holds
 * state: a server page draws `CartGiftRow` from `cart-line-item.tsx`.
 *
 * @summary The unit and power selects inside `CartLineItem`; not for use on its own.
 */
export function LensSelects({ line, dict, powers, onEdit }: {
  line: CartLine; dict: Dictionary; powers: LensPower[] | null; onEdit: (line: CartLine) => void;
}) {
  const unit = purchaseUnitOf(line) ?? 'pair';
  // What is picked so far for a line that carries no power: it gets its Rx, and with it its price, once every eye has one.
  const [picked, setPicked] = useState<Partial<Record<Eye, number>>>({});
  const current = line.rx ? powersOf(line) : picked;
  const needsRxId = useId();
  const pick = (next: Partial<Record<Eye, number>>) => {
    const edited = editLens(line, unit, next);
    if (edited.rx) onEdit(edited);
    else setPicked(next);
  };
  const unitItems = dict.pdp.unitOptions;
  const powerSelect = (eye: Eye | undefined) => {
    const sph = current[eye ?? 'left'];
    // The line's own power is always an option, so a saved one the read no longer lists still shows.
    const offered = powers ?? [];
    const options = [...offered, ...(sph === undefined || offered.some((p) => p.sph === sph) ? [] : [{ sph, available: true }])];
    const items = Object.fromEntries(options.map((p) => [String(p.sph), chipPower(p.sph)]));
    return (
      <Select
        key={eye ?? 'single'}
        value={sph === undefined ? null : String(sph)}
        items={items}
        disabled={powers === null}
        onValueChange={(v) => { if (v !== null && Number(v) !== sph) pick(eye ? { ...current, [eye]: Number(v) } : { left: Number(v), right: Number(v) }); }}
      >
        <SelectTrigger aria-label={eye === 'left' ? dict.rx.leftEye : eye === 'right' ? dict.rx.rightEye : dict.rx.power} aria-describedby={sph === undefined ? needsRxId : undefined} className={SELECT_CLASS}>
          <SelectValue placeholder={dict.cart.choosePower} />
        </SelectTrigger>
        <SelectContent>
          {options.map((p) => (
            <SelectItem key={p.sph} value={String(p.sph)} disabled={!p.available}>{chipPower(p.sph)}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  };
  return (
    <>
      <div className="w-full lg:min-w-40 lg:flex-1 lg:basis-0">
        <Select
          value={unit}
          items={unitItems}
          onValueChange={(v) => { if (v !== null && v !== unit) onEdit(editLens(line, v as PurchaseUnit, current)); }}
        >
          <SelectTrigger aria-label={dict.pdp.buyAs} className={SELECT_CLASS}><SelectValue /></SelectTrigger>
          <SelectContent>
            {(['pair', 'single'] as const).map((u) => <SelectItem key={u} value={u}>{unitItems[u]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className={line.rx ? 'contents' : 'flex w-full flex-col gap-1.5 lg:w-auto'}>
        <div className={cn('flex w-full flex-wrap gap-2', line.rx ? 'lg:contents' : 'lg:gap-4')}>
          {(unit === 'pair' ? (['left', 'right'] as const) : [undefined]).map((eye) => (
            // Not picked yet, the box holds words and not a power: a row of its own on a phone, as wide as they are from `lg`.
            <div
              key={eye ?? 'single'}
              className={cn('min-w-0 flex-1 lg:flex-none', current[eye ?? 'left'] === undefined ? 'basis-full' : 'lg:w-[110px]')}
            >
              {powerSelect(eye)}
            </div>
          ))}
        </div>
        {line.rx ? null : <p id={needsRxId} className="text-body-14 text-destructive">{dict.cart.needsRx}</p>}
      </div>
    </>
  );
}

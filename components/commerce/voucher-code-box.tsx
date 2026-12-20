'use client';
import { useId, useState } from 'react';
import type { VoucherError } from '@/lib/api/schemas/cart';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/**
 * The reason a code was refused, kept on screen until the shopper types or picks again. The cart
 * clears a refused pick, so the response stops carrying its error at once: the reason is held here.
 * Shared by the card and the pop-up, each of which shows its own.
 */
export function useShownError(error: VoucherError | undefined) {
  const [shown, setShown] = useState(error);
  const [seen, setSeen] = useState(error);
  if (error !== seen) {
    setSeen(error);
    if (error) setShown(error);
  }
  return [shown, () => setShown(undefined)] as const;
}

/**
 * @summary The voucher code box with its "Áp dụng" button and the reason a code was refused; the cart card and the mobile pop-up both use it.
 * Not for use on its own: a screen that needs a voucher code box takes `VoucherCard` (cart) or the pop-up.
 */
export function VoucherCodeBox({ dict, error, onApply, onType }: {
  dict: Dictionary['cart']['voucher'];
  /** From `useShownError`. */
  error: VoucherError | undefined;
  onApply: (code: string) => void;
  /** Called when the shopper types, so the reason can go. */
  onType: () => void;
}) {
  const id = useId();
  const [code, setCode] = useState('');
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) onApply(code.trim());
      }}
    >
      <label htmlFor={`${id}-code`} className="text-body-12 text-neutral-2 lg:text-body-14">{dict.label}</label>
      <div className="flex items-center gap-2">
        <Input
          id={`${id}-code`}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            onType();
          }}
          placeholder={dict.placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-12 flex-1"
        />
        <Button type="submit" tone="black" size="lg" className="h-12 px-6" disabled={!code.trim()}>{dict.apply}</Button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-body-14 text-red-2">
          {fill(dict.errors[error.reason], { code: error.code })}
        </p>
      ) : null}
    </form>
  );
}

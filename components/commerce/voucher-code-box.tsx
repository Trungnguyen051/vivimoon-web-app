'use client';
import { useId, useState } from 'react';
import type { VoucherError } from '@/lib/api/schemas/cart';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils/cn';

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

/** The words the box needs: the cart's own copy fits, and the wallet gives its own (see `placeholder` and `button`). */
type CodeBoxDict = Pick<Dictionary['cart']['voucher'], 'label' | 'placeholder' | 'apply'> & Partial<Pick<Dictionary['cart']['voucher'], 'errors'>>;

/**
 * @summary The voucher code box with its button and the reason a code was refused; the cart card, the mobile pop-up and the Voucher Wallet use it.
 *
 * The cart's box is a label over an input and an "Áp dụng" button. `variant="wallet"` draws the wallet's (`1296:29746`, `1355:27072`):
 * the same input and button in a grey box (cream on a phone), the label read by screen readers only, and the button's wording from
 * `placeholder` and `button`, which the wallet sets per width ("Nhập mã giảm giá" and "Lưu voucher", "Nhập mã voucher" and "Lưu").
 * Not for use on its own on other screens: a screen that needs a voucher code box takes `VoucherCard` (cart) or the pop-up.
 */
export function VoucherCodeBox({ dict, error, onApply, onType, variant = 'cart', placeholder, button, buttonOff = false }: {
  dict: CodeBoxDict;
  /** From `useShownError`. */
  error: VoucherError | undefined;
  onApply: (code: string) => void;
  /** Called when the shopper types, so the reason can go. */
  onType: () => void;
  variant?: 'cart' | 'wallet';
  /** Overrides `dict.placeholder`. */
  placeholder?: string;
  /** Overrides the button's `dict.apply`. */
  button?: string;
  /** Keeps the button off even with a code typed. shortcut: the wallet's save is the next ticket's (#433); drop this prop there. */
  buttonOff?: boolean;
}) {
  const wallet = variant === 'wallet';
  const id = useId();
  const [code, setCode] = useState('');
  return (
    <form
      className={cn('flex flex-col gap-3', wallet && 'gap-0 rounded-[16px] bg-primary-1 p-3 lg:rounded-[24px] lg:bg-neutral-6 lg:p-6')}
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) onApply(code.trim());
      }}
    >
      <label htmlFor={`${id}-code`} className={wallet ? 'sr-only' : 'text-body-12 text-neutral-2 lg:text-body-14'}>{dict.label}</label>
      <div className={cn('flex items-center gap-2', wallet && 'max-lg:items-end lg:gap-3')}>
        <Input
          id={`${id}-code`}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            onType();
          }}
          placeholder={placeholder ?? dict.placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={wallet ? 'flex-1' : 'h-12 flex-1'}
        />
        {wallet ? (
          <Button type="submit" tone="gold" size="lg" className="lg:h-10 lg:px-4 lg:text-body-16" disabled={buttonOff || !code.trim()}>{button ?? dict.apply}</Button>
        ) : (
          <Button type="submit" tone="black" size="lg" className="h-12 px-6" disabled={!code.trim()}>{button ?? dict.apply}</Button>
        )}
      </div>
      {error && dict.errors ? (
        <p id={`${id}-error`} role="alert" className="text-body-14 text-red-2">
          {fill(dict.errors[error.reason], { code: error.code })}
        </p>
      ) : null}
    </form>
  );
}

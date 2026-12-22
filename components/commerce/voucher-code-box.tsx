'use client';
import { useId, useRef, useState } from 'react';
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

/** The words the box needs: the cart's own copy fits, and the wallet gives its own per width. */
type CodeBoxDict = Pick<Dictionary['cart']['voucher'], 'label' | 'placeholder' | 'apply'> & Partial<Pick<Dictionary['cart']['voucher'], 'errors'>>;

/**
 * @summary The voucher code box with its button and the reason a code was refused; the cart card, the mobile pop-up and the Voucher Wallet use it.
 *
 * The cart's box is a label over an input and an "Áp dụng" button. `variant="wallet"` draws the wallet's (`1296:29746`, `1355:27072`):
 * the same input and button in a grey box (cream on a phone), the label read by screen readers only, and the placeholder and button wording the wallet gives
 * per width ("Nhập mã giảm giá" and "Lưu voucher", "Nhập mã voucher" and "Lưu").
 * The wallet's box also saves: `onApply` may answer (a promise of) `true` when the code was kept, and the box then empties and keeps the cursor in the field;
 * `errorText` is the line under the box for a refusal that is not a cart reason, red border and `role="alert"` as the cart's own.
 * Not for use on its own on other screens: a screen that needs a voucher code box takes `VoucherCard` (cart) or the pop-up.
 */
export function VoucherCodeBox({ dict, error, errorText, onApply, onType, variant = 'cart' }: {
  dict: CodeBoxDict;
  /** From `useShownError`. */
  error: VoucherError | undefined;
  /** A refusal already written out (the wallet's "Mã này đã có trong ví"); wins over `error`. */
  errorText?: string;
  /** `true` (or a promise of it) tells the box the code was kept, so it empties. */
  onApply: (code: string) => void | boolean | Promise<boolean | void>;
  /** Called when the shopper types, so the reason can go. */
  onType: () => void;
  variant?: 'cart' | 'wallet';
}) {
  const wallet = variant === 'wallet';
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState('');
  const refusal = errorText ?? (error && dict.errors ? fill(dict.errors[error.reason], { code: error.code }) : undefined);
  const errorLine = refusal ? (
    <p id={`${id}-error`} role="alert" className={cn('text-body-14 text-red-2', wallet && 'max-lg:text-body-12')}>{refusal}</p>
  ) : null;
  const field = (
    <Input
      ref={input}
      id={`${id}-code`}
      value={code}
      onChange={(e) => {
        setCode(e.target.value);
        onType();
      }}
      placeholder={dict.placeholder}
      aria-invalid={refusal ? true : undefined}
      aria-describedby={refusal ? `${id}-error` : undefined}
      className={wallet ? undefined : 'h-12 flex-1'}
    />
  );
  return (
    <form
      className={cn('flex flex-col gap-3', wallet && 'gap-0 rounded-[16px] bg-primary-1 p-3 lg:rounded-[24px] lg:bg-neutral-6 lg:p-6')}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!code.trim()) return;
        if ((await onApply(code.trim())) === true) {
          setCode('');
          input.current?.focus();
        }
      }}
    >
      <label htmlFor={`${id}-code`} className={wallet ? 'sr-only' : 'text-body-12 text-neutral-2 lg:text-body-14'}>{dict.label}</label>
      <div className={cn('flex items-center gap-2', wallet && 'max-lg:items-end lg:items-start lg:gap-3')}>
        {wallet ? <div className="flex flex-1 flex-col gap-1.5 lg:gap-2">{field}{errorLine}</div> : field}
        {wallet ? (
          <Button type="submit" tone="gold" size="sm" className="max-lg:h-11 max-lg:px-6 max-lg:text-body-14 max-lg:disabled:text-body-14 lg:mt-1" disabled={!code.trim()}>{dict.apply}</Button>
        ) : (
          <Button type="submit" tone="black" size="lg" className="h-12 px-6" disabled={!code.trim()}>{dict.apply}</Button>
        )}
      </div>
      {wallet ? null : errorLine}
    </form>
  );
}

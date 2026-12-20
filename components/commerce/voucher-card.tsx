'use client';
import { useId, useState } from 'react';
import { ChevronRight } from '@untitledui/icons';
import type { FreeShipping, Voucher, VoucherError } from '@/lib/api/schemas/cart';
import type { Currency } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FreeshipProgress } from './freeship-progress';
import { SignInBanner } from './sign-in-banner';
import { VoucherTicket } from './voucher-ticket';

/**
 * @summary The cart's "Mã giảm giá" card: Freeship bar, guest sign-in banner, code box and a row of voucher tickets.
 *
 * Frames 1097:60296 (desktop), 1131:8449 (mobile). It shows what the pricing response says and
 * reports the shopper's pick through `onPick`; the cart keeps the pick and clears it when the
 * backend refuses it. Usable vouchers are tickets with a radio, one group; a voucher the response
 * marks not usable is left out of the row. The mobile "Xem tất cả" opens the pop-up through `onViewAll`.
 * For the checkout's plain radio list there is `VoucherPicker`, which the checkout spec deletes.
 */
export function VoucherCard({
  vouchers, applied, error, freeShipping, guest, currency, locale, dict, onPick, onSignIn, onViewAll,
}: {
  vouchers: Voucher[];
  /** The code the server applied. */
  applied: string | undefined;
  /** Why the picked code was refused; kept on screen until the shopper types or picks again. */
  error: VoucherError | undefined;
  freeShipping: FreeShipping | undefined;
  /** Shows the sign-in banner. */
  guest: boolean;
  currency: Currency; locale: Locale; dict: Dictionary;
  onPick: (code: string) => void;
  onSignIn: () => void;
  /** Opens the voucher pop-up (mobile only; absent leaves the link drawn and inert). */
  onViewAll?: () => void;
}) {
  const t = dict.cart.voucher;
  const id = useId();
  const [code, setCode] = useState('');
  // The cart clears a refused pick, so the response stops carrying its error at once: the reason is held here.
  const [shown, setShown] = useState(error);
  const [seen, setSeen] = useState(error);
  if (error !== seen) {
    setSeen(error);
    if (error) setShown(error);
  }
  const pick = (c: string) => {
    setShown(undefined);
    onPick(c);
  };
  const usable = vouchers.filter((v) => v.usable !== false);

  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-3 rounded-[16px] border border-neutral-5 p-4 lg:gap-4 lg:p-6">
      <div className="flex items-center justify-between">
        <h2 id={`${id}-title`} className="text-body-18 text-neutral-1 lg:text-title-24">{t.title}</h2>
        <button type="button" onClick={onViewAll} className="flex items-center gap-0.5 text-body-12 text-primary-4 lg:hidden">
          {t.viewAll}
          <ChevronRight aria-hidden className="size-3.5" />
        </button>
      </div>
      {freeShipping ? <FreeshipProgress freeShipping={freeShipping} currency={currency} locale={locale} dict={dict.freeship} /> : null}
      {guest ? <SignInBanner dict={dict.signInBanner} onSignIn={onSignIn} /> : null}
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) pick(code.trim());
        }}
      >
        <label htmlFor={`${id}-code`} className="text-body-12 text-neutral-2 lg:text-body-14">{t.label}</label>
        <div className="flex items-center gap-2">
          <Input
            id={`${id}-code`}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setShown(undefined);
            }}
            placeholder={t.placeholder}
            aria-invalid={shown ? true : undefined}
            aria-describedby={shown ? `${id}-error` : undefined}
            className="h-12 flex-1"
          />
          <Button type="submit" tone="black" size="lg" className="h-12 px-6" disabled={!code.trim()}>{t.apply}</Button>
        </div>
        {shown ? (
          <p id={`${id}-error`} role="alert" className="text-body-14 text-red-2">
            {fill(t.errors[shown.reason], { code: shown.code })}
          </p>
        ) : null}
      </form>
      {usable.length > 0 ? (
        <div role="radiogroup" aria-label={t.list} className="-mr-4 flex gap-2 overflow-x-auto pr-4 lg:-mr-6 lg:pr-6">
          {usable.map((v) => (
            <div key={v.code} className="w-[280px] shrink-0 lg:w-[342px]">
              <VoucherTicket voucher={v} locale={locale} dict={dict.voucherTicket} placement="cart" name={`${id}-vouchers`} picked={v.code === applied} onPick={pick} />
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

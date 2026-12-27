'use client';
import { useId } from 'react';
import { ChevronRight } from '@untitledui/icons';
import type { FreeShipping, Voucher, VoucherError } from '@/lib/api/schemas/cart';
import type { Currency } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { RadioGroup } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import { FreeshipProgress } from './freeship-progress';
import { SignInBanner } from './sign-in-banner';
import { VoucherCodeBox } from './voucher-code-box';
import { VoucherTicket } from './voucher-ticket';

/**
 * @summary The cart's "Mã giảm giá" card: Freeship bar, guest sign-in banner, code box and a row of voucher tickets.
 *
 * Frames 1097:60296 (desktop), 1131:8449 (mobile). It shows what the pricing response says and
 * reports the shopper's pick through `onPick`; the cart keeps the pick and clears it when the
 * backend refuses it. Every voucher is a ticket with a radio, one group, in the response's order;
 * one the response marks not usable is greyed and cannot be picked. The mobile "Xem tất cả" opens the pop-up through `onViewAll`.
 */
export function VoucherCard({
  vouchers, loading, applied, error, onClearError, freeShipping, guest, currency, locale, dict, onPick, onSignIn, onViewAll,
}: {
  vouchers: Voucher[];
  /** The first price is still asked for: grey tickets keep the row's room (#604). */
  loading?: boolean;
  /** The code the server applied. */
  applied: string | undefined;
  /** Why the picked code was refused: the cart's `useShownError`, shared with the pop-up. */
  error: VoucherError | undefined;
  /** Called when the shopper types or picks, so the reason can go. */
  onClearError: () => void;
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
  const pick = (c: string) => {
    onClearError();
    onPick(c);
  };

  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-3 rounded-2xl border border-neutral-5 p-4 lg:gap-4 lg:p-6">
      <div className="flex items-center justify-between">
        <h2 id={`${id}-title`} className="text-body-18 text-neutral-1 lg:text-title-24">{t.title}</h2>
        <button type="button" onClick={onViewAll} className="flex items-center gap-0.5 text-body-12 text-primary-4 max-lg:tap-44 lg:hidden">
          {t.viewAll}
          <ChevronRight aria-hidden className="size-3.5" />
        </button>
      </div>
      {freeShipping ? <FreeshipProgress freeShipping={freeShipping} currency={currency} locale={locale} dict={dict.freeship} /> : null}
      {guest ? <SignInBanner dict={dict.signInBanner} onSignIn={onSignIn} /> : null}
      <VoucherCodeBox dict={t} error={error} onApply={pick} onType={onClearError} />
      {vouchers.length > 0 ? (
        // The row scrolls, not the group: Base UI would scroll a group to its picked radio as the page loads.
        // The scrollbar under the tickets (`2649:71612`, `2649:71596`) shows on hover and while scrolling (designer, 27 Dec);
        // a touch screen has no hover, and shows its own only while it scrolls.
        <div className="-mr-4 overflow-x-auto pb-3.5 [scrollbar-color:var(--color-neutral-5)_transparent] [scrollbar-width:thin] [@media(hover:hover)]:[&:not(:hover,:focus-within)]:[scrollbar-color:transparent_transparent] lg:-mr-6">
          <RadioGroup aria-label={t.list} value={applied ?? null} onValueChange={pick} className="flex w-max gap-2 pr-4 lg:pr-6">
            {vouchers.map((v) => (
              <div key={v.code} className="w-[280px] shrink-0 lg:w-[342px]">
                <VoucherTicket voucher={v} locale={locale} dict={dict.voucherTicket} placement="cart" />
              </div>
            ))}
          </RadioGroup>
        </div>
      ) : loading ? (
        // Each the size of a ticket in the row above.
        <div className="-mr-4 flex gap-2 overflow-hidden pb-3.5 lg:-mr-6">
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-25.5 w-[280px] shrink-0 rounded-2xl lg:h-33.5 lg:w-[342px]" />)}
        </div>
      ) : null}
    </section>
  );
}

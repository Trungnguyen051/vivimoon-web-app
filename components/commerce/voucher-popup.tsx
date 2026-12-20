'use client';
import type { Voucher, VoucherError } from '@/lib/api/schemas/cart';
import type { Currency } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SignInBanner } from './sign-in-banner';
import { VoucherCodeBox, useShownError } from './voucher-code-box';
import { VoucherTicket } from './voucher-ticket';

/**
 * @summary The mobile voucher pop-up behind "Xem tất cả": code box, guest banner and every voucher as a pop-up ticket.
 *
 * Frame 1135:9015 (tickets 1131:8492). Shows what the pricing response says, in its order, greyed
 * when a voucher cannot be used yet; picking or applying calls `onPick` at once and the pop-up
 * stays open. The cart passes `open` false from the desktop breakpoint up, so it exists on phones only.
 */
export function VoucherPopup({
  open, onOpenChange, vouchers, applied, error, guest, currency, locale, dict, onPick, onSignIn,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vouchers: Voucher[];
  /** The code the server applied. */
  applied: string | undefined;
  error: VoucherError | undefined;
  /** Shows the sign-in banner. */
  guest: boolean;
  currency: Currency; locale: Locale; dict: Dictionary;
  onPick: (code: string) => void;
  onSignIn: () => void;
}) {
  const t = dict.cart.voucher;
  const [shown, clearShown] = useShownError(error);
  const pick = (c: string) => {
    clearShown();
    onPick(c);
  };
  const last = vouchers.at(-1);
  const missing = last?.usable === false ? last.missing : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={dict.voucherTicket.close} className="max-h-[calc(100dvh-6rem)] grid-rows-[auto_1fr] gap-4 p-4 sm:max-w-[343px]">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
        </DialogHeader>
        <div className="-mx-4 flex min-h-0 flex-col gap-4 overflow-y-auto px-4">
          <VoucherCodeBox dict={t} error={shown} onApply={pick} onType={clearShown} />
          {guest ? <SignInBanner dict={dict.signInBanner} onSignIn={onSignIn} /> : null}
          <p className="text-body-14 text-neutral-1">{t.popupList}</p>
          <div role="radiogroup" aria-label={t.list} className="flex flex-col gap-2">
            {vouchers.map((v) => (
              <VoucherTicket key={v.code} voucher={v} locale={locale} dict={dict.voucherTicket} placement="popup" name="voucher-popup" picked={v.code === applied} onPick={pick} />
            ))}
          </div>
          {missing ? <p className="text-body-12 text-neutral-3">{fill(t.lastMissing, { amount: formatPrice(missing, currency, locale) })}</p> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

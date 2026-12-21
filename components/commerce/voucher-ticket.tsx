'use client';
import { useId, useState } from 'react';
import Image from 'next/image';
import { Tag01 } from '@untitledui/icons';
import type { Voucher } from '@/lib/api/schemas/cart';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatDate, formatPrice, formatTime } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { Radio } from '@/components/ui/radio';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const DAY_MS = 86_400_000;

/** Where a ticket is drawn: the sign-up welcome step, a row of the cart's "Mã giảm giá" card, or the mobile voucher pop-up. */
type VoucherTicketPlacement = 'welcome' | 'cart' | 'popup';

/**
 * @summary One voucher drawn as a ticket, with its "Điều kiện" dialog; in the cart row it is also a radio to pick it.
 *
 * The shared ticket (spec #343, #399), as the frames draw it: the welcome step (desktop 1196:24876
 * has no code, mobile 1430:29436 adds it to its second line) and the cart's row (1097:65807
 * desktop, 1131:8492 mobile: the code on both, "HSD{date}", a radio at the right). `placement`
 * changes only the second line, the expiry line and the radio. The pop-up's ticket (1135:9015)
 * writes the condition alone and "Hết hạn lúc {time} {date}"; its radio is the cart row's. A voucher the response marks
 * `usable: false` is greyed and its radio disabled; its "Điều kiện" still opens. The stubs are
 * the frames' own artwork. To show a voucher with nothing to open, there is no other component.
 */
export function VoucherTicket({
  voucher,
  locale,
  dict,
  placement = 'welcome',
  name,
  picked = false,
  onPick,
}: {
  voucher: Voucher;
  locale: Locale;
  dict: Dictionary['voucherTicket'];
  placement?: VoucherTicketPlacement;
  /** The radio group's name, for `placement="cart"`: the tickets of one row share it. */
  name?: string;
  /** Whether this voucher is the applied one: its radio is filled. */
  picked?: boolean;
  /** Called when the shopper picks this ticket (`placement="cart"`). */
  onPick?: (code: string) => void;
}) {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const inCart = placement === 'cart';
  const popup = placement === 'popup';
  const greyed = voucher.usable === false;
  // Vouchers carry no currency: the shop sells in đồng.
  const condition = voucher.minSpend ? fill(dict.minSpend, { amount: formatPrice(voucher.minSpend, 'VND', locale) }) : dict.anyOrder;
  // Counted from when the ticket is first drawn, so a re-render never changes it.
  const [now] = useState(Date.now);
  const daysLeft = Math.max(1, Math.ceil((Date.parse(voucher.expiresAt) - now) / DAY_MS));

  return (
    <div className={cn('flex w-full', greyed && 'opacity-50')}>
      <div className="relative w-[42.89px] shrink-0 self-stretch lg:w-14">
        <Image src="/voucher/ticket-stub-mobile.svg" alt="" width={42.89} height={86} className="absolute inset-0 size-full lg:hidden" />
        <Image src="/voucher/ticket-stub-desktop.svg" alt="" width={56.02} height={110.09} className="absolute inset-0 hidden size-full lg:block" />
        <Tag01 aria-hidden className="absolute top-1/2 left-1/2 hidden size-5 -translate-x-1/2 -translate-y-1/2 text-primary-3 lg:block" />
      </div>
      <div className={cn('flex min-w-0 flex-1 items-center gap-2 rounded-r-[16px] border-y border-r border-primary-2 bg-white p-3 lg:border-primary-4', popup && 'relative')}>
        <div className="flex min-w-0 flex-1 flex-col gap-2 lg:gap-3">
          <div className="flex flex-col lg:gap-1">
            <p id={titleId} className={cn('text-body-14 text-neutral-1 lg:text-body-16', popup && 'pr-8')}>{voucher.title}</p>
            <p className="text-body-12 text-neutral-2 lg:text-body-16">
              {condition}
              {/* The welcome frames write the code on mobile only; the cart's row writes it on both. */}
              {popup ? null : <span className={inCart ? undefined : 'lg:hidden'}> · {fill(dict.code, { code: voucher.code })}</span>}
            </p>
          </div>
          <div className={cn('flex items-center gap-2 text-body-12 lg:items-start lg:text-body-14', popup && 'justify-between')}>
            <p className="text-neutral-3">
              {popup
                ? fill(dict.expiresAt, { time: formatTime(voucher.expiresAt, locale, 'Asia/Ho_Chi_Minh'), date: formatDate(voucher.expiresAt) })
                : inCart ? fill(dict.expiresOn, { date: formatDate(voucher.expiresAt) }) : fillCount(dict.expires, daysLeft, locale)}
            </p>
            <button type="button" onClick={() => setOpen(true)} aria-describedby={titleId} className="shrink-0 whitespace-nowrap text-blue hover:underline max-lg:tap-44">
              {dict.conditions}
            </button>
          </div>
        </div>
        {inCart || popup ? (
          <Radio
            name={name}
            value={voucher.code}
            checked={picked}
            disabled={greyed}
            // The pop-up's radio sits at the top right, so "Điều kiện" can take the row's right end.
            className={popup ? 'absolute top-3 right-3' : undefined}
            onChange={() => onPick?.(voucher.code)}
            aria-labelledby={titleId}
          />
        ) : null}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={dict.close}>
          <DialogHeader>
            <DialogTitle>{voucher.title}</DialogTitle>
            <DialogDescription>{voucher.description}</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

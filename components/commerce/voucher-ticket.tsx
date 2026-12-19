'use client';
import { useId, useState } from 'react';
import Image from 'next/image';
import { Tag01 } from '@untitledui/icons';
import type { Voucher } from '@/lib/api/schemas/cart';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';

const DAY_MS = 86_400_000;

/**
 * @summary One voucher drawn as a ticket, for showing what a wallet holds; to let the shopper pick one in the cart, use `VoucherPicker`.
 *
 * The shared ticket (spec #343, `VoucherTicket`), as the welcome frames draw it: desktop
 * (1196:24876) has no code, mobile (1430:29436) adds the code to its second line. The stubs are
 * the frames' own artwork. The Cart spec extends it for its carousel and pop-up.
 */
export function VoucherTicket({
  voucher,
  locale,
  dict,
  onShowConditions,
}: {
  voucher: Voucher;
  locale: Locale;
  dict: Dictionary['voucherTicket'];
  /** Opens the voucher's conditions. Without it the ticket has no "Điều kiện": what it opens is the Cart spec's (designer gap 12). */
  onShowConditions?: () => void;
}) {
  const titleId = useId();
  // Vouchers carry no currency: the shop sells in đồng.
  const condition = voucher.minSpend ? fill(dict.minSpend, { amount: formatPrice(voucher.minSpend, 'VND', locale) }) : dict.anyOrder;
  // Counted from when the ticket is first drawn, so a re-render never changes it.
  const [now] = useState(Date.now);
  const daysLeft = Math.max(1, Math.ceil((Date.parse(voucher.expiresAt) - now) / DAY_MS));

  return (
    <div className="flex w-full">
      <div className="relative w-[42.89px] shrink-0 self-stretch lg:w-14">
        <Image src="/voucher/ticket-stub-mobile.svg" alt="" width={42.89} height={86} className="absolute inset-0 size-full lg:hidden" />
        <Image src="/voucher/ticket-stub-desktop.svg" alt="" width={56.02} height={110.09} className="absolute inset-0 hidden size-full lg:block" />
        <Tag01 aria-hidden className="absolute top-1/2 left-1/2 hidden size-5 -translate-x-1/2 -translate-y-1/2 text-primary-3 lg:block" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-r-[16px] border-y border-r border-primary-2 bg-white p-3 lg:gap-3 lg:border-primary-4">
        <div className="flex flex-col lg:gap-1">
          <p id={titleId} className="text-body-14 text-neutral-1 lg:text-body-16">{voucher.title}</p>
          <p className="text-body-12 text-neutral-2 lg:text-body-16">
            {condition}
            {/* The mobile frame writes the code here; desktop has none. */}
            <span className="lg:hidden"> · {fill(dict.code, { code: voucher.code })}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 text-body-12 lg:items-start lg:text-body-14">
          <p className="text-neutral-3">{fillCount(dict.expires, daysLeft, locale)}</p>
          {onShowConditions ? (
            <button type="button" onClick={onShowConditions} aria-describedby={titleId} className="text-blue hover:underline">
              {dict.conditions}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

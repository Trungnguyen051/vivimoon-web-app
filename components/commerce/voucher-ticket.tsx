'use client';
import { useId, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Tag01 } from '@untitledui/icons';
import type { Voucher } from '@/lib/api/schemas/cart';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatDate, formatPrice, formatTime } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { DAY_MS } from '@/lib/vouchers/wallet';
import { Button } from '@/components/ui/button';
import { RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import ticketStubDesktop from '@/assets/voucher/ticket-stub-desktop.svg';
import ticketStubMobile from '@/assets/voucher/ticket-stub-mobile.svg';


/**
 * Where a ticket is drawn: the sign-up welcome step, a row of the cart's "Mã giảm giá" card, the mobile voucher pop-up, a card of
 * the Voucher Wallet, or inside the "Điều kiện voucher" pop-up (the wallet's card again, its "Điều kiện" drawn but inert): `wallet-terms`
 * when the wallet opened it, `terms`, without "Dùng", when any other placement did (spec #526, answer 24; one pair of frames, `1296:30483` and `1355:27125`).
 * On a phone `wallet-terms` is the desktop card (`1433:29084`) and `terms` the phone's list card (`1355:26643`): a ruling after #540 (23 Dec) leaves the latter as it is.
 */
type VoucherTicketPlacement = 'welcome' | 'cart' | 'popup' | 'wallet' | 'terms' | 'wallet-terms';

/**
 * @summary One voucher drawn as a ticket, with the "Điều kiện voucher" pop-up behind its "Điều kiện"; in the cart row it is also a radio to pick it.
 *
 * The shared ticket (spec #343, #399), as the frames draw it: the welcome step (desktop 1196:24876
 * has no code, mobile 1430:29436 adds it to its second line) and the cart's row (1097:65807
 * desktop, 1131:8492 mobile: the code on both, "HSD{date}", a radio at the right). `placement`
 * changes only the second line, the expiry line and the radio. The pop-up's ticket (1135:9015)
 * writes the condition alone and "Hết hạn lúc {time} {date}"; its radio is the cart row's. A voucher the response marks
 * `usable: false` is greyed and its radio disabled; its "Điều kiện" still opens. The stubs are
 * the frames' own artwork. To show a voucher with nothing to open, there is no other component.
 *
 * `placement="wallet"` is the Voucher Wallet's card (`1296:29766`, `1355:26643`: the cart's ticket with a button where the radio is):
 * the condition and code on both widths, "HSD {date}" or, in red, "Còn {n} ngày · HSD {date}" when `daysLeft` is there, "Điều kiện"
 * and "Dùng" (`onUse`). A used one is faded with the order it went to (a link to `usedHref`) and a grey "Đã dùng" pill; an expired one
 * is faded with a grey "Hết hạn" pill.
 *
 * "Điều kiện" opens one pop-up in every placement, "Điều kiện voucher" (`1296:30483`, `1355:27125`): the wallet's card again as the frames
 * draw it (its own "Điều kiện" inert, as the terms are already open) and the voucher's `terms` as a list, or its description when it has
 * none. Only the wallet's has "Sử dụng ngay", and "Dùng" on its card, which does the same (spec #526, answer 24).
 * On a short screen the ticket and the terms scroll, and the title and the buttons stay in view.
 */
export function VoucherTicket({
  voucher,
  locale,
  dict,
  placement = 'welcome',
  onUse,
  usedHref,
}: {
  voucher: Voucher;
  locale: Locale;
  dict: Dictionary['voucherTicket'];
  /** `cart` and `popup` draw a radio (its value is the code): put those tickets in one `RadioGroup`, which holds the pick. */
  placement?: VoucherTicketPlacement;
  /** Called by "Dùng" and "Sử dụng ngay" (`placement="wallet"`), which are only on a voucher whose `status` is `active`; both are off while it is absent (the wallet gives it once the cart has loaded). */
  onUse?: (voucher: Voucher) => void;
  /** Where a used voucher's order is (`placement="wallet"`): the link in "Đã dùng cho đơn #…". */
  usedHref?: string;
}) {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const inCart = placement === 'cart';
  const popup = placement === 'popup';
  // Only the wallet has something for "Dùng" to do; `onUse` cannot say so, as the wallet leaves it out until the cart has loaded.
  const usesVoucher = placement === 'wallet' || placement === 'wallet-terms';
  const terms = placement === 'terms' || placement === 'wallet-terms';
  // Drawn as the wallet's card.
  const wallet = placement === 'wallet' || terms;
  // The wallet's pop-up draws the desktop card on a phone too, but with the kit's own phone "Dùng".
  const desktopCard = placement === 'wallet-terms';
  const active = voucher.status === 'active';
  const faded = wallet && !active;
  const greyed = voucher.usable === false;
  // Vouchers carry no currency: the shop sells in đồng.
  const condition = voucher.minSpend ? fill(dict.minSpend, { amount: formatPrice(voucher.minSpend, 'VND', locale) }) : dict.anyOrder;
  // Counted from when the ticket is first drawn, so a re-render never changes it.
  const [now] = useState(Date.now);
  const daysLeft = Math.max(1, Math.ceil((Date.parse(voucher.expiresAt) - now) / DAY_MS));

  const usedOrder = voucher.usedOn && usedHref
    ? { href: usedHref, text: fill(dict.usedOn, { code: voucher.usedOn.orderCode, date: formatDate(voucher.usedOn.usedAt) }) }
    : undefined;
  const expiry = fill(dict.walletExpiry, { date: formatDate(voucher.expiresAt) });
  // The no-break space keeps "HSD {date}" on one line. The wallet's pop-up on a 360px phone has no room for that line: there it may break before the date, not inside it.
  const walletExpiry = desktopCard ? expiry : expiry.replace(' ', '\u00a0');
  // The pop-up's "Dùng" and "Sử dụng ngay" both close it and hand the voucher on.
  const useFromPopup = onUse ? () => {
    setOpen(false);
    onUse(voucher);
  } : undefined;

  return (
    <div className={cn('flex w-full', greyed && 'opacity-50', wallet && 'drop-shadow-[0_0_6px_#00000014]')}>
      <div className={cn('relative shrink-0 self-stretch', wallet ? 'w-14' : 'w-[42.89px] lg:w-14', faded && 'opacity-35')}>
        {wallet ? null : <Image src={ticketStubMobile} alt="" width={42.89} height={86} className="absolute inset-0 size-full lg:hidden" />}
        {/* The wallet stands behind a loading screen, where a lazy picture waits until the page shows (#593). */}
        <Image src={ticketStubDesktop} alt="" width={56.02} height={110.09} loading={wallet ? 'eager' : undefined} className={cn('absolute inset-0 size-full', !wallet && 'hidden lg:block')} />
        <Tag01 aria-hidden className={cn('absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-primary-3', !wallet && 'hidden lg:block')} />
      </div>
      <div
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 rounded-r-2xl border-y border-r border-primary-2 bg-white p-3 lg:border-primary-4',
          popup && 'relative',
          wallet && 'gap-3 rounded-r-3xl border-neutral-6 py-2 pr-3 pl-2 pb-3 lg:border-neutral-6 lg:py-4 lg:pr-5 lg:pl-4',
          desktopCard && 'py-4 pr-5 pl-4',
        )}
      >
        <div className={cn('flex min-w-0 flex-1 flex-col gap-2 lg:gap-3', wallet && 'gap-1 lg:gap-1', desktopCard && 'wrap-anywhere')}>
          <div className={cn('flex flex-col lg:gap-1', desktopCard && 'gap-1')}>
            <p id={titleId} className={cn('text-body-14 text-neutral-1 lg:text-body-16', popup && 'pr-8', wallet && 'lg:text-body-18', desktopCard && 'text-body-18', faded && 'text-neutral-3')}>{voucher.title}</p>
            <p className={cn('text-body-12 text-neutral-2 lg:text-body-16', desktopCard && 'text-body-16', faded && 'text-neutral-3')}>
              {condition}
              {/* The welcome frames write the code on mobile only; the cart's and the wallet's rows write it on both. */}
              {popup ? null : <span className={inCart || wallet ? undefined : 'lg:hidden'}> · {fill(dict.code, { code: voucher.code })}</span>}
            </p>
          </div>
          {/* The wallet's line is long enough to wrap: inline, so "Điều kiện" follows the date and not the wrapped block's edge. */}
          <div className={cn('flex items-center gap-2 text-body-12 lg:items-start lg:text-body-14', wallet && 'block', desktopCard && 'text-body-14')}>
            {wallet ? (
              usedOrder ? (
                <Link href={usedOrder.href} className="mr-2 text-neutral-3 underline-offset-2 hover:underline">{usedOrder.text}</Link>
              ) : (
                <p className={cn('mr-2 inline', voucher.daysLeft && active ? 'text-red-2' : 'text-neutral-3')}>
                  {voucher.daysLeft && active ? `${fillCount(dict.daysLeft, voucher.daysLeft, locale)} · ${walletExpiry}` : walletExpiry}
                </p>
              )
            ) : (
              <p className="text-neutral-3">
                {popup
                  ? fill(dict.expiresAt, { time: formatTime(voucher.expiresAt, locale, 'Asia/Ho_Chi_Minh'), date: formatDate(voucher.expiresAt) })
                  : inCart ? fill(dict.expiresOn, { date: formatDate(voucher.expiresAt) }) : fillCount(dict.expires, daysLeft, locale)}
              </p>
            )}
            {terms ? (
              // Drawn as the frame has it; the terms are already open, so it does nothing. `inline-block` lets the line break before it.
              <span className={cn('whitespace-nowrap text-blue', desktopCard && 'inline-block')}>{dict.conditions}</span>
            ) : (
              <button type="button" onClick={() => setOpen(true)} aria-describedby={titleId} className="shrink-0 whitespace-nowrap text-blue hover:underline max-lg:tap-44">
                {dict.conditions}
              </button>
            )}
          </div>
        </div>
        {inCart || popup ? (
          <RadioGroupItem
            value={voucher.code}
            disabled={greyed}
            // The pop-up's radio sits at the top right, so the date and "Điều kiện" get the row's full width.
            className={popup ? 'absolute top-3 right-3' : undefined}
            aria-labelledby={titleId}
          />
        ) : null}
        {usesVoucher ? (
          active ? (
            <Button type="button" size="sm" tone="gold" aria-describedby={titleId} disabled={!onUse} onClick={() => onUse?.(voucher)}>{dict.use}</Button>
          ) : (
            // Figma draws the pill as the CTA in its Disable colour (`1424:104637`), so it is the kit's disabled button: the state it names, not an action.
            <Button type="button" size="sm" tone="gold" disabled>{voucher.status === 'used' ? dict.usedPill : dict.expiredPill}</Button>
          )
        ) : null}
      </div>
      {terms ? null : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent
            ref={popupRef}
            closeLabel={dict.close}
            // The first control, as by default, and not the scrolled part around it, which a Tab reaches.
            initialFocus={() => popupRef.current?.querySelector<HTMLElement>('a[href], button:enabled') ?? true}
            className="max-h-[calc(100dvh-4rem)] grid-rows-[auto_minmax(0,1fr)] max-lg:gap-4"
          >
            <DialogTitle className="text-title-24 lg:text-title-32">{dict.termsTitle}</DialogTitle>
            {/* On a short screen this part scrolls, by keyboard too. Its padding, taken back by the margin, keeps the ticket's shadow whole. */}
            <div
              role="group" aria-label={dict.termsTitle} tabIndex={0}
              className="-m-3 flex flex-col gap-4 overflow-y-auto rounded-2xl p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring lg:gap-6"
            >
              <VoucherTicket voucher={voucher} locale={locale} dict={dict} placement={usesVoucher ? 'wallet-terms' : 'terms'} onUse={useFromPopup} usedHref={usedHref} />
              <DialogDescription render={<div />} className="text-neutral-2">
                {voucher.terms?.length ? (
                  <ul className="flex list-disc flex-col gap-4 pl-5 max-lg:text-body-14 lg:gap-2">
                    {voucher.terms.map((line) => <li key={line}>{line}</li>)}
                  </ul>
                ) : (
                  <p>{voucher.description}</p>
                )}
              </DialogDescription>
            </div>
            {usesVoucher && active ? (
              <Button
                type="button" tone="gold" size="lg" className="w-full" disabled={!useFromPopup}
                onClick={useFromPopup}
              >
                {dict.useNow}
              </Button>
            ) : null}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

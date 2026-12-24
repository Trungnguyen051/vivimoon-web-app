'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp } from '@untitledui/icons';
import type { Currency } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { useBuyNow } from '@/features/cart/use-buy-now';
import { Button, buttonVariants } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { cn } from '@/lib/utils/cn';
import { useDesktop } from './use-desktop';

interface BarFaceProps {
  total: number | null;
  /** Left out at 0. */
  saved: number;
  label: string;
  /** Where the cart's order goes: pressing it drops a "Mua ngay" left unfinished. `disabled` shows the kit's disabled button instead. Give `href` or `form`. */
  href?: string;
  /** The id of a form the action submits, as a submit button, instead of going to `href` (checkout). */
  form?: string;
  disabled: boolean;
  currency: Currency; locale: Locale; dict: Dictionary;
  /** The phone chevron's state, when the bar has a details sheet. */
  detail?: { open: boolean; onToggle: () => void };
  /** Called when the action is pressed, before it acts: the sheet's copy closes the sheet so the page's errors show. */
  onAction?: () => void;
}

// The one button class both faces share: a rectangle the bar's height on desktop, a pill on a phone.
const actionClass = 'max-lg:h-12 lg:h-full lg:w-64.5 lg:rounded-none lg:text-body-20 lg:shadow-none';

function BarFace({ total, saved, label, href, form, disabled, currency, locale, dict, detail, onAction }: BarFaceProps) {
  const { clearBuyNowLine } = useBuyNow();
  const money = (n: number) => formatPrice(n, currency, locale);
  const totalText = total === null ? '—' : money(total);
  const Chevron = detail?.open ? ChevronDown : ChevronUp;
  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5 lg:flex-none lg:items-end lg:gap-0 lg:py-3">
        <p className="text-body-12 text-neutral-3 lg:hidden">{dict.cart.total}</p>
        {detail ? (
          <button
            type="button"
            onClick={detail.onToggle}
            aria-expanded={detail.open}
            className="flex items-center gap-1 rounded-sm text-body-18 text-neutral-1 max-lg:tap-44 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {totalText}
            <span className="sr-only">{dict.cart.showDetails}</span>
            <Chevron aria-hidden className="size-4" />
          </button>
        ) : (
          <p className="text-body-18 text-neutral-1 lg:text-body-28">{totalText}</p>
        )}
        {saved > 0 ? <p className="text-body-12 text-primary-4 lg:text-body-16 lg:text-neutral-2">{fill(dict.cart.savedBar, { amount: money(saved) })}</p> : null}
      </div>
      {form ? (
        <Button type="submit" form={form} size="lg" disabled={disabled} onClick={onAction} className={actionClass}>{label}</Button>
      ) : disabled ? (
        <Button size="lg" disabled className={actionClass}>{label}</Button>
      ) : (
        // Checkout takes a "Mua ngay" line over the ticked ones, and one left before checkout opened is still in the store.
        <Link href={href ?? '#'} onClick={clearBuyNowLine} className={cn(buttonVariants({ size: 'lg' }), actionClass)}>{label}</Link>
      )}
    </>
  );
}

/**
 * @summary The bar fixed to the bottom of the screen with the total, the saving and the one way on ("Đặt hàng").
 *
 * Frames 1097:66572 (desktop), 1131:8672 (mobile), 1135:9715 (under the sheet). Shows the response's
 * `total` and `saved` as given. It reserves its own room: `app/globals.css` gives the page
 * bottom padding of `--action-bar-height` while a `[data-action-bar]` is mounted, and the bar is exactly that tall.
 * With `details`, a phone chevron opens a bottom sheet of the payment rows; the bar stays visible under it.
 * Shared: checkout reuses it with "Thanh toán", submitting its form (`form`). For an action inside a card use `Button`.
 */
export function StickyActionBar({ details, className, ...face }: Omit<BarFaceProps, 'detail' | 'onAction'> & {
  /** For how the page brings the bar in. */
  className?: string;
  /** The sheet's rows, drawn by the caller (a `CartTotals` in its `split` form). Absent: no chevron, no sheet. */
  details?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  // Desktop has no chevron and no sheet.
  const phone = !useDesktop() && details !== undefined;
  // Growing to desktop closes the sheet for good: shrinking back must not reopen it.
  if (!phone && open) setOpen(false);
  const detail = phone ? { open, onToggle: () => setOpen((o) => !o) } : undefined;
  const base = 'flex h-(--action-bar-height) items-start gap-3 bg-white px-4 pt-3 lg:items-stretch lg:justify-end lg:p-0';
  return (
    <>
      <div
        data-action-bar=""
        className={cn(base, 'fixed inset-x-0 bottom-0 z-40 shadow-[0_-2px_6px_#00000014] lg:shadow-[0_-3px_4px_#0000001f]', className)}
      >
        <BarFace {...face} detail={detail} />
      </div>
      {phone ? (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent closeLabel={face.dict.common.close} className="[--drawer-x-top:27px]">
            <DrawerHeader className="pt-6 pb-3"><DrawerTitle>{face.dict.cart.paymentDetails}</DrawerTitle></DrawerHeader>
            <div className="px-4 pt-1 pb-4">{details}</div>
            {/* The bar again, as 1135:9715 draws it inside the sheet: the page's own is dimmed and inert behind the open dialog. */}
            <div className={cn(base, 'border-t border-neutral-5')}>
              <BarFace {...face} detail={detail} onAction={() => setOpen(false)} />
            </div>
          </DrawerContent>
        </Drawer>
      ) : null}
    </>
  );
}

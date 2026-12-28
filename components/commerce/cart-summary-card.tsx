import type { Currency } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { CartTotals } from './cart-totals';

/**
 * @summary The cart's "Tóm tắt đơn hàng" card: the totals, a failed-price message with "Thử lại", and the notes for lines that are not counted.
 *
 * Frames 1097:65631 (desktop), 1131:8517 (mobile). Holds no action to check out: that is the sticky bar's.
 * Checkout reuses it: `children` (the order lines, desktop card, 1098:71698), or `title` "Chi tiết thanh toán" with `flat` for the
 * phone's card under the form (1133:8693). For the sheet's split form use `CartTotals` alone.
 */
export function CartSummaryCard({
  subtotal, subtotalCount, saved, shipping, total, failed, onRetry, unavailableNote, needsRxNote, currency, locale, dict, title, flat, children,
}: {
  subtotal: number | null; subtotalCount: number; saved: number | null; shipping: number | null; total: number | null;
  /** Pricing failed: says so and offers `onRetry`. */
  failed: boolean;
  onRetry: () => void;
  /** A ticked line is no longer sold: notes it is not counted and why "Đặt hàng" is off. */
  unavailableNote: boolean;
  /** A ticked lens carries no power: the same two notes in its own words. */
  needsRxNote: boolean;
  currency: Currency; locale: Locale; dict: Dictionary;
  /** The heading; defaults to "Tóm tắt đơn hàng". */
  title?: string;
  /** The phone's flat section: no border, radius or shadow. */
  flat?: boolean;
  /** Drawn between the heading and the totals. */
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label={title ?? dict.cart.orderSummary}
      className={cn(
        'relative flex flex-col gap-2.5 bg-white lg:gap-5',
        flat ? 'px-4 py-5' : 'rounded-2xl border border-neutral-5 p-4 lg:rounded-[40px] lg:p-8 lg:shadow-[0_0_6px_#00000014]',
      )}
    >
      <h2 className={cn('text-body-18 text-neutral-1', !flat && 'lg:text-title-28')}>{title ?? dict.cart.orderSummary}</h2>
      {children}
      <CartTotals
        subtotal={subtotal} subtotalCount={subtotalCount} saved={saved} shipping={shipping} total={total}
        currency={currency} locale={locale} dict={dict}
      />
      {/* Mounted before its text arrives, so a failed price is announced. Empty, it leaves the flow (`absolute`), so it adds no gap to the card. */}
      <div role="status" className="flex items-center justify-between gap-3 text-body-14 text-red-2 empty:absolute">
        {failed ? (
          <>
            <p>{dict.cart.priceError}</p>
            <Button variant="outline" tone="red" size="sm" onClick={onRetry}>{dict.cart.retry}</Button>
          </>
        ) : null}
      </div>
      {unavailableNote ? (
        <>
          <p className="text-body-12 text-neutral-2 lg:text-body-14">{dict.cart.unavailableNote}</p>
          {/* "Đặt hàng" is off while a ticked line is unsold (ADR 0012, as today): say what to do. */}
          <p className="text-body-12 text-destructive lg:text-body-14">{dict.cart.unavailableBlocksCheckout}</p>
        </>
      ) : null}
      {needsRxNote ? (
        <>
          <p className="text-body-12 text-neutral-2 lg:text-body-14">{dict.cart.needsRxNote}</p>
          <p className="text-body-12 text-destructive lg:text-body-14">{dict.cart.needsRxBlocksCheckout}</p>
        </>
      ) : null}
    </section>
  );
}

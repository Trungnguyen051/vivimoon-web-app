import type { Currency } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Button } from '@/components/ui/button';
import { CartTotals } from './cart-totals';

/**
 * @summary The cart's "Tóm tắt đơn hàng" card: the totals, a failed-price message with "Thử lại", and the unsold-lines note.
 *
 * Frames 1097:65631 (desktop), 1131:8517 (mobile). Holds no action to check out: that is the sticky bar's.
 * For the sheet's split form use `CartTotals` alone. The checkout still draws `OrderSummary` until its own spec.
 */
export function CartSummaryCard({
  subtotal, subtotalCount, saved, shipping, total, failed, onRetry, unavailableNote, currency, locale, dict,
}: {
  subtotal: number | null; subtotalCount: number; saved: number | null; shipping: number | null; total: number | null;
  /** Pricing failed: says so and offers `onRetry`. */
  failed: boolean;
  onRetry: () => void;
  /** A ticked line is no longer sold: notes it is not counted and why "Đặt hàng" is off. */
  unavailableNote: boolean;
  currency: Currency; locale: Locale; dict: Dictionary;
}) {
  return (
    <section
      aria-label={dict.cart.orderSummary}
      className="relative flex flex-col gap-2.5 rounded-2xl border border-neutral-5 bg-white p-4 lg:gap-5 lg:rounded-[40px] lg:p-8 lg:shadow-[0_0_6px_#00000014]"
    >
      <h2 className="text-body-18 text-neutral-1 lg:text-title-28">{dict.cart.orderSummary}</h2>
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
    </section>
  );
}

import type { Currency } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';

/** What the sheet's `split` form adds: the discount in its two parts. Each is left out at 0 or absent. */
export interface CartTotalsSplit {
  productDiscount?: number;
  voucherDiscount?: number;
  /** The applied Voucher's code, named on its row. */
  voucherCode?: string;
}

/**
 * @summary The cart's money rows: subtotal, discount, shipping, a rule and the total, as the response gives them.
 *
 * Frames 1097:65631 (summary card, desktop), 1131:8517 (mobile, which is also the sheet's size) and 1135:9698 (the "Chi tiết thanh toán" sheet, `split`).
 * Every figure is the response's, never worked out here; a figure still `null` shows "—". Default form:
 * "Giảm giá" is the response's total saving. `split` form: the discount is "Giảm giá sản phẩm" and
 * "Mã giảm giá ({code})" instead, in the phone type at every width. Built to be reused by the checkout spec;
 * `OrderSummary` is the checkout's until then.
 */
export function CartTotals({
  subtotal, subtotalCount, saved, shipping, total, split, currency, locale, dict, className,
}: {
  /** `null` until the response answers, or while nothing is ticked. */
  subtotal: number | null;
  /** Units ticked: the default form's "Tạm tính ({count})", the split form's "({count} sản phẩm)". */
  subtotalCount: number;
  /** The response's total saving, "Giảm giá" of the default form; the split form does not read it. */
  saved?: number | null;
  /** `0` is "Miễn phí". */
  shipping: number | null;
  total: number | null;
  /** Switches to the sheet's form. */
  split?: CartTotalsSplit;
  currency: Currency; locale: Locale; dict: Dictionary; className?: string;
}) {
  const money = (n: number) => formatPrice(n, currency, locale);
  const figure = (n: number | null) => (n === null ? '—' : money(n));
  const t = dict.cart;
  const sheet = split !== undefined;
  const rows: { key: string; label: string; value: string }[] = [
    { key: 'subtotal', label: sheet ? fillCount(t.subtotalItems, subtotalCount, locale) : fill(t.subtotalCount, { count: subtotalCount }), value: figure(subtotal) },
  ];
  if (!sheet) {
    rows.push({ key: 'discount', label: t.discount, value: saved == null ? '—' : saved === 0 ? money(0) : `-${money(saved)}` });
  } else {
    if (split.productDiscount) rows.push({ key: 'product', label: t.productDiscount, value: `-${money(split.productDiscount)}` });
    if (split.voucherDiscount) {
      // A discount that arrives with no code is still shown, under the plain label.
      rows.push({ key: 'voucher', label: split.voucherCode ? fill(t.voucherCode, { code: split.voucherCode }) : t.discount, value: `-${money(split.voucherDiscount)}` });
    }
  }
  rows.push({ key: 'shipping', label: t.shipping, value: shipping === null ? '—' : shipping === 0 ? t.free : money(shipping) });

  return (
    <div className={cn('flex flex-col gap-2.5', !sheet && 'lg:gap-5', className)}>
      <div className={cn('flex flex-col gap-2.5 text-body-14', !sheet && 'lg:gap-3 lg:text-body-16')}>
        {rows.map((r) => (
          <div key={r.key} className="flex items-start justify-between gap-4">
            <span className="text-neutral-2">{r.label}</span>
            <span className="text-right text-neutral-1">{r.value}</span>
          </div>
        ))}
      </div>
      <hr className="border-0 border-t border-neutral-5" />
      <div className="flex items-center justify-between gap-4">
        <span className={cn('text-body-14 text-neutral-2', !sheet && 'lg:text-body-16')}>{t.total}</span>
        <span className={cn('text-right text-body-18 text-neutral-1', !sheet && 'lg:text-body-28')}>{figure(total)}</span>
      </div>
    </div>
  );
}

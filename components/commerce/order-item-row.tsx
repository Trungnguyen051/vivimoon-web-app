import { FadeImage } from '@/components/layout/fade-image';
import type { Currency } from '@/lib/api/schemas/catalog';
import type { GiftLine } from '@/lib/api/schemas/cart';
import type { CartLine } from '@/features/cart/cart.types';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { formatPrice } from '@/lib/utils/format';
import { CartGiftRow } from './cart-line-item';
import { formatLineSummary, lineTitle, type LineDict } from './line-summary';

/** The words an order line reads: its title and summary, and the Gift's label. */
export type OrderLineDict = LineDict & { cart: Pick<Dictionary['cart'], 'giftLabel'> };

/** The summary's parts, drawn with a dot between them: "Mua theo đôi • 0.0 • 0.50". An accessory's is its option. */
function summaryParts(line: CartLine, dict: OrderLineDict): string[] {
  const text = line.rx ? formatLineSummary(line, dict) : line.variantLabel;
  return text ? text.split(' · ') : [];
}

/**
 * @summary A read-only order line: picture, name, summary, "x{quantity}", the discount pill, the line total and its Gift.
 *
 * Frames 1097:67794 (the component), 1098:71701 (desktop, with a Gift), 1133:8503 (mobile). Shared by checkout and the QR page.
 * A Gift tied to a line goes in `gifts`; one tied to no line is `CartGiftRow` on its own row. For the cart's editable line use `CartLineItem`.
 */
export function OrderItemRow({ line, lineTotal = null, discountPercent, gifts = [], locale, dict }: {
  line: CartLine;
  /** The response's total for the line; `null` shows "—". */
  lineTotal?: number | null;
  /** The response's "-28%" pill; none without it. */
  discountPercent?: number;
  gifts?: GiftLine[];
  locale: Locale; dict: OrderLineDict;
}) {
  const currency: Currency = line.currency;
  const parts = summaryParts(line, dict);
  return (
    <li className="flex flex-col border-b border-neutral-6">
      <div className="flex items-start gap-4 py-4">
        <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
          {line.image ? <FadeImage src={line.image} alt="" fill className="object-cover" sizes="80px" /> : null}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <p className="text-body-16 text-neutral-1 lg:text-body-18">{lineTitle(line, dict)}</p>
            <div className="flex items-center justify-between gap-2 text-body-14 text-neutral-3 lg:text-body-16">
              <p className="flex min-w-0 flex-wrap items-center gap-2">
                {parts.map((part, i) => (
                  <span key={i} className="flex items-center gap-2">
                    {i > 0 ? <span aria-hidden className="size-1 rounded-full bg-neutral-3" /> : null}
                    {part}
                  </span>
                ))}
              </p>
              <span className="shrink-0">x{line.quantity}</span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            {discountPercent ? <span className="rounded-sm bg-red-1 px-1 py-0.5 text-body-12 text-red-2">-{discountPercent}%</span> : null}
            <p className="text-body-16 tabular-nums text-neutral-1 lg:text-body-20">
              {lineTotal === null ? '—' : formatPrice(lineTotal, currency, locale)}
            </p>
          </div>
        </div>
      </div>
      {gifts.map((g) => <CartGiftRow key={g.variantId} gift={g} dict={dict} compact className="pb-4" />)}
    </li>
  );
}

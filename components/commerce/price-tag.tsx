import { formatPrice } from '@/lib/utils/format';
import type { Currency } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils/cn';

/**
 * A price through the shared formatter, with its "was" price and discount when on sale.
 *
 * @summary One shown price, with its was-price and discount when on sale; the product card writes its own API price and discount pill instead.
 */
export function PriceTag({
  price, currency, locale, compareAtPrice, weight = 'semibold', className,
}: {
  price: number; currency: Currency; locale: Locale; compareAtPrice?: number;
  /** `regular` is the buy box's and quick-add's price as the frames draw it (1095:20870); the products pages keep `semibold`. */
  weight?: 'semibold' | 'regular';
  className?: string;
}) {
  // A "was" price at or below the price is no sale; showing it would be wrong.
  if (compareAtPrice !== undefined && compareAtPrice <= price) compareAtPrice = undefined;
  const onSale = Boolean(compareAtPrice);
  const discount = compareAtPrice ? Math.round((1 - price / compareAtPrice) * 100) : 0;
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2', className)}>
      <span className={cn(weight === 'semibold' && 'font-semibold', 'tabular-nums', onSale && 'text-primary')}>
        {formatPrice(price, currency, locale)}
      </span>
      {compareAtPrice ? (
        <>
          <span className="text-sm tabular-nums text-muted-foreground line-through">
            {formatPrice(compareAtPrice, currency, locale)}
          </span>
          <span className="text-xs font-medium text-primary">-{discount}%</span>
        </>
      ) : null}
    </div>
  );
}

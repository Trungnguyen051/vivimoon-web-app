import { Truck01 } from '@untitledui/icons';
import type { FreeShipping } from '@/lib/api/schemas/cart';
import type { Currency } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { Progress, ProgressIndicator, ProgressTrack } from '@/components/ui/progress';

/**
 * @summary The cart's Freeship bar: how much more buys free shipping, and how far the cart is.
 *
 * Frames 1097:65896 (desktop), 1131:8457 (mobile). Draws the response's `freeShipping` figures only;
 * the fill is their ratio, for drawing, never an amount shown. Leave it out when the response
 * carries none (free shipping reached).
 */
export function FreeshipProgress({ freeShipping, currency, locale, dict, className }: {
  freeShipping: FreeShipping; currency: Currency; locale: Locale; dict: Dictionary['freeship']; className?: string;
}) {
  const percent = Math.min(100, Math.max(0, ((freeShipping.threshold - freeShipping.missing) / freeShipping.threshold) * 100));
  const money = (n: number) => formatPrice(n, currency, locale);
  const text = fill(dict.remaining, { amount: money(freeShipping.missing) });
  return (
    <div className={cn('flex flex-col gap-2 rounded-2xl border border-neutral-4 bg-neutral-6 p-4', className)}>
      <p className="flex items-center gap-2 text-body-14 text-neutral-1 lg:text-body-16">
        <Truck01 aria-hidden className="size-6 shrink-0 stroke-1" />
        {text}
      </p>
      <div className="flex flex-col items-end gap-1">
        <Progress value={percent} aria-label={dict.progress} aria-valuenow={Math.round(percent)} aria-valuetext={text} className="w-full">
          <ProgressTrack><ProgressIndicator /></ProgressTrack>
        </Progress>
        <p className="text-body-14 text-neutral-1 lg:text-body-16">{money(freeShipping.threshold)}</p>
      </div>
    </div>
  );
}

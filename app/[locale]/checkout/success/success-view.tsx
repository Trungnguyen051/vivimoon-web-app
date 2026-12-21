'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { Check, Gift } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import type { Product } from '@/lib/api/schemas/catalog';
import { useCart } from '@/features/cart/use-cart';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { cartLinesToGa4Items } from '@/lib/analytics/events';
import { productListPath } from '@/lib/products/listing-url';
import { cn } from '@/lib/utils/cn';
import { CopyButton } from '@/components/commerce/copy-button';
import { CollectionCarousel } from '@/components/commerce/collection-carousel';

/** What checkout left in sessionStorage for this page (checkout-view.tsx `onSubmit`). */
type LastOrder = {
  orderId: string; currency: string; value: number | null;
  lines: { lineKey: string; sku: string; name: string; unitPrice: number; quantity: number }[];
  isBuyNow?: boolean;
};

const SOCIALS = ['zalo', 'facebook', 'tiktok', 'instagram'] as const;

/** Order success (ADR 0038): the same page for a guest and a member; the loyalty card's words are the read's. */
export function SuccessView({ order, lenses = [], locale, dict }: {
  order: PaymentOrder | null;
  /** The product row: the page's server read of best-selling lenses. */
  lenses?: Product[]; locale: Locale; dict: Dictionary;
}) {
  const t = dict.orderSuccess;
  const { removeLines, setVoucherCode } = useCart();
  const { track } = useAnalytics();

  useEffect(() => {
    const raw = sessionStorage.getItem('vivimoon-last-order');
    if (!raw) return;
    const placed = JSON.parse(raw) as LastOrder;
    // `value` comes from the placed order's server-computed total (app/[locale]/checkout/page.tsx):
    // a purchase event without it would misreport revenue, so this only fires once a real order exists.
    if (placed.value !== null) {
      track({ name: 'purchase', params: { transaction_id: placed.orderId, currency: placed.currency, value: placed.value, items: cartLinesToGa4Items(placed.lines) } });
    }
    sessionStorage.removeItem('vivimoon-last-order');
    // A buy-now order never drew from the real cart (spec §10). Only the lines this order was placed with
    // leave the cart; unticked ones stay (GLOSSARY.md "Cart Line").
    if (!placed.isBuyNow) {
      removeLines(placed.lines.map((l) => l.lineKey));
      setVoucherCode(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only the order the URL found.
  const code = order?.code;
  const card = order?.loyaltyCard;
  const trackHref = code ? `/${locale}/orders/track?code=${encodeURIComponent(code)}` : `/${locale}/orders/track`;
  const button = 'h-12 rounded-none px-6 max-md:w-full';

  return (
    <div className="flex w-full flex-col gap-10 px-4 py-10 md:gap-16 md:px-10 md:py-16">
      <section className="flex flex-col items-center gap-4 text-center md:gap-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-foreground text-background md:size-[72px]">
          <Check aria-hidden className="size-7 md:size-9" strokeWidth={1.5} />
        </span>
        <h1 className="font-heading text-[32px] leading-tight md:text-5xl">{t.title}</h1>
        {code ? (
          <p className="flex flex-wrap items-center justify-center gap-x-2 text-base md:text-lg">
            <span className="whitespace-nowrap text-muted-foreground">{t.orderCode}</span>
            <span className="flex items-center gap-2">
              <span className="font-semibold">#{code}</span>
              <CopyButton value={code} label={t.copyCode} copiedLabel={t.copied} />
            </span>
          </p>
        ) : null}
        {/* Desktop: tracking first, side by side; mobile: "Tiếp tục mua sắm" first, stacked, full width. */}
        <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row">
          <Link href={trackHref} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), button, 'border-foreground max-md:order-2')}>
            {t.track}
          </Link>
          <Link href={productListPath(locale)} className={cn(buttonVariants({ size: 'lg' }), button, 'max-md:order-1')}>
            {t.continue}
          </Link>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        <section aria-labelledby="support-card" className="flex flex-col gap-4 bg-secondary p-5 md:p-8">
          <div aria-hidden className="aspect-[3/1] w-full bg-muted" />
          <h2 id="support-card" className="font-heading text-2xl md:text-[32px] md:leading-10">{t.support.title}</h2>
          <p className="text-muted-foreground">{t.support.body}</p>
          {/* Pictures, not links, until the addresses arrive (#326). */}
          <div role="group" className="flex gap-3">
            {SOCIALS.map((s) => (
              <span key={s} role="img" aria-label={t.support.channels[s]} className="size-10 rounded-full bg-muted" />
            ))}
          </div>
        </section>
        {card ? (
          <section aria-labelledby="loyalty-card" className="flex flex-col gap-4 bg-secondary p-5 md:p-8">
            <div aria-hidden className="aspect-[3/1] w-full bg-muted" />
            <h2 id="loyalty-card" className="flex items-center gap-2.5 font-heading text-2xl md:text-[32px] md:leading-10">
              <Gift aria-hidden className="size-6 shrink-0" strokeWidth={1.5} />{card.title}
            </h2>
            <p className="text-muted-foreground">{card.body}</p>
            <Link href={`/${locale}/loyalty`} className={cn(buttonVariants({ size: 'lg' }), 'h-12 self-start rounded-none px-6 max-md:w-full')}>
              <span className="max-md:hidden">{t.loyalty.explorePoints}</span>
              <span className="md:hidden">{t.loyalty.exploreTiers}</span>
            </Link>
          </section>
        ) : null}
      </div>

      <CollectionCarousel title={t.more} products={lenses} locale={locale} dict={dict} />
    </div>
  );
}

'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image, { type StaticImageData } from 'next/image';
import { useRouter } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { normalizeOrderCode, type PaymentOrder } from '@/lib/api/schemas/orders';
import { paymentMethodTypeSchema } from '@/lib/api/schemas/payments';
import type { Product } from '@/lib/api/schemas/catalog';
import { useCartStore } from '@/features/cart/cart-store';
import { useCart } from '@/features/cart/use-cart';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { cartLinesToGa4Items, shippingPaid } from '@/lib/analytics/events';
import { cn } from '@/lib/utils/cn';
import { productListPath } from '@/lib/products/listing-url';
import { dropSavedOrder, savedOrders } from '@/lib/checkout/saved-orders';
import { CopyButton } from '@/components/commerce/copy-button';
import { CollectionCarousel } from '@/components/commerce/collection-carousel';
import checkDesktop from '@/assets/success/check-desktop.svg';
import checkMobile from '@/assets/success/check-mobile.svg';
import copyDesktop from '@/assets/success/copy-desktop.svg';
import copyMobile from '@/assets/success/copy-mobile.svg';
import facebookDesktop from '@/assets/success/facebook-desktop.svg';
import facebookMobile from '@/assets/success/facebook-mobile.svg';
import instagramDesktop from '@/assets/success/instagram-desktop.svg';
import instagramMobile from '@/assets/success/instagram-mobile.svg';
import tiktokDesktop from '@/assets/success/tiktok-desktop.svg';
import tiktokMobile from '@/assets/success/tiktok-mobile.svg';
import gift from '@/assets/success/gift.svg';
import headphones from '@/assets/success/headphones.svg';
import zalo from '@/assets/success/zalo.png';

const SOCIALS = ['zalo', 'facebook', 'tiktok', 'instagram'] as const;
/** The two whose export is the glyph alone, so the page draws the ring. */
const RINGED = { facebook: { mobile: facebookMobile, desktop: facebookDesktop }, instagram: { mobile: instagramMobile, desktop: instagramDesktop } };

/** A static picture from `assets/success`; `lg` pictures show from desktop, `base` ones below it (Figma draws each width's own). */
function Pic({ src, size, className }: { src: StaticImageData; size: number; className?: string }) {
  return <Image src={src} alt="" width={size} height={size} className={className} />;
}
const card = 'flex flex-col gap-3 rounded-2xl border border-neutral-5 bg-white p-4 shadow-card-1 lg:flex-row lg:gap-4 lg:rounded-3xl lg:p-6';
const cardBody = 'flex min-w-0 flex-col gap-3 lg:flex-1 lg:gap-10';
const cardTitle = 'flex items-start gap-2 text-title-20 text-neutral-1 lg:items-center lg:text-title-24';
const cardText = 'text-body-14 text-neutral-2 lg:text-body-16';
const social = 'flex size-9 items-center justify-center rounded-2xl border border-primary-4 p-px lg:size-13';

type ViewProps = {
  /** The product row: the page's server read of best-selling lenses. */
  lenses?: Product[]; locale: Locale; dict: Dictionary;
};

/**
 * Order success (ADR 0038): the same page for a guest and a member; the loyalty card's words are the read's. With no order to
 * draw it from, use `SuccessWithoutOrder`, which decides what the address may say.
 *
 * @summary The order success page, which counts the order it shows.
 */
export function SuccessView({ order, savedCode, lenses = [], locale, dict }: ViewProps & {
  order: PaymentOrder | null;
  /** With no `order`: the saved order this page may count (`SuccessWithoutOrder` decides). */
  savedCode?: string;
}) {
  const t = dict.orderSuccess;
  const { removeLines, setVoucherCode } = useCart();
  const { track } = useAnalytics();

  useEffect(() => {
    // Only the server's order, or the one the browser vouched for; another's stays (#508, #562).
    const placed = savedOrders().find((o) => o.orderId === (order?.code ?? savedCode));
    if (!placed) return;
    // The id and the amounts are the server's, from the order it names or, when it names none, from its answer at placement.
    // With neither it is not counted: the Order Code never stands in for the id, nor a guess for the amounts.
    const bought = order ?? placed.order;
    if (bought) {
      try {
        const shipping = shippingPaid(bought.totals);
        track({
          name: 'purchase',
          params: {
            transaction_id: bought.id, currency: bought.totals.currency, value: bought.totals.total - shipping, shipping,
            items: cartLinesToGa4Items(placed.lines, bought),
          },
        });
      } catch (error) {
        console.error('purchase was not counted', error); // the cart is still emptied below
      }
    }
    dropSavedOrder(placed.orderId);
    // A buy-now order never drew from the real cart (spec §10). Only what this order was placed with leaves the cart:
    // unticked lines stay (GLOSSARY.md "Cart Line"), and so does a lens added since (#651).
    if (!placed.isBuyNow) {
      removeLines(placed.lines.filter((l) => !l.taken));
      // Another voucher was picked for the cart there is now (#653). Read here: the stored cart may have loaded after this render.
      // An order that does not say which voucher it had clears any.
      const picked = useCartStore.getState().voucherCode?.toUpperCase();
      const applied = bought?.totals?.appliedVouchers;
      if (!applied || applied.some((v) => v.code.toUpperCase() === picked)) setVoucherCode(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only the order the URL found.
  const code = order?.code;
  const loyalty = order?.loyaltyCard;
  const trackHref = code ? `/${locale}/orders/track?code=${encodeURIComponent(code)}` : `/${locale}/orders/track`;
  // The kit's Big button is 44 on a phone; the frame draws 48.
  const button = 'max-lg:h-12 max-lg:w-full';

  return (
    <div className="flex w-full flex-col">
      <section className="flex flex-col items-center gap-3 text-center px-4 py-8 lg:gap-5 lg:px-10 lg:pt-16 lg:pb-12">
        <span className="flex size-16 items-center justify-center rounded-full bg-primary-1 lg:size-24 lg:p-4">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary-1 lg:bg-primary-2">
            <Pic src={checkMobile} size={28} className="lg:hidden" />
            <Pic src={checkDesktop} size={32} className="max-lg:hidden" />
          </span>
        </span>
        <h1 className="text-title-20 text-neutral-1 lg:text-title-48">{t.title}</h1>
        {code ? (
          <p className="flex items-center gap-1.5 text-body-14 lg:gap-2 lg:text-body-18">
            <span className="text-neutral-3">{t.orderCode}</span>
            <span className="text-neutral-1">#{code}</span>
            <CopyButton
              value={code} label={t.copyCode} copiedLabel={t.copied} className="size-4 lg:size-6"
              icon={<><Pic src={copyMobile} size={16} className="lg:hidden" /><Pic src={copyDesktop} size={24} className="max-lg:hidden" /></>}
            />
          </p>
        ) : null}
        {/* Desktop: tracking first, side by side; mobile: "Tiếp tục mua sắm" first, stacked, full width. */}
        <div className="flex w-full flex-col gap-2.75 lg:w-auto lg:flex-row lg:gap-6">
          <Link href={trackHref} className={cn(buttonVariants({ variant: 'outline', tone: 'gold', size: 'lg' }), button, 'max-lg:order-2')}>
            {t.track}
          </Link>
          <Link href={productListPath(locale)} className={cn(buttonVariants({ variant: 'solid', tone: 'gold', size: 'lg' }), button, 'max-lg:order-1')}>
            {t.continue}
          </Link>
        </div>
      </section>

      <div className="flex flex-col gap-6 px-4 lg:flex-row lg:px-14 lg:py-10">
        <section aria-labelledby="support-card" className={cn(card, 'lg:flex-1')}>
          <div aria-hidden className="h-20 w-full rounded-2xl bg-[#d7d7d7] lg:size-50 lg:shrink-0" />
          <div className={cardBody}>
            <div className="flex flex-col gap-1">
              <h2 id="support-card" className={cardTitle}>
                <Pic src={headphones} size={24} className="shrink-0" />{t.support.title}
              </h2>
              <p className={cardText}>{t.support.body}</p>
            </div>
            {/* Pictures, not links, until the addresses arrive (#326). */}
            <div role="group" className="flex gap-3">
              {SOCIALS.map((s) => (
                <span key={s} role="img" aria-label={t.support.channels[s]} className="flex">
                  {s === 'zalo' ? (
                    <span className={social}><Image src={zalo} alt="" width={32} height={32} className="size-6 object-cover lg:size-8" /></span>
                  ) : s === 'tiktok' ? (
                    <>
                      <Pic src={tiktokMobile} size={36} className="lg:hidden" />
                      <Pic src={tiktokDesktop} size={52} className="max-lg:hidden" />
                    </>
                  ) : (
                    <span className={social}>
                      <Pic src={RINGED[s].mobile} size={16} className="lg:hidden" />
                      <Pic src={RINGED[s].desktop} size={24} className="max-lg:hidden" />
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </section>
        {loyalty ? (
          <section aria-labelledby="loyalty-card" className={cn(card, 'lg:flex-1')}>
            <div aria-hidden className="h-20 w-full rounded-2xl bg-[#d7d7d7] lg:size-50 lg:shrink-0" />
            <div className={cardBody}>
              <div className="flex flex-col gap-1">
                <h2 id="loyalty-card" className={cardTitle}>
                  <Pic src={gift} size={24} className="shrink-0" />{loyalty.title}
                </h2>
                {/* The frame clips the body at two lines; the full text stays in the page. */}
                <p className={cn(cardText, 'line-clamp-2')}>{loyalty.body}</p>
              </div>
              <Link href={`/${locale}/loyalty`} className={cn(buttonVariants({ variant: 'outline', tone: 'gold', size: 'lg' }), 'w-full max-lg:h-12')}>
                {t.loyalty.explore}
              </Link>
            </div>
          </section>
        ) : null}
      </div>

      <div className="px-4 pt-8 pb-10 lg:px-10 lg:py-20">
        <CollectionCarousel title={t.more} products={lenses} locale={locale} dict={dict} />
      </div>
    </div>
  );
}

const onceMounted = () => () => {};
/** As tall as the screen, so the footer does not show while the browser decides. */
const blank = <div className="min-h-dvh" />;

type WithoutOrderProps = ViewProps & {
  /** The address's code, normalised; empty when it has none. */
  code: string;
  /** The read failed, as opposed to no order having the code. */
  readFailed: boolean;
};

/**
 * The success address when the server has no order to show. Only the order checkout saved in this browser can say what to do,
 * so the server draws a blank and the browser decides before any heading (#529 follow-up).
 *
 * @summary The success address with no order from the server: thanks, the QR page or the error page.
 */
export function SuccessWithoutOrder(props: WithoutOrderProps) {
  const inBrowser = useSyncExternalStore(onceMounted, () => true, () => false);
  return inBrowser ? <FromSavedOrder {...props} /> : blank;
}

function FromSavedOrder({ code, readFailed, ...view }: WithoutOrderProps) {
  const router = useRouter();
  // Read once: counting removes the entry. An address without a code is the newest order's.
  const [saved] = useState(savedOrders);
  const matching = saved.find((o) => !code || normalizeOrderCode(o.orderId) === code);
  const method = paymentMethodTypeSchema.safeParse(matching?.paymentMethod).data;
  // A QR order may be unpaid: its QR page asks, and sends a paid one back. With the route down that page is the error page's,
  // which forwards nowhere, so the two come to rest.
  const qrPath = matching && method === 'qr' ? `/${view.locale}/checkout/qr/${encodeURIComponent(matching.orderId)}` : null;
  useEffect(() => {
    if (qrPath) router.replace(qrPath);
  }, [qrPath, router]);

  if (qrPath) return blank;
  // Nothing says this was not an unpaid QR order: the error page's, whose retry reads again.
  if (readFailed && !method) throw new Error('Success order read failed');
  return <SuccessView {...view} order={null} savedCode={method && matching?.orderId} />;
}

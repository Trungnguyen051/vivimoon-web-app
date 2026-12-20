'use client';
import { Checkbox } from '@/components/ui/checkbox';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Lock01, RefreshCw01, ShoppingBag01, Stars02, Trash01 } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Accessory, Product } from '@/lib/api/schemas/catalog';
import { useCart } from '@/features/cart/use-cart';
import { usePricedCart } from '@/features/cart/use-priced-cart';
import { useSessionStore } from '@/features/session/session-store';
import { openAuth } from '@/features/auth/auth-store';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { productListPath } from '@/lib/products/listing-url';
import { CartGiftRow, CartLineItem } from '@/components/commerce/cart-line-item';
import { useLinePowers } from '@/features/cart/use-line-powers';
import { CartUpsell } from '@/components/commerce/cart-upsell';
import { OrderSummary } from '@/components/commerce/order-summary';
import { VoucherCard } from '@/components/commerce/voucher-card';
import { useShownError } from '@/components/commerce/voucher-code-box';
import { VoucherPopup } from '@/components/commerce/voucher-popup';
import { useDesktop } from '@/components/commerce/use-desktop';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { cartLinesToGa4Items } from '@/lib/analytics/events';
import { formatPrice } from '@/lib/utils/format';
import { PageContainer } from '@/components/layout/page-container';
import { fill } from '@/lib/i18n/fill';
import { returnsFaqHref } from '@/lib/support/faq-links';

export function CartView({ locale, dict, accessories = [], lenses = [] }: {
  locale: Locale; dict: Dictionary; accessories?: Accessory[];
  /** Lenses the "Mua thêm" row may offer. */
  lenses?: Product[];
}) {
  const {
    lines, tickedLines, hydrated, count, currency, add, updateQty, remove, clear, edit, tick, tickAll,
    voucherCode, setVoucherCode,
  } = useCart();
  const sessionStatus = useSessionStore((s) => s.status);
  // Guest→member cart merge (spec §9): lines already survive login (the
  // cart lives in localStorage, untouched by auth), so re-pricing on a
  // session-status change is what "merge" reduces to here — it lets a
  // `memberOnly` voucher apply the moment a shopper signs in without a
  // page reload.
  // Only ticked lines are priced (GLOSSARY.md "Cart Line"); an unticked one shows no total.
  const { result, isError } = usePricedCart(tickedLines, { hydrated, sessionStatus, voucherCode });
  // Lines the catalogue can no longer price (ADR-0012). Excluded from every
  // total server-side; here they stay visible and removable so nothing the
  // shopper put in their cart disappears without them seeing it.
  const unavailableKeys = new Set(result?.unavailableLines?.map((l) => l.lineKey) ?? []);
  const tickedKeys = new Set(tickedLines.map((l) => l.lineKey));
  const { track } = useAnalytics();
  const [popupOpen, setPopupOpen] = useState(false);
  const desktop = useDesktop();
  // One refusal reason for the card and the pop-up, so typing or picking in either clears both.
  const [shownError, clearShownError] = useShownError(result?.voucherError);
  const powers = useLinePowers(lines.filter((l) => l.rx).map((l) => l.productId));
  const price = (n: number) => formatPrice(n, result?.currency ?? currency, locale);

  // `view_cart` fires exactly once per cart view, the moment the first server
  // price answers — not on every re-price, or a rapid `+` click would fire a
  // duplicate. `value` is the subtotal (GA4 convention: pre-shipping,
  // pre-discount item value), never a client-computed total.
  const viewCartFiredRef = useRef(false);
  useEffect(() => {
    // `currency` is absent only when no line priced at all — there is no
    // cart value to report, so the event is skipped rather than sent with a
    // zero in a guessed currency.
    if (!result || !result.currency || viewCartFiredRef.current) return;
    viewCartFiredRef.current = true;
    track({
      name: 'view_cart',
      params: { currency: result.currency, value: result.subtotal, items: cartLinesToGa4Items(tickedLines) },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  // A refused pick is cleared, so the best voucher applies from then on; the card keeps showing its reason.
  const refusedCode = result?.voucherError?.code;
  useEffect(() => {
    if (refusedCode && voucherCode?.toUpperCase() === refusedCode.toUpperCase()) setVoucherCode(undefined);
  }, [refusedCode, voucherCode, setVoucherCode]);

  const handleRemove = (key: string) => {
    const line = lines.find((l) => l.lineKey === key);
    if (line) {
      track({
        name: 'remove_from_cart',
        params: { currency: line.currency, value: line.unitPrice, items: cartLinesToGa4Items([line]) },
      });
    }
    remove(key);
  };

  // "Xoá tất cả" sends one `remove_from_cart` with every line (spec #399), then empties the cart.
  const handleRemoveAll = () => {
    if (lines.length > 0) {
      track({
        name: 'remove_from_cart',
        params: { currency: lines[0].currency, value: lines.reduce((sum, l) => sum + l.unitPrice, 0), items: cartLinesToGa4Items(lines) },
      });
    }
    clear();
  };

  // The cart lives in localStorage behind zustand `persist` with
  // `skipHydration: true` — unreadable until rehydrate() runs. Gate on
  // `hydrated` first so a shopper with a persisted, non-empty cart never
  // flashes the empty state for a frame on load.
  if (!hydrated) {
    return (
      <PageContainer>
        <div className="space-y-8">
          <Skeleton className="h-9 w-48" />
          <div className="grid gap-10 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_440px]">
            <div className="space-y-6">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (lines.length === 0) {
    return (
      <PageContainer>
        <Empty className="py-24">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingBag01 />
            </EmptyMedia>
            <EmptyTitle>{dict.cart.empty}</EmptyTitle>
            <EmptyDescription>{dict.cart.emptyBody}</EmptyDescription>
          </EmptyHeader>
          {/* The way on (Figma 64:708): the lens listing. The frame's second, the scored quiz, is gone (spec #365). */}
          <EmptyContent className="flex-row flex-wrap justify-center">
            <Link href={productListPath(locale)} className={buttonVariants({ size: 'lg' })}>
              {dict.cart.emptyBrowse}
            </Link>
          </EmptyContent>
        </Empty>
      </PageContainer>
    );
  }

  const gifts = result?.gifts ?? [];
  // A Gift tied to a ticked line's product sits under the first such line; any other is its own row.
  const giftLine = (productId: string) => tickedLines.find((l) => l.productId === productId)?.lineKey;
  const giftFor = (lineKey: string) => gifts.find((g) => g.forProductId && giftLine(g.forProductId) === lineKey);
  const looseGifts = gifts.filter((g) => !g.forProductId || !giftLine(g.forProductId));
  const giftThreshold = result?.spendTiers?.find((t) => t.reward === 'gift')?.threshold ?? 0;
  const appliedVoucher = result?.appliedVouchers[0];
  const tickedCount = tickedLines.reduce((sum, l) => sum + l.quantity, 0);
  const allTicked = tickedLines.length === lines.length;

  return (
    <>
      <PageContainer className="pb-12 md:pb-20">
        <h1 className="pb-6 text-3xl font-semibold tracking-tight md:text-5xl">
          {fill(dict.cart.titleCount, { count })}
        </h1>

        <div className="grid gap-10 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_440px]">
          <div className="min-w-0">

            <div className="flex items-center justify-between gap-3 border-b border-neutral-6 py-4">
              <label className="flex cursor-pointer items-center gap-3 text-body-14 lg:text-body-16">
                <Checkbox checked={allTicked} onChange={(e) => tickAll(e.target.checked)} />
                {fill(dict.cart.selectAll, { count: lines.length })}
              </label>
              <button
                type="button"
                onClick={handleRemoveAll}
                className="flex items-center gap-2 rounded-sm text-body-12 text-red-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:text-body-16"
              >
                <Trash01 aria-hidden className="size-4 lg:size-6" />
                {dict.cart.removeAll}
              </button>
            </div>

            {/* Mounted before its text arrives, so a failed read is announced. */}
            <p role="status" className={powers.status === 'failed' ? 'py-3 text-body-14 text-destructive' : undefined}>
              {powers.status === 'failed' ? dict.cart.powersFailed : null}
            </p>

            {lines.map((l) => {
              const pricedLine = result?.lines.find((pl) => pl.lineKey === l.lineKey);
              const isTicked = tickedKeys.has(l.lineKey);
              return (
                <CartLineItem key={l.lineKey} line={pricedLine ? { ...l, currency: pricedLine.currency } : l} locale={locale} dict={dict}
                  ticked={isTicked}
                  onTick={tick}
                  lineTotal={isTicked ? pricedLine?.lineTotal ?? null : null}
                  discountPercent={isTicked ? pricedLine?.discountPercent : undefined}
                  gift={giftFor(l.lineKey)}
                  powers={powers.status === 'ready' ? powers.byProduct[l.productId] ?? null : null}
                  unavailable={unavailableKeys.has(l.lineKey)}
                  onQty={(key, q) => (q < 1 ? handleRemove(key) : updateQty(key, q))}
                  onRemove={handleRemove}
                  onEdit={edit}
                  accessory={accessories.find((a) => a.id === l.productId)}
                  // unitPrice is a display snapshot only; pricing re-reads the variant (ADR-0003).
                  onVariant={(key, v) => edit(key, { ...l, variantId: v.id, sku: v.sku, variantLabel: v.label, unitPrice: v.price })} />
              );
            })}

            {looseGifts.map((g) => (
              <div key={g.variantId} className="border-b border-neutral-6 py-4"><CartGiftRow gift={g} dict={dict} /></div>
            ))}
          </div>

          <div className="flex min-w-0 flex-col gap-6">
          <VoucherCard
            vouchers={result?.vouchers ?? []}
            applied={appliedVoucher?.code}
            error={shownError}
            onClearError={clearShownError}
            freeShipping={result?.freeShipping}
            guest={sessionStatus === 'anonymous'}
            onPick={setVoucherCode}
            onSignIn={() => openAuth('sign-in')}
            onViewAll={() => setPopupOpen(true)}
            currency={result?.currency ?? currency} locale={locale} dict={dict}
          />
          <VoucherPopup
            open={popupOpen && !desktop} onOpenChange={setPopupOpen}
            vouchers={result?.vouchers ?? []}
            applied={appliedVoucher?.code}
            error={shownError}
            onClearError={clearShownError}
            guest={sessionStatus === 'anonymous'}
            onPick={setVoucherCode}
            onSignIn={() => openAuth('sign-in')}
            currency={result?.currency ?? currency} locale={locale} dict={dict}
          />
          <OrderSummary
            className="gap-5 rounded-lg bg-muted/60 py-6 ring-0 max-lg:bg-transparent max-lg:[--card-spacing:0px] md:py-8 lg:[--card-spacing:--spacing(8)] [&_[data-slot=card-footer]]:border-0 [&_[data-slot=card-footer]]:bg-transparent [&_[data-slot=card-footer]]:pt-0 [&_[data-slot=card-title]]:text-2xl"
            subtotal={result?.subtotal ?? null}
            subtotalLabel={fill(dict.cart.subtotalCount, { count: tickedCount })}
            bundleSaving={result?.bundleSaving}
            gifts={gifts.map((g) => ({
              label: g.reason === 'product'
                ? dict.cart.giftRows.product
                : fill(dict.cart.giftRows.spendTier, { threshold: price(giftThreshold) }),
              name: g.name,
            }))}
            discount={result?.discount ?? null}
            discountLabel={appliedVoucher ? fill(dict.cart.voucherRow, { code: appliedVoucher.code }) : undefined}
            tierDiscount={result?.tierDiscount}
            spendTiers={result?.spendTiers}
            shipping={result?.shipping ?? null}
            total={result?.total ?? null}
            saved={result?.saved}
            currency={result?.currency ?? currency} locale={locale} dict={dict}
            ctaHref={`/${locale}/checkout`} ctaLabel={dict.cart.proceed}
            ctaIcon={<Lock01 aria-hidden className="size-4.5" />}
            note={unavailableKeys.size > 0 ? dict.cart.unavailableNote : undefined}
            // Checkout is blocked, not silently partial: order placement
            // refuses an unavailable line anyway (ADR-0012), so sending the
            // shopper on would only fail later, further from the fix.
            ctaBlockedReason={
              tickedLines.length === 0
                ? dict.cart.nothingSelected
                : unavailableKeys.size > 0
                  ? dict.cart.unavailableBlocksCheckout
                  : isError ? dict.cart.priceError : undefined
            }
            footer={(
              <>
                <ul aria-label={dict.cart.paymentMethods} className="flex flex-wrap justify-center gap-2 lg:justify-start">
                  {(['cod', 'transfer', 'ewallet'] as const).map((m) => (
                    <li key={m} className="rounded-md border bg-background px-2 py-0.5 text-xs">{dict.cart.payments[m]}</li>
                  ))}
                </ul>
                <div className="flex flex-col gap-1.5 rounded-lg bg-background px-4 py-3">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <RefreshCw01 aria-hidden className="size-4.5 shrink-0" />
                    {dict.returnPolicy.title}
                  </p>
                  <p className="text-xs text-muted-foreground">{dict.returnPolicy.terms}</p>
                  <Link href={returnsFaqHref(locale, 'dieu-kien-doi-tra')} className="w-fit text-xs underline underline-offset-4">
                    {dict.returnPolicy.details}
                  </Link>
                </div>
              </>
            )}
          >
            {sessionStatus === 'anonymous' && result?.pointsUsable ? (
              <button
                type="button"
                onClick={() => openAuth('sign-in')}
                className="flex w-full items-center gap-3 rounded-lg bg-background px-4 py-3 text-left text-sm"
              >
                <Stars02 aria-hidden className="size-4.5 shrink-0" />
                <span className="min-w-0 flex-1">
                  {fill(dict.cart.pointsPrompt, { points: result.pointsUsable, earn: result.pointsToEarn ?? 0 })}
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0" />
              </button>
            ) : null}
          </OrderSummary>
          </div>
        </div>
      </PageContainer>

      <CartUpsell
        accessories={accessories} lenses={lenses} inCart={lines.map((l) => l.productId)}
        next={result?.nextSpendTier} onAdd={add} locale={locale} dict={dict}
      />
    </>
  );
}

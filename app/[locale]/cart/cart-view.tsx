'use client';
import { Checkbox } from '@/components/ui/checkbox';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ShoppingCart01, Trash01, Trash03 } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { CartLine, PricedLine } from '@/lib/api/schemas/cart';
import type { Accessory, Product } from '@/lib/api/schemas/catalog';
import { useCart } from '@/features/cart/use-cart';
import { useHandover } from '@/features/cart/use-handover';
import { usePricedCart } from '@/features/cart/use-priced-cart';
import { useExpectedStatus } from '@/features/session/session-store';
import { openAuth } from '@/features/auth/auth-store';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { productListPath } from '@/lib/products/listing-url';
import { CartGiftRow, CartLineItem } from '@/components/commerce/cart-line-item';
import { useLinePowers } from '@/features/cart/use-line-powers';
import { CollectionCarousel } from '@/components/commerce/collection-carousel';
import { CartSummaryCard } from '@/components/commerce/cart-summary-card';
import { CartTotals } from '@/components/commerce/cart-totals';
import { StickyActionBar } from '@/components/commerce/sticky-action-bar';
import { VoucherCard } from '@/components/commerce/voucher-card';
import { useShownError } from '@/components/commerce/voucher-code-box';
import { VoucherPopup } from '@/components/commerce/voucher-popup';
import { useDesktop } from '@/components/commerce/use-desktop';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { cartLinesToGa4Items, itemsValue } from '@/lib/analytics/events';
import { PageContainer } from '@/components/layout/page-container';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';

/** "Xoá tất cả" and the question it asks first (`2649:72001`; desktop is not drawn and takes the same pop-up). Emptying the cart unmounts both. */
function RemoveAll({ onConfirm, dict }: { onConfirm: () => void; dict: Dictionary }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="flex items-center gap-2 rounded-sm text-body-12 text-red-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none max-lg:tap-44 lg:text-body-16"
      >
        <Trash01 aria-hidden className="size-4 lg:size-6" />
        {dict.cart.removeAll}
      </button>
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent closeLabel={dict.common.close} className="gap-4">
          <AlertDialogTitle>{dict.cart.removeAllTitle}</AlertDialogTitle>
          <div className="flex flex-col items-center gap-3 pt-4 pb-2">
            <span className="flex size-16 items-center justify-center rounded-full bg-neutral-5 text-neutral-2"><Trash03 aria-hidden className="size-7" /></span>
            <AlertDialogDescription className="text-center">{dict.cart.removeAllBody}</AlertDialogDescription>
            <Button type="button" tone="red" size="lg" className="max-lg:h-12" onClick={onConfirm}>{dict.cart.removeAll}</Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function CartView({ locale, dict, accessories = [], lenses = [] }: {
  locale: Locale; dict: Dictionary; accessories?: Accessory[];
  /** The product row under the cart: the page's server read of best-selling lenses. */
  lenses?: Product[];
}) {
  const {
    lines, tickedLines, hydrated, count, currency, updateQty, remove, clear, edit, tick, tickAll,
    voucherCode, setVoucherCode,
  } = useCart();
  const fadeIn = useHandover(!hydrated);
  const sessionStatus = useExpectedStatus();
  // Guest→member cart merge (spec §9): lines already survive login (the
  // cart lives in localStorage, untouched by auth), so re-pricing on a
  // session-status change is what "merge" reduces to here — it lets a
  // `memberOnly` voucher apply the moment a shopper signs in without a
  // page reload.
  // Only ticked lines are priced (GLOSSARY.md "Cart Line"); an unticked one shows no total.
  const { result, isError, isPending, retry } = usePricedCart(tickedLines, { hydrated, sessionStatus, voucherCode });
  // Lines the catalogue can no longer price (ADR-0012). Excluded from every
  // total server-side; here they stay visible and removable so nothing the
  // shopper put in their cart disappears without them seeing it.
  // One without a power is still sold: the shopper puts it right in its line.
  const unpriced = result?.unavailableLines ?? [];
  const unpricedRxKeys = unpriced.filter((l) => l.reason === 'needsRx').map((l) => l.lineKey);
  // Kept while the cart is open: an unticked line is not asked about, and it still has no power. One put right has another key.
  const [needsRxKeys, setNeedsRxKeys] = useState<string[]>([]);
  if (unpricedRxKeys.some((key) => !needsRxKeys.includes(key))) setNeedsRxKeys([...new Set([...needsRxKeys, ...unpricedRxKeys])]);
  const unavailableKeys = new Set(unpriced.filter((l) => l.reason !== 'needsRx').map((l) => l.lineKey));
  const tickedKeys = new Set(tickedLines.map((l) => l.lineKey));
  const { track } = useAnalytics();
  const [popupOpen, setPopupOpen] = useState(false);
  const desktop = useDesktop();
  // Growing to desktop closes the pop-up for good: shrinking back must not reopen it.
  if (desktop && popupOpen) setPopupOpen(false);
  // One refusal reason for the card and the pop-up, so typing or picking in either clears both.
  const [shownError, clearShownError] = useShownError(result?.voucherError);
  const powers = useLinePowers(lines.filter((l) => l.rx || needsRxKeys.includes(l.lineKey)).map((l) => l.productId));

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
      params: { currency: result.currency, value: result.subtotal, items: cartLinesToGa4Items(tickedLines, result) },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  // A refused pick is cleared, so the best voucher applies from then on; the card keeps showing its reason.
  const refusedCode = result?.voucherError?.code;
  useEffect(() => {
    if (refusedCode && voucherCode?.toUpperCase() === refusedCode.toUpperCase()) setVoucherCode(undefined);
  }, [refusedCode, voucherCode, setVoucherCode]);

  // Per line, the server's latest price, or `null` when it cannot be bought. Kept while the cart is open: an unticked line is not asked about.
  const answersRef = useRef(new Map<string, Pick<PricedLine, 'unitPrice' | 'currency'> | null>());
  useEffect(() => {
    for (const { lineKey, unitPrice, currency } of result?.lines ?? []) answersRef.current.set(lineKey, { unitPrice, currency });
    for (const { lineKey } of result?.unavailableLines ?? []) answersRef.current.set(lineKey, null);
  }, [result]);
  /** One `remove_from_cart` for all of them; none when nothing in it can be bought any more. */
  const trackRemoved = (removed: CartLine[]) => {
    const sold = removed.filter((l) => answersRef.current.get(l.lineKey) !== null).map((l) => ({ ...l, ...answersRef.current.get(l.lineKey) }));
    if (sold.length === 0) return;
    const items = cartLinesToGa4Items(sold);
    track({ name: 'remove_from_cart', params: { currency: result?.currency ?? sold[0].currency, value: itemsValue(items), items } });
  };

  const handleRemove = (key: string) => {
    trackRemoved(lines.filter((l) => l.lineKey === key));
    remove(key);
  };

  // "Xoá tất cả" sends one `remove_from_cart` with every line (spec #399), then empties the cart.
  const handleRemoveAll = () => {
    trackRemoved(lines);
    clear();
  };

  // The cart lives in localStorage behind zustand `persist` with
  // `skipHydration: true` — unreadable until rehydrate() runs. Gate on
  // `hydrated` first so a shopper with a persisted, non-empty cart never
  // flashes the empty state for a frame on load.
  if (!hydrated) {
    return (
      // The key gives the content an element of its own: it could not fade in on the skeleton's.
      <PageContainer key="skeleton" className="lg:pb-20">
        {/* The boxes of a member's cart with one line, before its price: nothing moves at the handover (#594). A guest's sign-in banner comes with it: the server draws this for both. */}
        <Skeleton className="text-title-20 lg:text-title-48 mb-6 h-lh w-48 lg:w-80" />
        <div className="grid gap-10 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_440px]">
          <div>
            <Skeleton className="mb-4 h-10.25" />
            <Skeleton className="h-45.25 lg:h-41.75" />
          </div>
          <div className="flex flex-col gap-6">
            <Skeleton className="h-69.5 lg:h-87.5" />
            <Skeleton className="h-50.25 lg:h-75.75" />
          </div>
        </div>
        <Skeleton className="text-title-20 lg:text-title-48 mt-10 mb-4 h-lh w-48 lg:mt-20 lg:mb-10 lg:w-80" />
        <Skeleton className="h-88.5 lg:h-122.5" />
      </PageContainer>
    );
  }

  if (lines.length === 0) {
    return (
      <PageContainer className={cn('lg:pb-20', fadeIn)}>
        <h1 className="pb-2 text-title-20 text-neutral-1 lg:pb-6 lg:text-title-48">{fill(dict.cart.titleCount, { count: 0 })}</h1>
        {/* As 1131:7777 and 1098:69992 draw it. The way on opens the product list (ADR 0033). */}
        <div className="flex flex-col items-center gap-3 py-10 lg:gap-6 lg:pb-20 lg:pt-6">
          <div className="flex size-18 items-center justify-center rounded-full bg-primary-1 lg:size-24">
            <div className="flex items-center justify-center lg:size-16 lg:rounded-full lg:bg-primary-2">
              <ShoppingCart01 aria-hidden className="size-8 text-neutral-1" />
            </div>
          </div>
          <p className="text-body-14 text-neutral-2 lg:text-body-18 lg:text-neutral-1">{dict.cart.empty}</p>
          <Link href={productListPath(locale)} className={buttonVariants({ size: 'lg', className: 'max-lg:h-9 max-lg:px-4 max-lg:text-body-14' })}>
            {dict.cart.emptyBrowse}
          </Link>
        </div>
        <CollectionCarousel title={dict.cart.discover} products={lenses} locale={locale} dict={dict} />
      </PageContainer>
    );
  }

  const gifts = result?.gifts ?? [];
  // A Gift tied to a ticked line's product sit under the first such line; any other is its own row.
  const giftLine = (productId: string) => tickedLines.find((l) => l.productId === productId)?.lineKey;
  const giftsFor = (lineKey: string) => gifts.filter((g) => g.forProductId && giftLine(g.forProductId) === lineKey);
  const looseGifts = gifts.filter((g) => !g.forProductId || !giftLine(g.forProductId));
  const appliedVoucher = result?.appliedVouchers[0];
  const tickedCount = tickedLines.reduce((sum, l) => sum + l.quantity, 0);
  const allTicked = tickedLines.length === lines.length;

  return (
    <>
      {/* Departs from the frame on purpose (#576): no spacer for the bar here (1131:8645), as its room is kept under the footer. */}
      <PageContainer className={cn('lg:pb-20', fadeIn)}>
        <h1 className="pb-6 text-title-20 lg:text-title-48">
          {fill(dict.cart.titleCount, { count })}
        </h1>

        <div className="grid gap-10 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_440px]">
          <div className="min-w-0">

            <div className="flex items-center justify-between gap-3 border-b border-neutral-6 py-4">
              <label className="flex cursor-pointer items-center gap-3 text-body-14 lg:text-body-16">
                <Checkbox checked={allTicked} indeterminate={!allTicked && tickedLines.length > 0} onCheckedChange={tickAll} />
                {fill(dict.cart.selectAll, { count: lines.length })}
              </label>
              <RemoveAll onConfirm={handleRemoveAll} dict={dict} />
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
                  gifts={giftsFor(l.lineKey)}
                  powers={powers.status === 'ready' ? powers.byProduct[l.productId] ?? null : null}
                  unavailable={unavailableKeys.has(l.lineKey)}
                  needsRx={needsRxKeys.includes(l.lineKey)}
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
            loading={!result && isPending}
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
            onSignIn={() => { setPopupOpen(false); openAuth('sign-in'); }}
            currency={result?.currency ?? currency} locale={locale} dict={dict}
          />
          <CartSummaryCard
            subtotal={result?.subtotal ?? null} subtotalCount={tickedCount}
            saved={result ? result.saved ?? 0 : null}
            shipping={result?.shipping ?? null} total={result?.total ?? null}
            failed={isError} onRetry={retry} unavailableNote={unavailableKeys.size > 0} needsRxNote={unpricedRxKeys.length > 0}
            currency={result?.currency ?? currency} locale={locale} dict={dict}
          />
          </div>
        </div>
        {/* The title follows the response: while it carries free-shipping figures the row is the way to reach them. */}
        <div className="mt-10 lg:mt-20">
          <CollectionCarousel
            title={result?.freeShipping ? dict.cart.addMoreForFreeship : dict.cart.discover}
            products={lenses} locale={locale} dict={dict}
          />
        </div>
      </PageContainer>

      {/* The only way on. Disabled with nothing ticked, with a ticked line that has no price, and while the total shown is not current (#299, ADR 0038). */}
      <StickyActionBar
        className={fadeIn}
        total={result?.total ?? null} saved={result?.saved ?? 0}
        label={dict.cart.orderButton} href={`/${locale}/checkout`}
        disabled={tickedLines.length === 0 || unpriced.length > 0 || isPending || isError}
        currency={result?.currency ?? currency} locale={locale} dict={dict}
        details={(
          <CartTotals
            split={{ productDiscount: result?.productDiscount, voucherDiscount: result?.discount, voucherCode: appliedVoucher?.code }}
            subtotal={result?.subtotal ?? null} subtotalCount={tickedCount}
            shipping={result?.shipping ?? null} total={result?.total ?? null}
            currency={result?.currency ?? currency} locale={locale} dict={dict}
          />
        )}
      />
    </>
  );
}

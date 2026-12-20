'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { Product } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Plus } from '@untitledui/icons';
import { PLACEMENTS, RxSelector, type BuyBoxPlacement } from './rx-selector';
import { lineRx, useBuyBox, type BuyBoxState } from './use-buy-box';
import { PriceTag } from './price-tag';
import { QuantityStepper } from './quantity-stepper';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { useCart } from '@/features/cart/use-cart';
import { useBuyNow } from '@/features/cart/use-buy-now';
import { useBuyBoxStore } from '@/features/cart/buy-box-store';
import { useMiniCartStore } from '@/features/cart/mini-cart-store';
import { lineKey } from '@/lib/cart/line-key';
import { lensesIn } from '@/lib/api/schemas/rx';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { toGa4Items } from '@/lib/analytics/events';
import type { CartLine } from '@/features/cart/cart.types';
import { lensLineOf } from '@/lib/products/lens-line';

/**
 * The buy box (spec #384): price, "Mua theo đôi" / "Mua theo chiếc", the power chips, the hint,
 * quantity and the buttons, drawn as `placement`'s frame draws them. The line always uses the
 * product's first variant. An accessory (no Rx) gets no unit switch and no chips.
 *
 * @summary The one purchase block of quick-add, the product page and its sheet; for the cart's own line edits use `CartLineItem`.
 */
export function AddToCart({
  product, locale, dict, placement, box: shared, children, favorite, onAdded,
}: {
  product: Product; locale: Locale; dict: Dictionary;
  /** Which frame it follows: the quantity label, the chips per row and where the buttons sit. */
  placement: BuyBoxPlacement;
  /** The state from `useBuyBox`, for a host that shares one choice (the product page with its sheet); absent, the buy box keeps its own. */
  box?: BuyBoxState;
  /** The PDP's promo chips and comfort block, which the frame draws between the price and the options. */
  children?: ReactNode;
  /** The favourite toggle, beside the page's buttons. */
  favorite?: ReactNode;
  /** Called after Thêm vào giỏ, once the line is in the cart. */
  onAdded?: () => void;
}) {
  const { add } = useCart();
  const { setBuyNowLine } = useBuyNow();
  const showMiniCart = useMiniCartStore((s) => s.show);
  const router = useRouter();
  const { track } = useAnalytics();
  const own = useBuyBox(product.powers);
  const box = shared ?? own;
  const variant = product.variants[0];
  const { quantityPerUnit, buttons } = PLACEMENTS[placement];
  // Only the PDP's own buy box hands its line to the Bundle block.
  const quick = placement === 'quickDesktop' || placement === 'quickMobile';

  useEffect(() => {
    track({ name: 'view_item', params: { items: toGa4Items([{ product, variant: product.variants[0] }]) } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  // A product that collects no Rx has no Purchase Unit either (ADR-0023).
  const unit = product.requiresRx ? box.unit : undefined;
  // The cart line's price per unit, as before the chips; the buy box shows only the price per lens.
  const lenses = lensesIn(unit);
  // Nothing on offer: every chip and both buttons are disabled (spec #384, not drawn).
  const blocked = product.requiresRx && !box.canBuy;

  const buildLine = (): CartLine => {
    const rx = unit ? lineRx(unit, box.left, box.right) : undefined;
    return {
      lineKey: lineKey(variant.id, rx),
      productId: product.id, variantId: variant.id, name: product.name, sku: variant.sku,
      color: variant.colorLabel, unitPrice: variant.price * lenses,
      currency: variant.currency, quantity: box.quantity, image: product.images[0],
      lensLine: lensLineOf(product.specs.material), replacement: product.replacement,
      ...(unit ? { purchaseUnit: unit, rx } : {}),
    };
  };

  // The Bundle block's hand-off, left as it was for the removals ticket (#386) to delete.
  const rxDraft = `${box.unit}${box.left}${box.right}`;
  // Hands the Bundle block the lens as set up here, one unit of it.
  const setBuyBoxLine = useBuyBoxStore((s) => s.setLine);
  useEffect(() => {
    if (!quick) setBuyBoxLine({ ...buildLine(), quantity: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, rxDraft]);

  const trackAddToCart = () => {
    track({
      name: 'add_to_cart',
      params: {
        currency: variant.currency,
        // Sanctioned analytics snapshot (Global Constraint): GA4 requires a
        // `value` at add time, before any server price exists. Not a figure
        // shown to the shopper.
        value: variant.price * lenses * box.quantity,
        items: toGa4Items([{ product, variant, quantity: box.quantity }]),
      },
    });
  };

  // Synchronous double-submit guard (CODING_STANDARDS): a second activation in the same task, before
  // React re-renders, adds nothing; it is released once the task is done, so a second tap adds again.
  const adding = useRef(false);
  const onAdd = () => {
    if (adding.current) return;
    adding.current = true;
    setTimeout(() => { adding.current = false; });
    const line = buildLine();
    add(line);
    trackAddToCart();
    showMiniCart([line]);
    onAdded?.();
  };

  // Buy Now (spec §10): same line as Add to Cart, but it goes into the store's
  // short-lived `buyNowLine` slice instead of `lines` — the real cart is never
  // touched, so it survives an abandoned or completed buy-now checkout
  // unchanged (app/[locale]/checkout/page.tsx). It opens no mini cart.
  const onBuyNow = () => {
    setBuyNowLine(buildLine());
    trackAddToCart();
    router.push(`/${locale}/checkout`);
  };

  const addButton = (
    <Button onClick={onAdd} disabled={blocked} size="lg" className="min-w-0 flex-1">
      <Plus aria-hidden className="max-lg:hidden" />
      {dict.common.addToCart}
    </Button>
  );
  const buyNowButton = (
    <Button onClick={onBuyNow} disabled={blocked} variant="outline" size="lg" className="min-w-0 flex-1">
      {dict.common.buyNow}
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline gap-1.5">
        {/* "No compare-at price is drawn, so none is shown. The front end multiplies nothing a shopper sees." (spec #384) */}
        <PriceTag price={variant.price} currency={variant.currency} locale={locale} className="text-body-20 text-primary-4 lg:text-body-28" />
        {unit ? <span className="text-body-12 text-neutral-2 lg:text-body-16">{dict.pdp.perUnit.single}</span> : null}
      </div>
      {children}
      {product.requiresRx ? <RxSelector box={box} powers={product.powers} placement={placement} dict={dict} /> : null}
      <hr className="border-neutral-5" />
      <div className="flex items-center justify-between gap-4">
        <span className="text-body-14 text-neutral-1 lg:text-body-16">
          {quantityPerUnit && unit ? dict.pdp.quantityOf[unit] : dict.pdp.quantity}
        </span>
        <QuantityStepper
          value={box.quantity}
          onChange={box.setQuantity}
          decreaseLabel={dict.common.decreaseQty}
          increaseLabel={dict.common.increaseQty}
        />
      </div>
      {buttons === 'addOnly' ? (
        <div className="mt-4 flex">{addButton}</div>
      ) : (
        // Mobile quick-add and the sheet pin their buttons to the bottom of the scrolling body.
        <div className={cn('flex gap-3.5', buttons === 'pinned' && 'sticky bottom-0 bg-background py-3')}>
          {buyNowButton}
          {addButton}
          {favorite ? <div className="hidden lg:flex">{favorite}</div> : null}
        </div>
      )}
    </div>
  );
}

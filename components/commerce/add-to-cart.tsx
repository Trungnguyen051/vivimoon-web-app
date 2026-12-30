'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { Product } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Plus } from '@untitledui/icons';
import { PLACEMENTS, RxSelector, type BuyBoxPlacement } from './rx-selector';
import { lineRx, useBuyBox } from './use-buy-box';
import { PriceTag } from './price-tag';
import { QuantityStepper } from './quantity-stepper';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils/cn';
import { useCart } from '@/features/cart/use-cart';
import { useBuyNow } from '@/features/cart/use-buy-now';
import { flyToCart } from '@/features/cart/fly-to-cart';
import { lineKey } from '@/lib/cart/line-key';
import { isSingleRx, lensesIn } from '@/lib/api/schemas/rx';
import { showToast } from '@/features/toast/toast-store';
import { chipPower } from '@/lib/products/rx-ranges';
import { fill } from '@/lib/i18n/fill';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { itemsValue, toGa4Items } from '@/lib/analytics/events';
import type { CartLine } from '@/features/cart/cart.types';
import { lensLineOf } from '@/lib/products/lens-line';

/** The toast after an add (spec #526): the lens that was added, its powers as the chips write them; an accessory has none. */
function addedMessage({ name, rx }: CartLine, added: Dictionary['pdp']['added']): string {
  if (!rx) return fill(added.accessory, { name });
  return isSingleRx(rx)
    ? fill(added.single, { name, power: chipPower(rx.sph) })
    : fill(added.pair, { name, left: chipPower(rx.left.sph), right: chipPower(rx.right.sph) });
}

/**
 * The buy box (spec #384): price, "Mua theo đôi" / "Mua theo chiếc", the power chips, the hint,
 * quantity and the buttons, drawn as `placement`'s frame draws them. The line always uses the
 * product's first variant. An accessory (no Rx) gets no unit switch and no chips. In every placement
 * "Thêm vào giỏ" ends with the success toast, once the badge shows the line (spec #526); the host sends none.
 * With a power missing, both buttons only ask for it (designer answer 18).
 *
 * @summary The one purchase block of quick-add and the product page; for the cart's own line edits use `CartLineItem`.
 */
export function AddToCart({
  product, locale, dict, placement, children, flyFrom, onDone,
}: {
  product: Product; locale: Locale; dict: Dictionary;
  /** Which frame it follows: the quantity label, the chips per row and where the buttons sit. */
  placement: BuyBoxPlacement;
  /** What the frame draws between the price and the unit switch: desktop quick-add's spec line (1095:20870), the mobile product page's Gift Box. */
  children?: ReactNode;
  /** The picture "Thêm vào giỏ" flies to the cart from, read at the tap (spec #384); without one nothing flies. */
  flyFrom?: () => Element | null;
  /** Closes the dialog or sheet the buy box is in: called at the tap, after "Thêm vào giỏ" (its picture has taken off) and after "Mua ngay". */
  onDone?: () => void;
}) {
  const { add } = useCart();
  const { setBuyNowLine } = useBuyNow();
  const router = useRouter();
  const { track } = useAnalytics();
  const box = useBuyBox(product.powers);
  const variant = product.variants[0];
  const { quantityPerUnit, buttons, showsPrice, quantityRule } = PLACEMENTS[placement];
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    track({ name: 'view_item', params: { items: toGa4Items([{ product, price: product.variants[0].price }]) } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  // A product that collects no Rx has no Purchase Unit either (ADR-0023).
  const unit = product.requiresRx ? box.unit : undefined;
  // The cart line's price per unit, as before the chips; the buy box shows only the price per lens.
  const lenses = lensesIn(unit);
  // Nothing on offer: every chip and both buttons are disabled (spec #384, not drawn).
  const blocked = product.requiresRx && !box.canBuy;

  /** With a power missing a button only takes the shopper to the grids and asks for it (designer answer 18). */
  const askForPower = () => {
    // No `behavior`: the page and quick-add's bodies scroll smoothly by CSS, which reduced motion turns off.
    grid.current?.scrollIntoView({ block: 'center' });
    showToast('neutral', dict.pdp.needsRx);
  };

  /** The chosen line; none while a power it needs is missing. */
  const buildLine = (): CartLine | undefined => {
    const rx = unit ? lineRx(unit, box.left, box.right) : undefined;
    if (unit && !rx) return undefined;
    return {
      lineKey: lineKey(variant.id, rx),
      productId: product.id, variantId: variant.id, name: product.name, sku: variant.sku,
      color: variant.colorLabel, unitPrice: variant.price * lenses,
      currency: variant.currency, quantity: box.quantity, image: product.images[0],
      lensLine: lensLineOf(product.specs.material), replacement: product.replacement,
      ...(unit ? { purchaseUnit: unit, rx } : {}),
    };
  };

  const trackAddToCart = (line: CartLine) => {
    const items = toGa4Items([{ product, sku: line.sku, price: line.unitPrice, quantity: line.quantity }]);
    track({
      name: 'add_to_cart',
      params: {
        currency: variant.currency,
        // Sanctioned analytics snapshot (Global Constraint): GA4 requires a
        // `value` at add time, before any server price exists. Not a figure
        // shown to the shopper.
        value: itemsValue(items),
        items,
      },
    });
  };

  // Synchronous double-submit guard (CODING_STANDARDS): a second activation in the same task, before
  // React re-renders, does nothing; it is released once the task is done, so a second tap adds again.
  const busy = useRef(false);
  const pressedTwice = () => {
    if (busy.current) return true;
    busy.current = true;
    setTimeout(() => { busy.current = false; });
    return false;
  };
  const onAdd = () => {
    if (pressedTwice()) return;
    const line = buildLine();
    if (!line) return askForPower();
    // No mini cart opens (spec #384): the picture flies to the header's cart, before quick-add closes.
    const landed = flyToCart(flyFrom?.() ?? null, () => add(line));
    trackAddToCart(line);
    void landed.then(() => showToast('success', addedMessage(line, dict.pdp.added)));
    onDone?.();
  };

  // Buy Now (spec §10): same line as Add to Cart, but it goes into the store's
  // `buyNowLine` slice instead of `lines` — the real cart is never
  // touched, so it survives an abandoned or completed buy-now checkout
  // unchanged (app/[locale]/checkout/page.tsx). Nothing flies and no toast shows.
  const onBuyNow = () => {
    if (pressedTwice()) return;
    const line = buildLine();
    if (!line) return askForPower();
    setBuyNowLine(line);
    trackAddToCart(line);
    router.push(`/${locale}/checkout`);
    onDone?.();
  };

  return (
    <div className="flex flex-col gap-4">
      {showsPrice ? (
        <div className="flex items-baseline gap-1.5">
          {/* Spec #384, "Price": the frames draw no was-price, so none is shown, and nothing shown is multiplied. */}
          <PriceTag price={variant.price} currency={variant.currency} locale={locale} weight="regular" className="text-body-20 text-primary-4 lg:text-body-28" />
          {unit ? <span className="text-body-12 text-neutral-2 lg:text-body-16">{dict.pdp.perUnit.single}</span> : null}
        </div>
      ) : null}
      {children}
      {product.requiresRx ? (
        <div ref={grid}>
          <RxSelector box={box} powers={product.powers} placement={placement} dict={dict} />
        </div>
      ) : null}
      <Separator className={cn('bg-neutral-5', quantityRule)} />
      <div className="flex items-center justify-between gap-4">
        <span className="text-body-14 text-neutral-1 lg:text-body-16">
          {quantityPerUnit && unit ? dict.pdp.quantityOf[unit] : dict.pdp.quantity}
        </span>
        <QuantityStepper
          value={box.quantity}
          onChange={box.setQuantity}
          min={1}
          decreaseLabel={dict.common.decreaseQty}
          increaseLabel={dict.common.increaseQty}
        />
      </div>
      {/* Mobile quick-add pins its buttons to the bottom of the scrolling body; on the
          phone's product page (the one `inline` placement) they are the bar fixed to the bottom,
          84px tall as 1129:4487 draws it plus the phone's safe area (`--buy-bar-height`), which the page
          keeps free under its footer (`data-buy-bar`, app/globals.css). */}
      <div
        data-buy-bar={buttons === 'inline' ? '' : undefined}
        className={cn(
          'flex gap-3.5',
          {
            dialog: 'mt-7',
            pinned: 'sticky bottom-0 bg-background py-3',
            // Under about 1115 wide (en 1081) the labels do not fit beside each other, and the buttons stand under each other, not drawn (#559).
            inline: 'lg:flex-wrap lg:*:min-w-fit max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:h-(--buy-bar-height) max-lg:items-start max-lg:gap-[11px] max-lg:bg-white max-lg:px-4 max-lg:pt-3 max-lg:shadow-[0_-2px_6px_#00000014]',
          }[buttons],
        )}
      >
        {/* Desktop quick-add draws it 156px wide (1095:20931); everywhere else the two share the row. */}
        <Button onClick={onBuyNow} disabled={blocked} variant="outline" size="lg" className={buttons === 'dialog' ? 'w-[156px]' : 'min-w-0 flex-1'}>
          {dict.common.buyNow}
        </Button>
        <Button onClick={onAdd} disabled={blocked} size="lg" className="min-w-0 flex-1">
          <Plus aria-hidden className="max-lg:hidden" />
          {dict.common.addToCart}
        </Button>
      </div>
    </div>
  );
}

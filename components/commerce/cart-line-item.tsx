import { Trash01 } from '@untitledui/icons';
import type { CartLine } from '@/features/cart/cart.types';
import type { Accessory, Variant } from '@/lib/api/schemas/catalog';
import type { GiftLine } from '@/lib/api/schemas/cart';
import type { LensPower } from '@/lib/api/schemas/rx';
import { FadeImage } from '@/components/layout/fade-image';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { formatPrice } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { Checkbox } from '@/components/ui/checkbox';
import { QuantityStepper } from './quantity-stepper';
import { LineSummary, lineTitle } from './line-summary';
import { LensSelects } from './lens-selects';
import { fill } from '@/lib/i18n/fill';

/**
 * One line of the cart page as the Finalize frames draw it (`1097:65109`, `1131:8099`): checkbox, picture, name and
 * "Xoá", then a unit select, a power select per eye and the stepper, then the discount pill and the line's total,
 * with the line's Gift under it. A lens line edits its unit and powers in place (`onEdit`); `powers` is what the
 * product read offers, `null` while it is pending or failed. For a Gift tied to no line use `CartGiftRow`.
 *
 * @summary A cart line with its selects, stepper, "Xoá", discount pill, price and Gift.
 */
export function CartLineItem({
  line, locale, dict, lineTotal = null, discountPercent, gifts = [], powers = null, unavailable = false, needsRx = false, onQty, onRemove, accessory, onVariant, onEdit, ticked, onTick,
}: {
  line: CartLine; locale: Locale; dict: Dictionary;
  /** The cart page's checkbox (GLOSSARY.md "Cart Line"): set both to render it beside the line. */
  ticked?: boolean;
  onTick?: (lineKey: string, ticked: boolean) => void;
  /** Set to make a lens line's unit and powers editable in place; the cart re-keys and merges it. */
  onEdit?: (lineKey: string, line: CartLine) => void;
  /** The lens's powers from the product read, in its order; null while that read is pending or failed (the selects are then disabled). */
  powers?: LensPower[] | null;
  /** The line's discount percent from the pricing response; no pill without it. */
  discountPercent?: number;
  /** The Gifts tied to this line's product, drawn under it. */
  gifts?: GiftLine[];
  /** Set for an accessory line: its variants feed the line's option picker. */
  accessory?: Accessory;
  onVariant?: (lineKey: string, variant: Variant) => void;
  /** Server-priced line total. Null until POST /api/cart/price answers. */
  lineTotal?: number | null;
  /**
   * The catalogue no longer sells this variant (ADR-0012). The line stays
   * visible and removable but carries no price and no quantity control —
   * there is nothing to re-price it to.
   */
  unavailable?: boolean;
  /** The lens is still sold but the line carries no power (ADR-0012): it says so, and its power selects are empty until each is picked. */
  needsRx?: boolean;
  onQty: (lineKey: string, qty: number) => void;
  onRemove: (lineKey: string) => void;
}) {
  const editable = Boolean(onEdit && (line.rx || needsRx) && !unavailable && !accessory);
  const title = lineTitle(line, dict);
  const price = unavailable || lineTotal === null ? '—' : formatPrice(lineTotal, line.currency, locale);
  const item = (
    <div className={cn('flex min-w-0 flex-1 flex-col gap-3 border-b border-neutral-6 py-4', unavailable && 'opacity-60')}>
      <div className="flex min-w-0 gap-3 lg:gap-4">
        <div className={cn('relative shrink-0 overflow-hidden rounded-lg bg-muted', 'h-22 w-20 lg:h-auto lg:w-31 lg:self-stretch')}>
          {line.image ? <FadeImage src={line.image} alt={line.name} fill className="object-cover" sizes="124px" /> : null}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 lg:gap-3">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 text-body-14 text-neutral-1 lg:text-body-18">{title}</p>
            <button
              type="button"
              onClick={() => onRemove(line.lineKey)}
              aria-label={fill(dict.cart.removeLine, { name: title })}
              className="flex shrink-0 items-center gap-2 rounded-sm text-body-12 text-red-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none max-lg:tap-44 lg:text-body-16"
            >
              <Trash01 aria-hidden className="size-4 stroke-1 lg:size-6" />
              {dict.cart.remove}
            </button>
          </div>
          {accessory ? (
            <AccessoryOptionPicker line={line} accessory={accessory} dict={dict} disabled={unavailable} onVariant={onVariant} />
          ) : editable ? null : (
            <p className="text-body-14 text-neutral-2">{line.color || line.sku}</p>
          )}
          {editable ? null : <LineSummary line={line} dict={dict} />}
          {unavailable ? <p className="text-body-14 text-destructive">{dict.cart.unavailable}</p> : null}
          {/* From the top while a sentence stands under the power boxes, so the boxes and the stepper stay in line. */}
          <div className={cn('flex flex-wrap items-center gap-2 lg:gap-4', needsRx && 'lg:items-start')}>
            {editable && onEdit ? <LensSelects line={line} dict={dict} powers={powers} onEdit={(next) => onEdit(line.lineKey, next)} /> : null}
            {unavailable ? null : (
              <QuantityStepper
                value={line.quantity}
                onChange={(next) => onQty(line.lineKey, next)}
                decreaseLabel={dict.common.decreaseQty}
                increaseLabel={dict.common.increaseQty}
              />
            )}
            <div className="ml-auto flex items-center gap-1.5 lg:basis-full lg:justify-end lg:gap-2">
              {discountPercent && !unavailable ? (
                <span className="rounded-sm bg-red-1 px-1 py-0.5 text-body-12 text-red-2">-{discountPercent}%</span>
              ) : null}
              <p className="text-body-14 tabular-nums text-neutral-1 lg:text-body-20">{price}</p>
            </div>
          </div>
        </div>
      </div>
      {gifts.map((g) => <CartGiftRow key={g.variantId} gift={g} dict={dict} className="lg:pl-14" />)}
    </div>
  );
  if (!onTick) return item;
  return (
    <div className="flex items-start gap-3 lg:items-center lg:gap-4">
      <Checkbox
        checked={ticked}
        onCheckedChange={(on) => onTick(line.lineKey, on)}
        aria-label={fill(dict.cart.selectLine, { name: title })}
      />
      {item}
    </div>
  );
}

/**
 * A Gift as the frames draw it: its picture, "Quà tặng" and its name. Use it for a Gift tied to no line, on its own row under the
 * list; a Gift tied to a line goes through `CartLineItem`'s `gifts` prop.
 *
 * @summary A Gift row of the cart: picture, "Quà tặng" and name.
 */
export function CartGiftRow({ gift, dict, className, compact }: {
  gift: GiftLine; dict: { cart: Pick<Dictionary['cart'], 'giftLabel'> }; className?: string;
  /** The read-only order row's 44px picture, at every width. */
  compact?: boolean;
}) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span className={cn('relative shrink-0 overflow-hidden rounded-lg bg-neutral-6', compact ? 'size-11' : 'size-10 lg:size-14')}>
        {gift.image ? <FadeImage src={gift.image} alt="" fill className="object-cover" sizes="56px" /> : null}
      </span>
      <p className="flex min-w-0 flex-1 items-baseline gap-1 text-body-12 text-neutral-1 lg:text-body-16">
        <span className="shrink-0 text-primary-4 lg:italic">{dict.cart.giftLabel}</span>
        {gift.name}
      </p>
    </div>
  );
}

/** "Dung tích 120ml": a picker when the accessory has more than one variant, plain text otherwise. */
function AccessoryOptionPicker({ line, accessory, dict, disabled, onVariant }: {
  line: CartLine; accessory: Accessory; dict: Dictionary; disabled: boolean;
  onVariant?: (lineKey: string, variant: Variant) => void;
}) {
  const optionName = dict.cart.accessoryOptions[accessory.option];
  const labelOf = (v: Variant) => `${optionName} ${v.label}`;
  if (accessory.variants.length < 2) {
    return <p className="mt-1 text-sm text-muted-foreground">{labelOf(accessory.variants[0])}</p>;
  }
  return (
    <Select
      value={line.variantId}
      disabled={disabled}
      onValueChange={(id) => {
        const next = accessory.variants.find((v) => v.id === id);
        if (next && next.id !== line.variantId) onVariant?.(line.lineKey, next);
      }}
      items={Object.fromEntries(accessory.variants.map((v) => [v.id, labelOf(v)]))}
    >
      <SelectTrigger size="sm" aria-label={optionName} className="mt-1.5 mb-1"><SelectValue /></SelectTrigger>
      <SelectContent>
        {accessory.variants.map((v) => <SelectItem key={v.id} value={v.id}>{labelOf(v)}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

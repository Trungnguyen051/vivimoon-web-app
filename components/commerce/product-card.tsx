import Link from 'next/link';
import { Plus } from '@untitledui/icons';
import type { Product } from '@/lib/types';
import type { ProductBadge } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { buttonVariants } from '@/components/ui/button';
import { ProductTag } from '@/components/ui/product-tag';
import { FadeImage } from '@/components/layout/fade-image';
import { FavoriteButton } from './favorite-button';
import { QuickAdd } from './quick-add';
import { CardMorphScope, CardPictureMorph } from './picture-morph';
import { formatPrice } from '@/lib/utils/format';
import { specLine } from '@/lib/products/plp-card';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';

// Mobile draws the two buttons stacked and 36 tall; from lg they sit in a row. Both are the kit's gold Small.
const CARD_BUTTON_CLASS = 'w-full max-lg:h-9';

/** The kit's tag: "Mới" is the gold pill, as drawn; "Bán chạy" the dark one, and a sale reads with it. */
const BADGE_TONE: Record<ProductBadge, 'gold' | 'dark'> = { new: 'gold', bestseller: 'dark', sale: 'dark' };

/**
 * @summary The one lens card for every row and grid of lenses (Figma `1098:70787`, `1253:43357`); for a cart or order line use `CartLineItem`.
 *
 * Picture, heart, the lens's one badge, name, spec line, the lens's price with its discount, then
 * "Thêm vào giỏ" (Quick add) and "Chi tiết". The badge, price and discount are the API's; the card works out none of them.
 */
export function ProductCard({
  product, locale, dict, onSelect, image, eager,
}: {
  product: Product; locale: Locale; dict: Dictionary;
  /** The list's `select_item` report, sent when the shopper opens the lens. */
  onSelect?: () => void;
  /** The picture for the list's chosen view; without one, the lens's first picture. */
  image?: string;
  /** Loads the picture at once, not as it nears the screen: for a card a first visit opens on. */
  eager?: boolean;
}) {
  const picture = image ?? product.images[0];
  const href = `/${locale}/product/${product.slug}`;

  return (
    <CardMorphScope productId={product.id} className="flex flex-col gap-2 overflow-hidden rounded-2xl bg-white p-1 shadow-card-1 lg:gap-3 lg:border lg:border-neutral-5 lg:p-2">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
        {/* The name link carries the same destination for assistive tech and the keyboard. */}
        {/* Rounded itself, so the morph's snapshot keeps the card's corners. */}
        <CardPictureMorph productId={product.id}>
          <Link href={href} onClick={onSelect} aria-hidden="true" tabIndex={-1} className="absolute inset-0 overflow-hidden rounded-2xl">
            {picture ? <FadeImage src={picture} alt="" fill className="object-cover" sizes="(max-width:1023px) 50vw, 25vw" loading={eager ? 'eager' : undefined} /> : null}
          </Link>
        </CardPictureMorph>
        <div className="absolute right-2 top-2 flex items-start gap-2.5 lg:right-3 lg:top-3">
          {product.cardBadge ? (
            <ProductTag tone={BADGE_TONE[product.cardBadge]}>{dict.pdp.badges[product.cardBadge]}</ProductTag>
          ) : null}
          <FavoriteButton
            product={product}
            dict={dict.favorites}
            label={fill(dict.favorites.addNamed, { name: product.name })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 lg:gap-3">
        <div className="flex flex-col gap-1 lg:gap-1.5">
          <Link href={href} onClick={onSelect} className="truncate text-body-16 text-neutral-1 lg:text-body-20">
            {product.name}
          </Link>
          <p className="text-body-12 text-neutral-2 lg:text-body-14">{specLine(product, dict)}</p>
        </div>
        <div className="flex items-center gap-2">
          {product.cardPrice ? (
            <span className="text-body-18 tabular-nums text-neutral-1 lg:text-body-20">
              {formatPrice(product.cardPrice.price, product.cardPrice.currency, locale)}
            </span>
          ) : null}
          {product.discountPercent ? (
            <span className="rounded-full bg-red-1 px-2 py-0.5 text-body-12 text-red-2 lg:text-body-14">-{product.discountPercent}%</span>
          ) : null}
        </div>
        <div className="flex flex-col gap-1 lg:flex-row lg:gap-2">
          <QuickAdd
            product={product}
            locale={locale}
            dict={dict}
            onSelect={onSelect}
            className={cn(CARD_BUTTON_CLASS, 'lg:flex-1')}
          >
            <Plus className="max-lg:hidden" aria-hidden />
            {dict.common.addToCart}
          </QuickAdd>
          <Link
            href={href}
            onClick={onSelect}
            aria-label={`${dict.collection.card.details} ${product.name}`}
            className={cn(buttonVariants({ variant: 'solid', tone: 'gold', size: 'sm' }), CARD_BUTTON_CLASS, 'lg:w-auto')}
          >
            {dict.collection.card.details}
          </Link>
        </div>
      </div>
    </CardMorphScope>
  );
}

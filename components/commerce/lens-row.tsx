import Image from 'next/image';
import Link, { type LinkProps } from 'next/link';
import type { Product } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cardImage, DEFAULT_CARD_VIEW, specLine } from '@/lib/products/plp-card';
import { formatPrice } from '@/lib/utils/format';

/**
 * One lens as a row in the search panel ("Search/ Product row", `1333:1339`): picture, name, spec line and the lens's card
 * price as the API sends it, all one link to the lens's page. For a lens to act on (heart, "Thêm vào giỏ") use `ProductCard`.
 *
 * @summary A lens as a small row with its picture, spec line and price, opening its page.
 */
export function LensRow({ lens, locale, dict, ...link }: Pick<LinkProps, 'replace' | 'onNavigate'> & {
  lens: Product;
  locale: Locale;
  dict: Dictionary;
}) {
  return (
    <Link
      {...link}
      href={`/${locale}/product/${lens.slug}`}
      className="flex items-center gap-3 rounded-xl p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-muted">
        <Image src={cardImage(lens, DEFAULT_CARD_VIEW)} alt="" fill sizes="56px" className="object-cover" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-body-16 text-neutral-1">{lens.name}</span>
        <span className="truncate text-body-12 text-neutral-3">{specLine(lens, dict, '·')}</span>
        {lens.cardPrice ? (
          <span className="text-body-14 text-primary-4">{formatPrice(lens.cardPrice.price, lens.cardPrice.currency, locale)}</span>
        ) : null}
      </span>
    </Link>
  );
}

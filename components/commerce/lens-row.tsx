import Link from 'next/link';
import { FadeImage } from '@/components/layout/fade-image';
import type { Product } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { matchedParts } from '@/lib/text/matched-parts';
import { cardImage, DEFAULT_CARD_VIEW, specLine } from '@/lib/products/plp-card';
import { formatPrice } from '@/lib/utils/format';
import type { PanelLinkProps } from './panel-link';

/**
 * One lens as a row in the search panel ("Search/ Product row", `1333:1339`): picture, name, spec line and the lens's card
 * price as the API sends it, all one link to the lens's page. As a suggestion it colours the typed `words` in the name. For a lens to act on (heart, "Thêm vào giỏ") use `ProductCard`.
 *
 * @summary A lens as a small row with its picture, spec line and price, opening its page.
 */
export function LensRow({ lens, locale, dict, words = '', ...link }: PanelLinkProps & {
  lens: Product;
  locale: Locale;
  dict: Dictionary;
  /**
   * The typed words of a Search, coloured in the name wherever they appear, as the suggestions draw it (`1334:33654`, `1350:23703`);
   * leave out before typing, where the name is one colour (`1334:33240`, `1350:23624`).
   */
  words?: string;
}) {
  return (
    <Link
      {...link}
      href={`/${locale}/product/${lens.slug}`}
      className="flex items-center gap-3 rounded-xl p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
        <FadeImage src={cardImage(lens, DEFAULT_CARD_VIEW)} alt="" fill sizes="56px" className="object-cover" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-body-16 text-neutral-1">
          {matchedParts(lens.name, words).map((part, i) =>
            part.matched ? <mark key={i} className="bg-transparent text-primary-4">{part.text}</mark> : part.text,
          )}
        </span>
        <span className="truncate text-body-12 text-neutral-3">{specLine(lens, dict, '·')}</span>
        {lens.cardPrice ? (
          <span className="text-body-14 text-primary-4">{formatPrice(lens.cardPrice.price, lens.cardPrice.currency, locale)}</span>
        ) : null}
      </span>
    </Link>
  );
}

import type { Product } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { ProductCard } from './product-card';
import { SwipeRow } from './swipe-row';

/**
 * A titled row of lens cards that scrolls sideways, with no arrows and no "see more" link: the
 * product page's "Có thể bạn cũng thích" (Figma `1097:30041`, mobile `1129:4170`) and its Recently Viewed. Which lenses it
 * shows is the read's. Renders nothing for an empty list. For a grid that pages use `ProductGrid`.
 *
 * @summary A titled, sideways-scrolling row of lens cards.
 */
export function CollectionCarousel({
  title, products, locale, dict,
}: {
  title: string; products: Product[]; locale: Locale; dict: Dictionary;
}) {
  if (products.length === 0) return null;

  return (
    <section aria-label={title} className="flex flex-col gap-4 lg:gap-10">
      <h2 className="text-title-20 text-neutral-1 lg:text-title-48">{title}</h2>
      {/* The vertical padding keeps the cards' shadows inside the row's clip. */}
      <SwipeRow className="-my-3 gap-2.75 py-3 lg:gap-5">
        {products.map((p) => (
          <div key={p.id} className="w-[calc((100%-11px)/2)] shrink-0 snap-start lg:w-82">
            <ProductCard product={p} locale={locale} dict={dict} />
          </div>
        ))}
      </SwipeRow>
    </section>
  );
}

'use client';
import { useEffect, useId, useState } from 'react';
import type { Product } from '@/lib/types';
import type { ListingAnswer } from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { apiRequest } from '@/lib/api/client';
import { readRecentlyViewed, recordViewed } from '@/features/recently-viewed/recently-viewed';
import { ProductCard } from './product-card';
import { SwipeRow } from './swipe-row';

/**
 * "Sản phẩm bạn đã xem" (desktop `1097:30455`, phone `1129:4402`): the heading over a row of
 * product cards, swiped on a phone. Nothing at all without lenses. For the related lenses use
 * `CollectionCarousel`.
 *
 * @summary The product page's row of lenses this device opened before; `ProductPageRecentlyViewed` feeds it.
 */
export function RecentlyViewed({ products, locale, dict }: { products: Product[]; locale: Locale; dict: Dictionary }) {
  const headingId = useId();
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 lg:gap-10">
      <h2 id={headingId} className="text-title-20 text-neutral-1 lg:text-title-48">{dict.pdp.recentlyViewed}</h2>
      <SwipeRow className="gap-[11px] lg:gap-5">
        {products.map((product) => (
          // Two cards across a phone, as drawn (165.5 wide at 375); 328 on desktop.
          <div key={product.id} className="w-[calc((100%-11px)/2)] shrink-0 snap-start lg:w-82">
            <ProductCard product={product} locale={locale} dict={dict} />
          </div>
        ))}
      </SwipeRow>
    </section>
  );
}

/**
 * Records the lens on screen, then reads the others this device opened through
 * `GET /api/products?ids=` and shows them in the device's order (spec #384). A stored id the read
 * does not return is skipped; a failed read shows nothing. Key it by the product so a move to
 * another lens starts afresh.
 *
 * @summary The product page's Recently Viewed, read from the device and the API; for a row of lenses already in hand use `RecentlyViewed`.
 */
export function ProductPageRecentlyViewed({ productId, locale, dict }: { productId: string; locale: Locale; dict: Dictionary }) {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    recordViewed(productId);
    const ids = readRecentlyViewed().filter((id) => id !== productId);
    if (ids.length === 0) return;
    let live = true;
    void apiRequest<ListingAnswer>(`/api/products?${new URLSearchParams({ ids: ids.join(',') })}`).then((result) => {
      // No failure state: spec #384, "The section is left out when there is nothing to show and when the read fails."
      if (!live || !result.ok) return;
      setProducts(ids.flatMap((id) => result.data.products.find((p) => p.id === id) ?? []));
    });
    return () => { live = false; };
  }, [productId]);

  return <RecentlyViewed products={products} locale={locale} dict={dict} />;
}

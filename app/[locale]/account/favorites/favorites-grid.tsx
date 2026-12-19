'use client';
import { useEffect, useState, type ComponentProps } from 'react';
import { ProductGrid } from '@/components/commerce/product-grid';
import { FAVORITE_CHANGE, type FavoriteChange } from '@/components/commerce/favorite-button';

/** The favourites page's grid: a lens whose heart goes off leaves it at once (the card itself has no favourites variant). */
export function FavoritesGrid({ products: initial, ...grid }: ComponentProps<typeof ProductGrid>) {
  const [products, setProducts] = useState(initial);
  useEffect(() => {
    const drop = (e: Event) => {
      const { productId, favorited } = (e as CustomEvent<FavoriteChange>).detail;
      if (!favorited) setProducts((list) => list.filter((p) => p.id !== productId));
    };
    window.addEventListener(FAVORITE_CHANGE, drop);
    return () => window.removeEventListener(FAVORITE_CHANGE, drop);
  }, []);
  return <ProductGrid products={products} {...grid} />;
}
